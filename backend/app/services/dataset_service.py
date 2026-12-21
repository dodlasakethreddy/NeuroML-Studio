import io
import os
import time
import threading
import uuid
from collections import OrderedDict
from typing import List, Dict, Any, Optional
import pandas as pd
import numpy as np
from fastapi import UploadFile, HTTPException, status
from sqlalchemy.orm import Session
from app.core.config import settings
from app.database.models import Dataset, User
from app.services.storage_service import StorageService

_DF_CACHE: OrderedDict[str, tuple[float, pd.DataFrame, int]] = OrderedDict()
_STATS_CACHE: OrderedDict[str, tuple[float, Dict[str, Any]]] = OrderedDict()
_KEY_LOCKS: Dict[str, threading.Lock] = {}
_CACHE_LOCK = threading.Lock()
_CACHE_TTL_SECONDS = 600.0
_CACHE_MAX_DATASETS = 8
_CACHE_MAX_TOTAL_BYTES = 100 * 1024 * 1024  # 100 MB cap across cached DataFrames

def format_file_size(size_bytes: int) -> str:
    for unit in ['B', 'KB', 'MB', 'GB']:
        if size_bytes < 1024.0:
            return f"{size_bytes:.1f} {unit}"
        size_bytes /= 1024.0
    return f"{size_bytes:.1f} GB"

class DatasetService:

    @staticmethod
    async def upload_dataset(file: UploadFile, user: User, db: Session) -> Dataset:
        # Validate extension
        filename = file.filename or "dataset.csv"
        if not filename.lower().endswith(".csv"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only CSV files (.csv) are accepted."
            )

        # Read file content and validate size
        content = await file.read()
        file_size = len(content)
        max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
        if file_size > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB."
            )

        # Parse with Pandas in memory first to validate CSV before uploading
        try:
            df = pd.read_csv(io.BytesIO(content))
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Malformed CSV file. Could not parse table: {str(e)}"
            )

        if df.empty or len(df.columns) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="The uploaded CSV file is empty or has no columns."
            )

        # Upload CSV directly to private Supabase Storage under user namespace
        dataset_id = str(uuid.uuid4())
        safe_filename = os.path.basename(filename).replace(" ", "_")
        storage_path = f"datasets/user_{user.id}/{dataset_id}_{safe_filename}"
        StorageService.upload_bytes(
            object_path=storage_path,
            data=content,
            content_type="text/csv",
        )

        # Extract column metadata
        columns_meta = []
        for col in df.columns:
            is_num = pd.api.types.is_numeric_dtype(df[col])
            missing_count = int(df[col].isna().sum())
            unique_count = int(df[col].nunique(dropna=True))
            sample_val = df[col].dropna().iloc[0] if not df[col].dropna().empty else None
            
            # Format sample if numpy
            if isinstance(sample_val, (np.integer, np.floating)):
                sample_val = sample_val.item()

            columns_meta.append({
                "name": str(col),
                "type": "Numeric" if is_num else "Categorical",
                "missing": missing_count,
                "unique": unique_count,
                "sample": sample_val
            })

        # Save to DB (clean up uploaded object if DB write fails)
        db_dataset = Dataset(
            id=dataset_id,
            user_id=user.id,
            dataset_name=filename,
            file_path=storage_path,
            rows=len(df),
            columns=len(df.columns),
            column_metadata=columns_meta
        )
        try:
            db.add(db_dataset)
            db.commit()
            db.refresh(db_dataset)
        except Exception:
            db.rollback()
            StorageService.delete_object(storage_path, ignore_errors=True)
            raise

        return db_dataset

    @staticmethod
    def invalidate_cache(dataset_id: str) -> None:
        with _CACHE_LOCK:
            keys_to_drop = [k for k in _DF_CACHE if k.startswith(f"{dataset_id}:")]
            for k in keys_to_drop:
                _DF_CACHE.pop(k, None)
            _STATS_CACHE.pop(dataset_id, None)

    @staticmethod
    def load_dataframe(dataset: Dataset, nrows: Optional[int] = None, copy: bool = True) -> pd.DataFrame:
        """Download a dataset CSV from Supabase Storage (with single-flight + LRU TTL cache) and load it into a DataFrame."""
        cache_key = f"{dataset.id}:{dataset.file_path}"

        with _CACHE_LOCK:
            key_lock = _KEY_LOCKS.setdefault(cache_key, threading.Lock())

        with key_lock:
            now = time.monotonic()
            with _CACHE_LOCK:
                cached = _DF_CACHE.get(cache_key)
                if cached is not None:
                    ts, cached_df, _ = cached
                    if (now - ts) < _CACHE_TTL_SECONDS:
                        _DF_CACHE.move_to_end(cache_key)
                        sliced = cached_df.iloc[:nrows] if nrows is not None else cached_df
                        return sliced.copy() if copy else sliced
                    _DF_CACHE.pop(cache_key, None)

            csv_bytes = StorageService.download_bytes(dataset.file_path)
            try:
                full_df = pd.read_csv(io.BytesIO(csv_bytes))
            except Exception as exc:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail=f"Failed to parse stored dataset CSV: {exc}",
                )

            mem_bytes = int(full_df.memory_usage(deep=False).sum())
            if mem_bytes <= _CACHE_MAX_TOTAL_BYTES:
                with _CACHE_LOCK:
                    _DF_CACHE[cache_key] = (time.monotonic(), full_df, mem_bytes)
                    _DF_CACHE.move_to_end(cache_key)
                    total_bytes = sum(entry[2] for entry in _DF_CACHE.values())
                    while len(_DF_CACHE) > _CACHE_MAX_DATASETS or total_bytes > _CACHE_MAX_TOTAL_BYTES:
                        _, evicted = _DF_CACHE.popitem(last=False)
                        total_bytes -= evicted[2]

            sliced = full_df.iloc[:nrows] if nrows is not None else full_df
            return sliced.copy() if copy else sliced

    @staticmethod
    def get_user_datasets(user: User, db: Session) -> List[Dataset]:
        return db.query(Dataset).filter(Dataset.user_id == user.id).order_by(Dataset.uploaded_at.desc()).all()

    @staticmethod
    def get_dataset(dataset_id: str, user: User, db: Session) -> Dataset:
        dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
        if not dataset:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dataset not found")
        if dataset.user_id != user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this dataset")
        return dataset

    @staticmethod
    def delete_dataset(dataset_id: str, user: User, db: Session) -> bool:
        dataset = DatasetService.get_dataset(dataset_id, user, db)
        DatasetService.invalidate_cache(dataset.id)
        # Preserve trained models, their .joblib artifacts, and prediction history when deleting a dataset
        for trained_model in list(dataset.trained_models or []):
            trained_model.dataset_id = None
            trained_model.training_job_id = None
        StorageService.delete_object(dataset.file_path)
        db.delete(dataset)
        db.commit()
        return True

    @staticmethod
    def get_preview(dataset_id: str, user: User, db: Session, n_rows: int = 15) -> Dict[str, Any]:
        dataset = DatasetService.get_dataset(dataset_id, user, db)
        df = DatasetService.load_dataframe(dataset, nrows=n_rows, copy=False)
        # Replace NaN with None for valid JSON serialization
        preview_data = df.replace({np.nan: None}).to_dict(orient="records")

        return {
            "dataset_id": dataset.id,
            "dataset_name": dataset.dataset_name,
            "total_rows": dataset.total_rows,
            "total_columns": dataset.total_columns,
            "headers": list(df.columns),
            "preview_rows": preview_data,
            "columns_metadata": dataset.columns_metadata
        }

    @staticmethod
    def get_rows(
        dataset_id: str,
        user: User,
        db: Session,
        page: int = 1,
        page_size: int = 25,
        max_rows: Optional[int] = None,
        show_all: bool = False,
        search: Optional[str] = None,
        sort_by: Optional[str] = None,
        sort_order: str = "asc",
    ) -> Dict[str, Any]:
        """Return 25-per-page paginated, searchable, sortable rows up to max_rows (or all rows)."""
        dataset = DatasetService.get_dataset(dataset_id, user, db)
        df = DatasetService.load_dataframe(dataset, copy=False)
        total_rows = int(len(df))

        if search and search.strip():
            term = search.strip().lower()
            mask = pd.Series(False, index=df.index)
            for col in df.columns:
                mask = mask | df[col].astype(str).str.lower().str.contains(term, regex=False, na=False)
            df = df[mask]

        if sort_by and sort_by in df.columns:
            ascending = sort_order.lower() != "desc"
            df = df.sort_values(by=sort_by, ascending=ascending, kind="mergesort", na_position="last")

        total_filtered = int(len(df))
        if show_all:
            loaded_df = df.iloc[:50000]
        elif max_rows is not None:
            loaded_df = df.iloc[: max(1, min(max_rows, 50000))]
        else:
            loaded_df = df

        total_loaded = int(len(loaded_df))
        effective_page_size = max(1, min(page_size, 200))
        total_pages = max(1, (total_loaded + effective_page_size - 1) // effective_page_size)
        safe_page = min(max(1, page), total_pages)
        start = (safe_page - 1) * effective_page_size
        page_df = loaded_df.iloc[start : start + effective_page_size].copy()

        # Convert NaN/Inf to None for strict JSON compliance
        page_df = page_df.replace([np.inf, -np.inf, np.nan], None)
        records = page_df.to_dict(orient="records")
        for idx, rec in enumerate(records):
            rec["__row_index"] = start + idx + 1

        return {
            "dataset_id": dataset.id,
            "dataset_name": dataset.dataset_name,
            "page": safe_page,
            "page_size": effective_page_size,
            "total_rows": total_rows,
            "total_filtered": total_filtered,
            "total_loaded": total_loaded,
            "total_pages": total_pages,
            "headers": [str(c) for c in df.columns],
            "rows": records,
            "columns_metadata": getattr(dataset, "columns_metadata", None) or getattr(dataset, "column_metadata", None) or [],
        }

    @staticmethod
    def get_statistics(dataset_id: str, user: User, db: Session) -> Dict[str, Any]:
        dataset = DatasetService.get_dataset(dataset_id, user, db)
        now = time.monotonic()
        with _CACHE_LOCK:
            cached = _STATS_CACHE.get(dataset.id)
            if cached is not None and (now - cached[0]) < _CACHE_TTL_SECONDS:
                _STATS_CACHE.move_to_end(dataset.id)
                return cached[1]

        df = DatasetService.load_dataframe(dataset, copy=False)

        # Missing values & duplicates
        missing_total = int(df.isna().sum().sum())
        duplicate_rows = int(df.duplicated().sum())

        # Numerical statistics
        num_cols = df.select_dtypes(include=[np.number]).columns
        num_stats = {}
        if len(num_cols) > 0:
            desc = df[num_cols].describe().replace({np.nan: None}).to_dict()
            for col, stats in desc.items():
                num_stats[col] = {
                    "count": stats.get("count", 0),
                    "mean": round(stats.get("mean", 0), 3) if stats.get("mean") is not None else 0,
                    "std": round(stats.get("std", 0), 3) if stats.get("std") is not None else 0,
                    "min": stats.get("min", 0),
                    "p25": stats.get("25%", 0),
                    "p50": stats.get("50%", 0),
                    "p75": stats.get("75%", 0),
                    "max": stats.get("max", 0)
                }

        # Categorical statistics
        cat_cols = df.select_dtypes(exclude=[np.number]).columns
        cat_stats = {}
        for col in cat_cols:
            val_counts = df[col].value_counts(dropna=False).head(10).to_dict()
            cat_stats[col] = {
                "unique": int(df[col].nunique(dropna=True)),
                "top": str(df[col].mode().iloc[0]) if not df[col].mode().empty else None,
                "top_freq": int(df[col].value_counts().iloc[0]) if not df[col].empty else 0,
                "value_counts": {str(k): int(v) for k, v in val_counts.items()}
            }

        result = {
            "dataset_id": dataset.id,
            "dataset_name": dataset.dataset_name,
            "total_rows": dataset.total_rows,
            "total_columns": dataset.total_columns,
            "missing_values": missing_total,
            "duplicate_rows": duplicate_rows,
            "numerical_statistics": num_stats,
            "categorical_statistics": cat_stats,
            "columns_metadata": dataset.columns_metadata
        }
        with _CACHE_LOCK:
            _STATS_CACHE[dataset.id] = (time.monotonic(), result)
            _STATS_CACHE.move_to_end(dataset.id)
            while len(_STATS_CACHE) > _CACHE_MAX_DATASETS:
                _STATS_CACHE.popitem(last=False)
        return result

    @staticmethod
    def get_correlation(dataset_id: str, user: User, db: Session) -> Dict[str, Any]:
        dataset = DatasetService.get_dataset(dataset_id, user, db)
        df = DatasetService.load_dataframe(dataset, copy=False)
        num_df = df.select_dtypes(include=[np.number])

        if num_df.empty or len(num_df.columns) < 2:
            return {"dataset_id": dataset.id, "columns": [], "matrix": []}

        # Limit to top 15 numeric columns for clean chart visualization
        cols = list(num_df.columns[:15])
        corr_matrix = num_df[cols].corr().fillna(0).round(3)

        return {
            "dataset_id": dataset.id,
            "columns": cols,
            "matrix": corr_matrix.values.tolist()
        }

    @staticmethod
    def get_distribution(dataset_id: str, column: str, user: User, db: Session) -> Dict[str, Any]:
        dataset = DatasetService.get_dataset(dataset_id, user, db)
        df = DatasetService.load_dataframe(dataset, copy=False)

        if column not in df.columns:
            raise HTTPException(status_code=400, detail=f"Column '{column}' does not exist in dataset.")

        series = df[column].dropna()
        is_num = pd.api.types.is_numeric_dtype(series)

        distribution_data = []
        if is_num and series.nunique() > 15:
            # Create histogram bins
            counts, bin_edges = np.histogram(series, bins=10)
            for i in range(len(counts)):
                label = f"{bin_edges[i]:.1f}-{bin_edges[i+1]:.1f}"
                distribution_data.append({"name": label, "count": int(counts[i])})
        else:
            # Value counts
            top_counts = series.value_counts().head(15)
            for val, count in top_counts.items():
                distribution_data.append({"name": str(val), "count": int(count)})

        return {
            "dataset_id": dataset.id,
            "column": column,
            "column_type": "Numeric" if is_num else "Categorical",
            "distribution": distribution_data
        }

    @staticmethod
    def get_scatter(
        dataset_id: str,
        x_col: str,
        y_col: str,
        user: User,
        db: Session,
        sample_size: int = 500,
    ) -> Dict[str, Any]:
        dataset = DatasetService.get_dataset(dataset_id, user, db)
        df = DatasetService.load_dataframe(dataset, copy=False)

        if x_col not in df.columns:
            raise HTTPException(status_code=400, detail=f"Column '{x_col}' does not exist in dataset.")
        if y_col not in df.columns:
            raise HTTPException(status_code=400, detail=f"Column '{y_col}' does not exist in dataset.")

        pair_df = pd.DataFrame({
            "x": pd.to_numeric(df[x_col], errors="coerce"),
            "y": pd.to_numeric(df[y_col], errors="coerce"),
        })
        pair_df = pair_df.replace([np.inf, -np.inf], np.nan).dropna()
        total_valid = int(len(pair_df))

        bounded_sample = max(10, min(int(sample_size), 2000))
        if total_valid > bounded_sample:
            sampled_df = pair_df.sample(n=bounded_sample, random_state=42)
        else:
            sampled_df = pair_df

        points = [
            {
                "x": round(float(row.x), 6),
                "y": round(float(row.y), 6),
                "id": int(idx),
            }
            for idx, row in sampled_df.iterrows()
        ]

        return {
            "dataset_id": dataset.id,
            "x_column": x_col,
            "y_column": y_col,
            "total_valid_points": total_valid,
            "sampled_points": len(points),
            "points": points,
        }

    @staticmethod
    def get_column_statistics(dataset_id: str, column: str, user: User, db: Session) -> Dict[str, Any]:
        dataset = DatasetService.get_dataset(dataset_id, user, db)
        df = DatasetService.load_dataframe(dataset, copy=False)

        if column not in df.columns:
            raise HTTPException(status_code=400, detail=f"Column '{column}' does not exist in dataset.")

        col_data = df[column]
        is_num = pd.api.types.is_numeric_dtype(col_data)

        stats = {
            "name": column,
            "type": "Numeric" if is_num else "Categorical",
            "count": int(col_data.count()),
            "missing": int(col_data.isna().sum()),
            "unique": int(col_data.nunique(dropna=True))
        }

        if is_num:
            stats.update({
                "mean": round(float(col_data.mean()), 3) if not col_data.dropna().empty else None,
                "std": round(float(col_data.std()), 3) if not col_data.dropna().empty else None,
                "min": float(col_data.min()) if not col_data.dropna().empty else None,
                "p25": float(col_data.quantile(0.25)) if not col_data.dropna().empty else None,
                "median": float(col_data.median()) if not col_data.dropna().empty else None,
                "p75": float(col_data.quantile(0.75)) if not col_data.dropna().empty else None,
                "max": float(col_data.max()) if not col_data.dropna().empty else None
            })
        else:
            stats.update({
                "top": str(col_data.mode().iloc[0]) if not col_data.mode().empty else None,
                "top_freq": int(col_data.value_counts().iloc[0]) if not col_data.empty else 0
            })

        return {
            "dataset_id": dataset.id,
            "column": column,
            "statistics": stats
        }

import io
import os
import uuid
from typing import List, Dict, Any, Optional
import pandas as pd
import numpy as np
from fastapi import UploadFile, HTTPException, status
from sqlalchemy.orm import Session
from app.core.config import settings
from app.database.models import Dataset, User
from app.services.storage_service import StorageService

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
    def load_dataframe(dataset: Dataset, nrows: Optional[int] = None) -> pd.DataFrame:
        """Download a dataset CSV from Supabase Storage and load it into a DataFrame."""
        csv_bytes = StorageService.download_bytes(dataset.file_path)
        try:
            return pd.read_csv(io.BytesIO(csv_bytes), nrows=nrows)
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to parse stored dataset CSV: {exc}",
            )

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
        # Delete associated trained model artifacts and dataset file from Supabase Storage
        for trained_model in list(dataset.trained_models or []):
            StorageService.delete_object(trained_model.model_path)
        StorageService.delete_object(dataset.file_path)
        db.delete(dataset)
        db.commit()
        return True

    @staticmethod
    def get_preview(dataset_id: str, user: User, db: Session, n_rows: int = 15) -> Dict[str, Any]:
        dataset = DatasetService.get_dataset(dataset_id, user, db)
        df = DatasetService.load_dataframe(dataset, nrows=n_rows)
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
        df = DatasetService.load_dataframe(dataset)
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
        df = DatasetService.load_dataframe(dataset)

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

        return {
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

    @staticmethod
    def get_correlation(dataset_id: str, user: User, db: Session) -> Dict[str, Any]:
        dataset = DatasetService.get_dataset(dataset_id, user, db)
        df = DatasetService.load_dataframe(dataset)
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
        df = DatasetService.load_dataframe(dataset)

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
    def get_column_statistics(dataset_id: str, column: str, user: User, db: Session) -> Dict[str, Any]:
        dataset = DatasetService.get_dataset(dataset_id, user, db)
        df = DatasetService.load_dataframe(dataset)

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

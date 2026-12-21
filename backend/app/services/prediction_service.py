import io
import os
import posixpath
import time
import uuid
from typing import Dict, Any, List, Tuple
import pandas as pd
import numpy as np
import joblib
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload
from app.database.models import User, TrainedModel, Prediction
from app.services.storage_service import StorageService
from app.services.model_service import ModelService

MAX_BATCH_CSV_BYTES = 25 * 1024 * 1024  # 25 MB
MAX_BATCH_ROWS = 50000


class PredictionService:

    @staticmethod
    def _load_model_artifact(
        model_id: str,
        user: User,
        db: Session,
    ) -> Tuple[TrainedModel, Dict[str, Any]]:
        """Verify ownership, download the Joblib bundle from Supabase, and deserialize it."""
        model = db.query(TrainedModel).filter(TrainedModel.id == model_id).first()
        if not model:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Model not found")
        if model.user_id != user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this model")

        model_bytes = StorageService.download_bytes(model.model_path)

        try:
            artifact = joblib.load(io.BytesIO(model_bytes))
            if "pipeline" not in artifact or "feature_columns" not in artifact:
                raise ValueError("Model bundle missing pipeline or feature_columns.")
            return model, artifact
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to deserialize model pipeline: {str(e)}",
            )

    @staticmethod
    def _decode_predictions(raw_preds, artifact: Dict[str, Any], problem_type: str) -> List[Any]:
        """Decode label-encoded classification predictions or convert numpy scalars."""
        label_encoder = artifact.get("label_encoder")
        is_cls = problem_type.lower() == "classification"
        decoded: List[Any] = []

        for val in raw_preds:
            if label_encoder is not None:
                try:
                    decoded.append(str(label_encoder.inverse_transform([int(val)])[0]))
                    continue
                except Exception:
                    pass
            if isinstance(val, (np.integer, np.floating)):
                scalar = val.item()
                decoded.append(round(float(scalar), 4) if not is_cls else scalar)
            else:
                decoded.append(str(val))
        return decoded

    @staticmethod
    def _compute_local_explanation(
        pipeline: Any,
        input_df: pd.DataFrame,
        expected_features: List[str],
        input_data: Dict[str, Any],
        model_metrics: Dict[str, Any],
        pred_raw: Any,
    ) -> List[Dict[str, Any]]:
        """Compute top-5 local feature contributions (exact for linear models, driver-weighted fallback otherwise)."""
        def _fmt_val(v: Any) -> str:
            if v is None or (isinstance(v, str) and v.strip() == ""):
                return "Imputed"
            return str(v)

        def _map_transformed_to_orig(t_name: str) -> Optional[str]:
            clean = t_name.split("__", 1)[-1]
            # Exact match first, then longest prefix match (for one-hot encoded categoricals)
            if clean in expected_features:
                return clean
            for orig in sorted(expected_features, key=len, reverse=True):
                if clean == orig or clean.startswith(f"{orig}_"):
                    return orig
            return None

        try:
            preprocessor = pipeline.named_steps.get("preprocessor")
            estimator = pipeline.named_steps.get("model")

            # 1. Exact signed local contribution for linear models (x_i * w_i)
            if preprocessor is not None and estimator is not None and hasattr(estimator, "coef_"):
                X_proc = preprocessor.transform(input_df)
                if hasattr(X_proc, "toarray"):
                    X_proc = X_proc.toarray()
                x_vec = np.asarray(X_proc[0], dtype=float)
                coef = np.asarray(estimator.coef_, dtype=float)
                if coef.ndim == 2:
                    if coef.shape[0] == 1:
                        w_vec = coef[0]
                    else:
                        try:
                            cls_idx = int(pred_raw[0])
                        except Exception:
                            cls_idx = 0
                        cls_idx = max(0, min(cls_idx, coef.shape[0] - 1))
                        w_vec = coef[cls_idx]
                else:
                    w_vec = coef

                if len(x_vec) == len(w_vec):
                    t_names = list(preprocessor.get_feature_names_out())
                    grouped: Dict[str, float] = {}
                    for t_name, contrib in zip(t_names, x_vec * w_vec):
                        orig = _map_transformed_to_orig(str(t_name)) or str(t_name).split("__", 1)[-1]
                        grouped[orig] = grouped.get(orig, 0.0) + float(contrib)

                    total_abs = sum(abs(v) for v in grouped.values()) or 1.0
                    ranked = sorted(grouped.items(), key=lambda kv: abs(kv[1]), reverse=True)[:5]
                    return [
                        {
                            "feature": feat,
                            "value": _fmt_val(input_data.get(feat)),
                            "impact": round(val, 4),
                            "direction": "positive" if val >= 0 else "negative",
                            "percent": round((abs(val) / total_abs) * 100, 1),
                        }
                        for feat, val in ranked
                        if abs(val) > 0 or len(ranked) <= 5
                    ]

            # 2. Tree / general model fallback using global feature_importance
            fi_list = (model_metrics or {}).get("feature_importance") or []
            if isinstance(fi_list, list) and fi_list:
                top_fi = fi_list[:5]
                total_imp = sum(float(item.get("importance", 0) or 0) for item in top_fi) or 1.0
                return [
                    {
                        "feature": str(item.get("feature", "")),
                        "value": _fmt_val(input_data.get(item.get("feature"))),
                        "impact": round(float(item.get("importance", 0) or 0), 4),
                        "direction": "driver",
                        "percent": round((float(item.get("importance", 0) or 0) / total_imp) * 100, 1),
                    }
                    for item in top_fi
                    if item.get("feature")
                ]
        except Exception:
            pass
        return []

    @staticmethod
    def run_prediction(
        model_id: str,
        input_data: Dict[str, Any],
        user: User,
        db: Session,
    ) -> Dict[str, Any]:
        start_time = time.time()

        model, artifact = PredictionService._load_model_artifact(model_id, user, db)
        pipeline = artifact["pipeline"]
        expected_features = artifact["feature_columns"]
        numerical_features = set(artifact.get("numerical_columns", []))
        problem_type = artifact.get("problem_type", model.problem_type)
        class_labels = artifact.get("class_labels", None)

        row_dict = {}
        for feat in expected_features:
            val = input_data.get(feat)
            if val is None or (isinstance(val, str) and val.strip() == ""):
                row_dict[feat] = np.nan
            elif feat in numerical_features:
                try:
                    row_dict[feat] = float(val)
                except (TypeError, ValueError):
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Invalid numeric value '{val}' for feature '{feat}'.",
                    )
            else:
                row_dict[feat] = val

        input_df = pd.DataFrame([row_dict])

        try:
            pred_raw = pipeline.predict(input_df)
            pred_val = PredictionService._decode_predictions(pred_raw, artifact, problem_type)[0]
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Prediction failed on supplied input features: {str(e)}",
            )

        probability_output = None
        confidence = None

        if problem_type.lower() == "classification" and hasattr(pipeline, "predict_proba"):
            try:
                proba = pipeline.predict_proba(input_df)[0]
                labels = class_labels or getattr(pipeline.named_steps["model"], "classes_", range(len(proba)))
                prob_list = []
                for lbl, p in zip(labels, proba):
                    p_float = round(float(p), 4)
                    prob_list.append({
                        "label": str(lbl),
                        "value": p_float,
                        "percent": f"{round(p_float * 100, 1)}%",
                    })
                probability_output = prob_list
                confidence = round(float(np.max(proba)), 4)
            except Exception:
                pass

        elapsed_ms = round((time.time() - start_time) * 1000, 1)
        explanation = PredictionService._compute_local_explanation(
            pipeline=pipeline,
            input_df=input_df,
            expected_features=expected_features,
            input_data=input_data or {},
            model_metrics=model.metrics or {},
            pred_raw=pred_raw,
        )

        if problem_type.lower() == "regression":
            result_str = f"{float(pred_val):,.3f}"
        else:
            result_str = str(pred_val)

        latency_str = f"{elapsed_ms}ms"
        stored_inputs = {**(input_data or {}), "latency_ms": latency_str}

        pred_record = Prediction(
            id=str(uuid.uuid4()),
            user_id=user.id,
            model_id=model.id,
            input_data=stored_inputs,
            predicted_result=result_str,
            prediction_probability=probability_output,
        )
        db.add(pred_record)
        db.commit()
        db.refresh(pred_record)

        return {
            "id": pred_record.id,
            "prediction_id": pred_record.id,
            "model_id": model.id,
            "model_name": model.model_name,
            "algorithm": model.algorithm,
            "problem_type": model.problem_type,
            "timestamp": pred_record.created_at.strftime("%Y-%m-%d %H:%M:%S"),
            "inputs": input_data,
            "predicted_result": result_str,
            "prediction_probability": probability_output,
            "confidence": confidence,
            "explanation": explanation,
            "latency_ms": latency_str,
            "status": "Success",
        }

    @staticmethod
    def run_batch_prediction(
        model_id: str,
        file_bytes: bytes,
        filename: str,
        user: User,
        db: Session,
    ) -> Dict[str, Any]:
        """Score an uploaded CSV file in bulk using a saved model pipeline."""
        start_time = time.time()

        if not file_bytes:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded CSV file is empty.")
        if len(file_bytes) > MAX_BATCH_CSV_BYTES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Batch CSV file exceeds the 25 MB limit.",
            )

        try:
            raw_df = pd.read_csv(io.BytesIO(file_bytes))
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Could not parse CSV file: {exc}",
            )

        if raw_df.empty:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded CSV contains no data rows.",
            )
        if len(raw_df) > MAX_BATCH_ROWS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Batch CSV exceeds maximum supported {MAX_BATCH_ROWS:,} rows.",
            )

        model, artifact = PredictionService._load_model_artifact(model_id, user, db)
        pipeline = artifact["pipeline"]
        expected_features = artifact["feature_columns"]
        numerical_features = set(artifact.get("numerical_columns", []))
        problem_type = artifact.get("problem_type", model.problem_type)
        target_col = artifact.get("target_column", model.target_column) or "target"
        is_cls = problem_type.lower() == "classification"

        missing_cols = [col for col in expected_features if col not in raw_df.columns]
        if missing_cols:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Uploaded CSV is missing required feature column(s): {', '.join(missing_cols[:8])}",
            )

        input_df = raw_df[expected_features].copy()
        for feat in expected_features:
            if feat in numerical_features:
                input_df[feat] = pd.to_numeric(input_df[feat], errors="coerce")

        try:
            raw_preds = pipeline.predict(input_df)
            decoded_preds = PredictionService._decode_predictions(raw_preds, artifact, problem_type)
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Batch inference failed: {exc}",
            )

        confidences: List[float] | None = None
        if is_cls and hasattr(pipeline, "predict_proba"):
            try:
                probas = pipeline.predict_proba(input_df)
                confidences = [round(float(np.max(row)) * 100, 1) for row in probas]
            except Exception:
                confidences = None

        output_df = raw_df.copy()
        pred_col_name = f"predicted_{target_col}"
        output_df[pred_col_name] = decoded_preds
        if confidences is not None:
            output_df["confidence"] = [f"{c}%" for c in confidences]

        # Build summary analytics
        if is_cls:
            counts = pd.Series(decoded_preds).value_counts()
            total = len(decoded_preds)
            class_distribution = [
                {
                    "label": str(lbl),
                    "count": int(cnt),
                    "percent": round((int(cnt) / total) * 100, 1),
                }
                for lbl, cnt in counts.items()
            ]
            avg_confidence = round(float(np.mean(confidences)), 1) if confidences else None
            summary = {
                "class_distribution": class_distribution,
                "avg_confidence": avg_confidence,
            }
        else:
            numeric_preds = np.asarray(decoded_preds, dtype=float)
            summary = {
                "min": round(float(np.min(numeric_preds)), 3),
                "max": round(float(np.max(numeric_preds)), 3),
                "mean": round(float(np.mean(numeric_preds)), 3),
            }

        elapsed_ms = round((time.time() - start_time) * 1000, 1)

        preview_df = output_df.head(25).replace({np.nan: None})
        csv_content = output_df.to_csv(index=False)
        csv_bytes = csv_content.encode("utf-8")

        pred_id = str(uuid.uuid4())
        safe_base = os.path.basename(filename or "batch.csv").replace(" ", "_").rsplit(".", 1)[0] or "batch"
        download_filename = f"{safe_base}_predictions.csv"
        batch_storage_path = f"batch_predictions/user_{user.id}/{pred_id}_{download_filename}"

        StorageService.upload_bytes(
            object_path=batch_storage_path,
            data=csv_bytes,
            content_type="text/csv",
        )

        # Log batch run + Supabase CSV path in PostgreSQL
        pred_record = Prediction(
            id=pred_id,
            user_id=user.id,
            model_id=model.id,
            input_data={
                "batch_file": filename,
                "rows_scored": int(len(output_df)),
                "output_file_path": batch_storage_path,
                "download_filename": download_filename,
                "latency_ms": f"{elapsed_ms}ms",
            },
            predicted_result=f"Batch ({len(output_df)} rows)",
            prediction_probability=(round(float(np.mean(confidences)) / 100, 4) if confidences else None),
        )
        try:
            db.add(pred_record)
            db.commit()
            db.refresh(pred_record)
        except Exception:
            db.rollback()
            StorageService.delete_object(batch_storage_path, ignore_errors=True)
            raise

        return {
            "id": pred_record.id,
            "prediction_id": pred_record.id,
            "model_id": model.id,
            "model_name": model.model_name,
            "algorithm": model.algorithm,
            "problem_type": model.problem_type,
            "target_column": target_col,
            "prediction_column": pred_col_name,
            "filename": filename,
            "download_filename": download_filename,
            "has_batch_csv": True,
            "total_rows": int(len(output_df)),
            "latency_ms": f"{elapsed_ms}ms",
            "timestamp": pred_record.created_at.strftime("%Y-%m-%d %H:%M:%S"),
            "summary": summary,
            "preview_columns": list(output_df.columns),
            "preview_rows": preview_df.to_dict(orient="records"),
            "csv_content": csv_content,
        }

    @staticmethod
    def get_batch_download(
        prediction_id: str,
        user: User,
        db: Session,
    ) -> Tuple[str, bytes]:
        """Verify ownership and download a previously saved batch prediction CSV from Supabase."""
        pred = db.query(Prediction).filter(Prediction.id == prediction_id).first()
        if not pred:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prediction record not found")
        if pred.user_id != user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this prediction")

        meta = pred.input_data if isinstance(pred.input_data, dict) else {}
        storage_path = meta.get("output_file_path")
        if not storage_path:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No saved batch CSV file exists for this prediction record.",
            )

        csv_bytes = StorageService.download_bytes(storage_path)
        filename = meta.get("download_filename") or posixpath.basename(storage_path) or f"{pred.id}_predictions.csv"
        return filename, csv_bytes

    @staticmethod
    def delete_prediction(
        prediction_id: str,
        user: User,
        db: Session,
    ) -> bool:
        """Delete a prediction log entry and its associated batch CSV in Supabase Storage if present."""
        pred = db.query(Prediction).filter(Prediction.id == prediction_id).first()
        if not pred:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prediction record not found")
        if pred.user_id != user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this prediction")

        meta = pred.input_data if isinstance(pred.input_data, dict) else {}
        storage_path = meta.get("output_file_path")
        if storage_path:
            StorageService.delete_object(storage_path)

        db.delete(pred)
        db.commit()
        return True

    @staticmethod
    def get_user_prediction_history(user: User, db: Session) -> List[Dict[str, Any]]:
        preds = (
            db.query(Prediction)
            .options(joinedload(Prediction.model).joinedload(TrainedModel.dataset))
            .filter(Prediction.user_id == user.id)
            .order_by(Prediction.created_at.desc())
            .all()
        )
        history = []
        for p in preds:
            conf = None
            if isinstance(p.prediction_probability, (int, float)):
                conf = float(p.prediction_probability)
            elif p.prediction_probability and isinstance(p.prediction_probability, list):
                try:
                    conf = max(item.get("value", 0) for item in p.prediction_probability)
                except Exception:
                    conf = None

            meta = p.input_data if isinstance(p.input_data, dict) else {}
            has_batch = bool(meta.get("output_file_path"))
            safe_inputs = {k: v for k, v in meta.items() if k not in ("output_file_path", "latency_ms")}

            history.append({
                "id": f"pred-{p.id[:8]}",
                "prediction_id": p.id,
                "model_id": p.model_id,
                "model_name": p.model.model_name if p.model else "Model",
                "algorithm": p.model.algorithm if p.model else "Algorithm",
                "dataset_name": ModelService.resolve_dataset_name(p.model) if p.model else "Deleted Dataset",
                "timestamp": p.created_at.strftime("%Y-%m-%d %H:%M:%S"),
                "inputs": safe_inputs,
                "prediction": p.predicted_result,
                "confidence": conf,
                "latency": meta.get("latency_ms") or "22ms",
                "status": "Success",
                "has_batch_csv": has_batch,
                "download_filename": meta.get("download_filename"),
            })
        return history

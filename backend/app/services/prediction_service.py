import io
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

        if problem_type.lower() == "regression":
            result_str = f"{float(pred_val):,.3f}"
        else:
            result_str = str(pred_val)

        pred_record = Prediction(
            id=str(uuid.uuid4()),
            user_id=user.id,
            model_id=model.id,
            input_data=input_data,
            predicted_result=result_str,
            prediction_probability=probability_output,
        )
        db.add(pred_record)
        db.commit()
        db.refresh(pred_record)

        return {
            "id": pred_record.id,
            "model_id": model.id,
            "model_name": model.model_name,
            "algorithm": model.algorithm,
            "problem_type": model.problem_type,
            "timestamp": pred_record.created_at.strftime("%Y-%m-%d %H:%M:%S"),
            "inputs": input_data,
            "predicted_result": result_str,
            "prediction_probability": probability_output,
            "confidence": confidence,
            "latency_ms": f"{elapsed_ms}ms",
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

        # Log batch run summary into prediction history
        pred_record = Prediction(
            id=str(uuid.uuid4()),
            user_id=user.id,
            model_id=model.id,
            input_data={"batch_file": filename, "rows_scored": len(output_df)},
            predicted_result=f"Batch ({len(output_df)} rows)",
            prediction_probability=(round(float(np.mean(confidences)) / 100, 4) if confidences else None),
        )
        db.add(pred_record)
        db.commit()
        db.refresh(pred_record)

        preview_df = output_df.head(25).replace({np.nan: None})
        csv_content = output_df.to_csv(index=False)

        return {
            "id": pred_record.id,
            "model_id": model.id,
            "model_name": model.model_name,
            "algorithm": model.algorithm,
            "problem_type": model.problem_type,
            "target_column": target_col,
            "prediction_column": pred_col_name,
            "filename": filename,
            "total_rows": int(len(output_df)),
            "latency_ms": f"{elapsed_ms}ms",
            "timestamp": pred_record.created_at.strftime("%Y-%m-%d %H:%M:%S"),
            "summary": summary,
            "preview_columns": list(output_df.columns),
            "preview_rows": preview_df.to_dict(orient="records"),
            "csv_content": csv_content,
        }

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

            history.append({
                "id": f"pred-{p.id[:8]}",
                "model_id": p.model_id,
                "model_name": p.model.model_name if p.model else "Model",
                "algorithm": p.model.algorithm if p.model else "Algorithm",
                "dataset_name": p.model.dataset.dataset_name if (p.model and p.model.dataset) else "Dataset",
                "timestamp": p.created_at.strftime("%Y-%m-%d %H:%M:%S"),
                "inputs": p.input_data,
                "prediction": p.predicted_result,
                "confidence": conf,
                "latency": "22ms",
                "status": "Success",
            })
        return history

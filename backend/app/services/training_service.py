import io
import json
import time
import uuid
import logging
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
import pandas as pd
import numpy as np
import joblib
from fastapi import HTTPException
from sqlalchemy.orm import Session, joinedload
from sklearn.model_selection import train_test_split, StratifiedKFold, KFold, cross_val_score, RandomizedSearchCV
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder

from app.database.connection import get_session
from app.database.models import User, Dataset, TrainingJob, TrainedModel
from app.schemas.training import TrainingRequest
from app.services.dataset_service import DatasetService
from app.services.storage_service import StorageService
from app.ml.preprocessing import separate_feature_types, build_preprocessor
from app.ml.model_factory import create_model
from app.ml.evaluation import (
    evaluate_classification,
    evaluate_regression,
    compute_feature_importance,
)

logger = logging.getLogger(__name__)

class TrainingService:

    @staticmethod
    def _sanitize_param_value(val: Any) -> Any:
        if isinstance(val, (np.integer,)):
            return int(val)
        if isinstance(val, (np.floating,)):
            return float(val)
        if isinstance(val, (np.bool_,)):
            return bool(val)
        return val

    @staticmethod
    def _get_tuning_space(is_classification: bool, algo_key: str) -> Dict[str, List[Any]]:
        if is_classification:
            if "logistic" in algo_key:
                return {"C": [0.05, 0.25, 1.0, 3.0, 10.0], "solver": ["lbfgs", "liblinear"]}
            if "knn" in algo_key or "neighbor" in algo_key:
                return {"n_neighbors": [3, 5, 7, 11], "weights": ["uniform", "distance"]}
            if "decision" in algo_key:
                return {"max_depth": [3, 5, 8, 12, None], "min_samples_split": [2, 5, 10]}
            if "random_forest" in algo_key or "random forest" in algo_key:
                return {"n_estimators": [60, 100, 150], "max_depth": [5, 10, 16, None], "min_samples_split": [2, 5, 8]}
            if algo_key in ("svc", "svm", "support vector machine", "support_vector_machine"):
                return {"C": [0.5, 1.0, 3.0, 8.0], "kernel": ["rbf", "linear"]}
            if "naive" in algo_key or "gaussian_nb" in algo_key:
                return {"var_smoothing": [1e-10, 1e-9, 1e-8, 1e-7]}
            if "gradient" in algo_key:
                return {"n_estimators": [60, 100, 150], "learning_rate": [0.03, 0.08, 0.15], "max_depth": [2, 3, 4]}
            if "xgboost" in algo_key:
                return {"n_estimators": [60, 100, 150], "learning_rate": [0.03, 0.08, 0.15], "max_depth": [3, 5, 7], "subsample": [0.7, 0.85, 1.0]}
            return {}
        if "ridge" in algo_key:
            return {"alpha": [0.05, 0.2, 1.0, 5.0, 20.0]}
        if "lasso" in algo_key:
            return {"alpha": [0.01, 0.05, 0.1, 0.5, 1.0]}
        if "decision" in algo_key or "dt_regressor" in algo_key:
            return {"max_depth": [3, 5, 8, 12, None], "min_samples_split": [2, 5, 10]}
        if "random_forest" in algo_key or "random forest" in algo_key or "rf_regressor" in algo_key:
            return {"n_estimators": [60, 100, 150], "max_depth": [5, 10, 16, None], "min_samples_split": [2, 5, 8]}
        if "svr" in algo_key or "support_vector" in algo_key or "support vector" in algo_key:
            return {"C": [0.5, 1.0, 3.0, 8.0], "epsilon": [0.05, 0.1, 0.2]}
        if "gradient" in algo_key or "gb_regressor" in algo_key:
            return {"n_estimators": [60, 100, 150], "learning_rate": [0.03, 0.08, 0.15], "max_depth": [2, 3, 4]}
        if "xgboost" in algo_key:
            return {"n_estimators": [60, 100, 150], "learning_rate": [0.03, 0.08, 0.15], "max_depth": [3, 5, 7], "subsample": [0.7, 0.85, 1.0]}
        return {}

    @staticmethod
    def _build_cv_splitter(
        is_classification: bool,
        y_arr: np.ndarray,
        requested_folds: int,
        random_state: int,
    ) -> tuple[Optional[Any], int]:
        n_samples = len(y_arr)
        if n_samples < 4:
            return None, 0
        if is_classification:
            _, counts = np.unique(y_arr, return_counts=True)
            max_feasible = int(np.min(counts)) if len(counts) > 0 else 0
            eff_folds = min(int(requested_folds), max_feasible, n_samples)
            if eff_folds < 2:
                return None, 0
            return StratifiedKFold(n_splits=eff_folds, shuffle=True, random_state=random_state), eff_folds
        eff_folds = min(int(requested_folds), n_samples)
        if eff_folds < 2:
            return None, 0
        return KFold(n_splits=eff_folds, shuffle=True, random_state=random_state), eff_folds

    @staticmethod
    def _rank_key(metrics: Dict[str, Any], is_classification: bool) -> tuple:
        if is_classification:
            acc = float(metrics.get("accuracy", 0.0) or 0.0)
            f1 = float(metrics.get("f1Score", 0.0) or 0.0)
            roc = metrics.get("roc_auc")
            roc_val = float(roc) if roc is not None else acc
            composite = (0.4 * f1) + (0.4 * roc_val) + (0.2 * acc)
            return (round(composite, 4), round(f1, 4), round(roc_val, 4), round(acc, 4))
        return (
            float(metrics.get("r2Score", -9999.0)),
            -float(metrics.get("rmse", 999999.0)),
        )

    @staticmethod
    def _persist_trained_model(
        *,
        db: Session,
        user_id: int,
        dataset_id_val: str,
        dataset_name_val: str,
        job_id: str,
        req: TrainingRequest,
        algo_identifier: str,
        full_pipeline: Pipeline,
        features: List[str],
        num_cols: List[str],
        cat_cols: List[str],
        class_labels: Optional[List[str]],
        label_encoder: Any,
        metrics: Dict[str, Any],
        algo_params: Dict[str, Any],
        duration_str: str,
    ) -> Dict[str, Any]:
        """Serialize pipeline bundle to Supabase Storage and record TrainedModel in PostgreSQL."""
        model_id = str(uuid.uuid4())
        model_filename = f"{model_id}.joblib"
        model_storage_path = f"trained_models/user_{user_id}/{model_filename}"

        artifact_bundle = {
            "pipeline": full_pipeline,
            "model_id": model_id,
            "user_id": user_id,
            "dataset_id": dataset_id_val,
            "dataset_name": dataset_name_val,
            "algorithm": algo_identifier,
            "problem_type": req.problem_type,
            "target_column": req.target_column,
            "feature_columns": features,
            "numerical_columns": num_cols,
            "categorical_columns": cat_cols,
            "class_labels": class_labels,
            "label_encoder": label_encoder,
            "metrics": metrics,
            "hyperparameters": algo_params,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }

        model_buffer = io.BytesIO()
        joblib.dump(artifact_bundle, model_buffer, compress=3)
        StorageService.upload_bytes(
            object_path=model_storage_path,
            data=model_buffer.getvalue(),
            content_type="application/octet-stream",
        )

        db_model = TrainedModel(
            id=model_id,
            user_id=user_id,
            dataset_id=dataset_id_val,
            training_job_id=job_id,
            model_name=f"{algo_identifier} ({dataset_name_val.replace('.csv', '')})",
            algorithm=algo_identifier,
            problem_type=req.problem_type,
            target_column=req.target_column,
            feature_columns=features,
            model_path=model_storage_path,
            metrics=metrics,
        )
        try:
            db.add(db_model)
            db.commit()
            db.refresh(db_model)
        except Exception:
            db.rollback()
            StorageService.delete_object(model_storage_path, ignore_errors=True)
            raise

        return {
            "id": db_model.id,
            "name": db_model.model_name,
            "model_name": db_model.model_name,
            "algorithm": db_model.algorithm,
            "problem_type": db_model.problem_type,
            "target_column": db_model.target_column,
            "dataset_id": db_model.dataset_id,
            "dataset_name": dataset_name_val,
            "feature_columns": db_model.feature_columns,
            "metrics": metrics,
            "duration": duration_str,
            "model_path": model_storage_path,
        }

    @staticmethod
    def run_background_training(job_id: str, user_id: int, req: TrainingRequest):
        """Asynchronous background worker execution for training job."""
        db: Optional[Session] = None
        try:
            db = get_session()
            TrainingService.execute_training_job(job_id=job_id, user_id=user_id, req=req, db=db)
        except Exception as e:
            logger.error(f"Background training failed for job {job_id}: {e}", exc_info=True)
            err_db: Optional[Session] = None
            try:
                if db is not None:
                    db.rollback()
                err_db = get_session()
                job = err_db.query(TrainingJob).filter(TrainingJob.id == job_id).first()
                if job and job.status != "Completed":
                    job.status = "Failed"
                    job.completed_at = datetime.now(timezone.utc)
                    job.error_message = str(e)
                    err_db.commit()
            except Exception as inner_e:
                logger.error(f"Failed to record training error status: {inner_e}")
            finally:
                if err_db is not None:
                    err_db.close()
        finally:
            if db is not None:
                db.close()

    @staticmethod
    def execute_training_job(
        job_id: str,
        user_id: int,
        req: TrainingRequest,
        db: Session
    ) -> List[Dict[str, Any]]:
        """
        Executes the full training workflow:
        Preprocessing -> Model initialization -> Fit -> Evaluation -> Joblib Persistence -> Database Records.
        """
        job = db.query(TrainingJob).filter(TrainingJob.id == job_id).first()
        if not job:
            return []
        if job.status in ("Cancelling", "Cancelled"):
            job.status = "Cancelled"
            job.current_stage = "Cancelled by user"
            job.completed_at = datetime.now(timezone.utc)
            db.commit()
            return []

        job.status = "Running"
        job.progress_pct = 5
        job.current_stage = "Preparing dataset & preprocessing pipeline..."
        job.completed_algorithms = []
        db.commit()

        try:
            # 1. Validate dataset ownership and capture metadata, then close read transaction
            dataset = (
                db.query(Dataset)
                .filter(Dataset.id == req.dataset_id, Dataset.user_id == user_id)
                .first()
            )
            if not dataset:
                raise ValueError("Dataset not found or access denied.")
            dataset_id_val = dataset.id
            dataset_name_val = dataset.dataset_name
            db.commit()  # End transaction before downloading from Supabase & training

            # 2. Load CSV from Supabase Storage
            df = DatasetService.load_dataframe(dataset)

            # 3. Validate target column
            if req.target_column not in df.columns:
                raise ValueError(f"Target column '{req.target_column}' does not exist in dataset.")

            # Drop rows where target is NaN
            df = df.dropna(subset=[req.target_column])

            # 4. Validate selected features and apply preprocessing row filters
            features = [f for f in req.selected_features if f in df.columns and f != req.target_column]
            if not features:
                features = [col for col in df.columns if col != req.target_column]
            if not features:
                raise ValueError("No valid features selected for training.")

            if getattr(req, "remove_duplicates", False):
                df = df.drop_duplicates(subset=features + [req.target_column])

            missing_strategy = (getattr(req, "missing_values", "median") or "median").lower()
            if missing_strategy == "drop":
                df = df.dropna(subset=features + [req.target_column])

            if len(df) < 4:
                raise ValueError("Not enough rows remain after duplicate/missing-value removal for training.")

            y = df[req.target_column]
            X = df[features]

            # 6. Detect numerical and categorical columns
            num_cols, cat_cols = separate_feature_types(df, features)

            # 7. Validate problem type vs target and split data
            is_classification = req.problem_type.lower() == "classification"
            label_encoder = None
            class_labels = None

            if is_classification:
                unique_count = int(y.nunique())
                total_count = len(y)
                is_numeric_target = pd.api.types.is_numeric_dtype(y)
                is_continuous_float = (
                    pd.api.types.is_float_dtype(y)
                    and unique_count > 25
                    and not (y.dropna() % 1 == 0).all()
                )
                if is_numeric_target and (
                    is_continuous_float or (unique_count > 50 and unique_count > 0.5 * total_count)
                ):
                    raise ValueError(
                        f"Target column '{req.target_column}' has {unique_count} continuous numeric values "
                        f"out of {total_count} rows, which represents a Regression problem, not Classification. "
                        f"Please select 'Regression' as the Problem Type."
                    )

                if unique_count < 2:
                    raise ValueError(
                        f"Target column '{req.target_column}' must have at least 2 distinct classes for Classification."
                    )

                # Separate rare singleton classes (count == 1) into train so all classes appear in y_train
                value_counts = y.value_counts()
                rare_classes = value_counts[value_counts < 2].index
                if len(rare_classes) > 0:
                    rare_mask = y.isin(rare_classes)
                    X_rare, y_rare = X[rare_mask], y[rare_mask]
                    X_common, y_common = X[~rare_mask], y[~rare_mask]

                    if len(X_common) >= 2 and y_common.nunique() >= 2:
                        X_tr, X_test, y_tr, y_test_raw = train_test_split(
                            X_common, y_common,
                            test_size=req.test_size,
                            random_state=req.random_state,
                            stratify=y_common
                        )
                        X_train = pd.concat([X_tr, X_rare], axis=0)
                        y_train_raw = pd.concat([y_tr, y_rare], axis=0)
                    else:
                        X_train, X_test, y_train_raw, y_test_raw = train_test_split(
                            X, y,
                            test_size=req.test_size,
                            random_state=req.random_state,
                            stratify=None
                        )
                else:
                    X_train, X_test, y_train_raw, y_test_raw = train_test_split(
                        X, y,
                        test_size=req.test_size,
                        random_state=req.random_state,
                        stratify=y
                    )

                label_encoder = LabelEncoder()
                y_train_fit = label_encoder.fit_transform(y_train_raw)
                # Filter any test rows whose label wasn't seen in training (edge case)
                seen_mask = y_test_raw.isin(label_encoder.classes_)
                if not seen_mask.all():
                    X_test = X_test[seen_mask]
                    y_test_raw = y_test_raw[seen_mask]
                y_test_eval = label_encoder.transform(y_test_raw)
                class_labels = [str(c) for c in label_encoder.classes_]
                y_test = y_test_eval
            else:
                # Regression: ensure numeric target
                y_numeric = pd.to_numeric(y, errors="coerce")
                valid_mask = y_numeric.notna()
                if not valid_mask.all():
                    X = X[valid_mask]
                    y_numeric = y_numeric[valid_mask]
                if len(y_numeric) < 2:
                    raise ValueError(f"Target column '{req.target_column}' does not have enough valid numeric values for Regression.")

                y_encoded = y_numeric.to_numpy()
                X_train, X_test, y_train_fit, y_test_eval = train_test_split(
                    X, y_encoded,
                    test_size=req.test_size,
                    random_state=req.random_state,
                )
                y_test = y_test_eval

            trained_results = []

            encoding_method = getattr(req, "encoding", "one_hot") or "one_hot"
            scaling_method = getattr(req, "scaling", "standard") or "standard"
            balance_classes = bool(getattr(req, "balance_classes", False)) and is_classification
            enable_cv = bool(getattr(req, "enable_cv", False))
            cv_folds = int(getattr(req, "cv_folds", 5) or 5)
            auto_tune = bool(getattr(req, "auto_tune", False))

            xgb_scale_pos_weight = 1.0
            if balance_classes and label_encoder is not None and len(label_encoder.classes_) == 2:
                neg_count = int((y_train_fit == 0).sum())
                pos_count = int((y_train_fit == 1).sum())
                if pos_count > 0 and neg_count > 0:
                    xgb_scale_pos_weight = round(neg_count / pos_count, 4)

            save_top_k = getattr(req, "save_top_k", None)
            use_top_k = save_top_k is not None and save_top_k < len(req.algorithms)
            top_candidates = []
            evaluated_entries: List[Dict[str, Any]] = []

            # Fit preprocessor ONCE across the training split instead of repeating for every algorithm
            preprocessor = build_preprocessor(
                numerical_cols=num_cols,
                categorical_cols=cat_cols,
                missing_strategy=missing_strategy,
                encoding_method=encoding_method,
                scaling_method=scaling_method,
            )
            X_train_proc = preprocessor.fit_transform(X_train)
            X_test_proc = preprocessor.transform(X_test)
            if hasattr(X_train_proc, "toarray"):
                X_train_proc = X_train_proc.toarray()
            if hasattr(X_test_proc, "toarray"):
                X_test_proc = X_test_proc.toarray()

            # Precompute bounded subsamples for O(n^2) kernel SVM/SVR and KNN on large datasets
            X_train_svm, y_train_svm = X_train_proc, y_train_fit
            if len(X_train_proc) > 2000:
                try:
                    strat_arg = y_train_fit if (is_classification and len(np.unique(y_train_fit)) > 1) else None
                    X_train_svm, _, y_train_svm, _ = train_test_split(
                        X_train_proc,
                        y_train_fit,
                        train_size=2000,
                        random_state=req.random_state,
                        stratify=strat_arg,
                    )
                except Exception:
                    X_train_svm = X_train_proc[:2000]
                    y_train_svm = y_train_fit[:2000]

            X_train_knn, y_train_knn = X_train_proc, y_train_fit
            if len(X_train_proc) > 5000:
                try:
                    strat_arg = y_train_fit if (is_classification and len(np.unique(y_train_fit)) > 1) else None
                    X_train_knn, _, y_train_knn, _ = train_test_split(
                        X_train_proc,
                        y_train_fit,
                        train_size=5000,
                        random_state=req.random_state,
                        stratify=strat_arg,
                    )
                except Exception:
                    X_train_knn = X_train_proc[:5000]
                    y_train_knn = y_train_fit[:5000]

            # 8-12. Loop through selected algorithms
            total_algos = max(len(req.algorithms), 1)
            completed_algos: List[str] = []
            for algo_idx, algo_identifier in enumerate(req.algorithms):
                job_check = db.query(TrainingJob).filter(TrainingJob.id == job_id).first()
                if job_check and job_check.status in ("Cancelling", "Cancelled"):
                    job_check.status = "Cancelled"
                    job_check.current_stage = "Cancelled by user"
                    job_check.completed_at = datetime.now(timezone.utc)
                    db.commit()
                    return trained_results

                if job_check:
                    job_check.current_stage = f"Evaluating {algo_identifier} ({algo_idx + 1}/{total_algos})..."
                    job_check.progress_pct = max(10, int((algo_idx / total_algos) * 84) + 8)
                    db.commit()

                start_time = time.time()
                algo_params = dict((req.hyperparameters or {}).get(algo_identifier, {}))
                algo_key = algo_identifier.strip().lower()

                if balance_classes:
                    if "xgboost" in algo_key:
                        algo_params.setdefault("scale_pos_weight", xgb_scale_pos_weight)
                    elif any(k in algo_key for k in ("logistic", "decision", "random_forest", "random forest", "svc", "svm", "support")):
                        algo_params.setdefault("class_weight", "balanced")

                # 9. Initialize algorithm estimator
                estimator = create_model(
                    problem_type=req.problem_type,
                    algorithm_name=algo_identifier,
                    hyperparameters=algo_params
                )

                # 10. Optional Auto-Tuning (RandomizedSearchCV) & Fit on pre-transformed features
                is_svm_algo = algo_key in (
                    "svc", "svm", "support vector machine", "support_vector_machine",
                    "svr", "support_vector_regressor", "support vector regressor",
                )
                is_knn_algo = "knn" in algo_key or "nearest" in algo_key
                if is_svm_algo and len(X_train_proc) > 2000:
                    fit_X, fit_y = X_train_svm, y_train_svm
                elif is_knn_algo and len(X_train_proc) > 5000:
                    fit_X, fit_y = X_train_knn, y_train_knn
                else:
                    fit_X, fit_y = X_train_proc, y_train_fit

                scoring_name = "f1_weighted" if is_classification else "r2"
                tuning_info: Optional[Dict[str, Any]] = None
                cv_info: Optional[Dict[str, Any]] = None

                if auto_tune:
                    param_space = TrainingService._get_tuning_space(is_classification, algo_key)
                    if param_space:
                        total_combos = 1
                        for vals in param_space.values():
                            total_combos *= len(vals)
                        tune_fold_cap = min(cv_folds, 3) if (len(fit_X) > 4000 or is_svm_algo or "gradient" in algo_key or "xgboost" in algo_key) else cv_folds
                        tune_splitter, eff_tune_folds = TrainingService._build_cv_splitter(
                            is_classification, np.asarray(fit_y), tune_fold_cap, req.random_state
                        )
                        if tune_splitter is not None and total_combos > 1:
                            n_iter = min(6, total_combos)
                            try:
                                search = RandomizedSearchCV(
                                    estimator=estimator,
                                    param_distributions=param_space,
                                    n_iter=n_iter,
                                    cv=tune_splitter,
                                    scoring=scoring_name,
                                    random_state=req.random_state,
                                    n_jobs=1,
                                    refit=True,
                                    error_score="raise",
                                )
                                search.fit(fit_X, fit_y)
                                estimator = search.best_estimator_
                                clean_best = {
                                    k: TrainingService._sanitize_param_value(v)
                                    for k, v in (search.best_params_ or {}).items()
                                }
                                algo_params.update(clean_best)
                                best_score = float(search.best_score_)
                                tuning_info = {
                                    "method": "RandomizedSearchCV",
                                    "n_iter": n_iter,
                                    "cv_folds": eff_tune_folds,
                                    "scoring": scoring_name,
                                    "best_cv_score": round(best_score * 100, 2) if is_classification else round(best_score, 4),
                                    "best_params": clean_best,
                                }
                            except Exception as tune_exc:
                                logger.warning(f"Auto-tuning skipped for {algo_identifier}: {tune_exc}")

                if tuning_info is None:
                    estimator.fit(fit_X, fit_y)

                if enable_cv:
                    cv_splitter, eff_cv_folds = TrainingService._build_cv_splitter(
                        is_classification, np.asarray(fit_y), cv_folds, req.random_state
                    )
                    if cv_splitter is not None:
                        try:
                            cv_est = create_model(
                                problem_type=req.problem_type,
                                algorithm_name=algo_identifier,
                                hyperparameters=algo_params,
                            )
                            raw_scores = cross_val_score(
                                cv_est,
                                fit_X,
                                fit_y,
                                cv=cv_splitter,
                                scoring=scoring_name,
                                n_jobs=1,
                            )
                            scale = 100.0 if is_classification else 1.0
                            digits = 2 if is_classification else 4
                            cv_info = {
                                "folds": eff_cv_folds,
                                "scoring": scoring_name,
                                "mean": round(float(np.mean(raw_scores)) * scale, digits),
                                "std": round(float(np.std(raw_scores)) * scale, digits),
                                "scores": [round(float(s) * scale, digits) for s in raw_scores],
                            }
                        except Exception as cv_exc:
                            logger.warning(f"Cross-validation skipped for {algo_identifier}: {cv_exc}")

                # Assemble fitted Pipeline for unified inference & artifact serialization
                full_pipeline = Pipeline(steps=[
                    ("preprocessor", preprocessor),
                    ("model", estimator)
                ])

                # 11. Evaluate estimator on pre-transformed test split
                y_pred = estimator.predict(X_test_proc)

                y_prob = None
                if is_classification and hasattr(estimator, "predict_proba"):
                    try:
                        y_prob = estimator.predict_proba(X_test_proc)
                    except Exception:
                        y_prob = None

                elapsed_seconds = round(time.time() - start_time, 2)
                duration_str = f"{elapsed_seconds}s"

                if is_classification:
                    metrics = evaluate_classification(
                        y_test_eval, y_pred, y_prob=y_prob, labels=list(range(len(class_labels)))
                    )
                    # Restore human-readable class names in confusion matrix & report
                    if "confusion_matrix" in metrics:
                        metrics["confusion_matrix"]["labels"] = class_labels
                    if "classification_report" in metrics and isinstance(metrics["classification_report"], dict):
                        mapped_report = {}
                        for k, v in metrics["classification_report"].items():
                            if k.isdigit() and int(k) < len(class_labels):
                                mapped_report[class_labels[int(k)]] = v
                            else:
                                mapped_report[k] = v
                        metrics["classification_report"] = mapped_report
                else:
                    metrics = evaluate_regression(y_test, y_pred)

                if not use_top_k:
                    metrics["feature_importance"] = compute_feature_importance(
                        full_pipeline, X_test, y_test, features
                    )
                metrics["hyperparameters"] = algo_params
                metrics["training_duration"] = duration_str
                if cv_info is not None:
                    metrics["cv"] = cv_info
                if tuning_info is not None:
                    metrics["tuning"] = tuning_info
                metrics["preprocessing"] = {
                    "missing_values": missing_strategy,
                    "remove_duplicates": bool(getattr(req, "remove_duplicates", False)),
                    "encoding": encoding_method,
                    "scaling": scaling_method,
                    "test_size": req.test_size,
                    "balance_classes": balance_classes,
                    "enable_cv": enable_cv,
                    "cv_folds": cv_folds if enable_cv else None,
                    "auto_tune": auto_tune,
                }

                rank_key = TrainingService._rank_key(metrics, is_classification)
                eval_summary = {
                    "algorithm": algo_identifier,
                    "problem_type": req.problem_type,
                    "duration": duration_str,
                    "rank_score": rank_key[0],
                    "accuracy": metrics.get("accuracy"),
                    "precision": metrics.get("precision"),
                    "recall": metrics.get("recall"),
                    "f1Score": metrics.get("f1Score"),
                    "roc_auc": metrics.get("roc_auc"),
                    "r2Score": metrics.get("r2Score"),
                    "mae": metrics.get("mae"),
                    "rmse": metrics.get("rmse"),
                    "cv_mean": cv_info["mean"] if cv_info else None,
                    "cv_std": cv_info["std"] if cv_info else None,
                    "cv_folds": cv_info["folds"] if cv_info else None,
                    "cv_scoring": cv_info["scoring"] if cv_info else None,
                    "tuned": tuning_info is not None,
                    "saved": False,
                    "model_id": None,
                }

                if use_top_k:
                    top_candidates.append((
                        rank_key,
                        algo_identifier,
                        full_pipeline,
                        metrics,
                        algo_params,
                        duration_str,
                        eval_summary,
                    ))
                    top_candidates.sort(key=lambda item: item[0], reverse=True)
                    top_candidates = top_candidates[:save_top_k]
                else:
                    saved_info = TrainingService._persist_trained_model(
                        db=db,
                        user_id=user_id,
                        dataset_id_val=dataset_id_val,
                        dataset_name_val=dataset_name_val,
                        job_id=job_id,
                        req=req,
                        algo_identifier=algo_identifier,
                        full_pipeline=full_pipeline,
                        features=features,
                        num_cols=num_cols,
                        cat_cols=cat_cols,
                        class_labels=class_labels,
                        label_encoder=label_encoder,
                        metrics=metrics,
                        algo_params=algo_params,
                        duration_str=duration_str,
                    )
                    eval_summary["saved"] = True
                    eval_summary["model_id"] = saved_info["id"]
                    trained_results.append(saved_info)

                evaluated_entries.append(eval_summary)
                completed_algos.append(algo_identifier)
                job_prog = db.query(TrainingJob).filter(TrainingJob.id == job_id).first()
                if job_prog:
                    job_prog.completed_algorithms = list(completed_algos)
                    job_prog.progress_pct = min(92, int(((algo_idx + 1) / total_algos) * 84) + 8)
                    db.commit()

            # Check once more before persisting Top-K models in case user cancelled during the final algorithm
            job_pre_save = db.query(TrainingJob).filter(TrainingJob.id == job_id).first()
            if job_pre_save and job_pre_save.status in ("Cancelling", "Cancelled"):
                job_pre_save.status = "Cancelled"
                job_pre_save.current_stage = "Cancelled by user"
                job_pre_save.completed_at = datetime.now(timezone.utc)
                db.commit()
                return trained_results

            if use_top_k:
                for _, algo_identifier, full_pipeline, metrics, algo_params, duration_str, eval_summary in top_candidates:
                    metrics["feature_importance"] = compute_feature_importance(
                        full_pipeline, X_test, y_test, features
                    )
                    saved_info = TrainingService._persist_trained_model(
                        db=db,
                        user_id=user_id,
                        dataset_id_val=dataset_id_val,
                        dataset_name_val=dataset_name_val,
                        job_id=job_id,
                        req=req,
                        algo_identifier=algo_identifier,
                        full_pipeline=full_pipeline,
                        features=features,
                        num_cols=num_cols,
                        cat_cols=cat_cols,
                        class_labels=class_labels,
                        label_encoder=label_encoder,
                        metrics=metrics,
                        algo_params=algo_params,
                        duration_str=duration_str,
                    )
                    eval_summary["saved"] = True
                    eval_summary["model_id"] = saved_info["id"]
                    trained_results.append(saved_info)

            # Sort full leaderboard best-first and store lightweight JSON summary in Supabase Storage
            evaluated_entries.sort(key=lambda item: item.get("rank_score", 0.0), reverse=True)
            try:
                leaderboard_path = f"training_jobs/user_{user_id}/{job_id}_leaderboard.json"
                StorageService.upload_bytes(
                    object_path=leaderboard_path,
                    data=json.dumps(evaluated_entries).encode("utf-8"),
                    content_type="application/json",
                    upsert=True,
                )
            except Exception as lb_exc:
                logger.warning(f"Could not upload job leaderboard for {job_id}: {lb_exc}")

            # Update job status on a fresh transaction
            job_row = db.query(TrainingJob).filter(TrainingJob.id == job_id).first()
            if job_row:
                job_row.status = "Completed"
                job_row.progress_pct = 100
                job_row.current_stage = "Completed"
                job_row.completed_at = datetime.now(timezone.utc)
                db.commit()

            return trained_results

        except Exception as e:
            db.rollback()
            job_row = db.query(TrainingJob).filter(TrainingJob.id == job_id).first()
            if job_row:
                job_row.status = "Failed"
                job_row.completed_at = datetime.now(timezone.utc)
                job_row.error_message = str(e)
                db.commit()
            raise e

    @staticmethod
    def start_training_job(
        req: TrainingRequest,
        user: User,
        db: Session
    ) -> TrainingJob:
        dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id).first()
        if not dataset:
            raise HTTPException(status_code=404, detail="Dataset not found")
        if dataset.user_id != user.id:
            raise HTTPException(status_code=403, detail="Access denied to this dataset")

        job_id = str(uuid.uuid4())
        job = TrainingJob(
            id=job_id,
            user_id=user.id,
            dataset_id=req.dataset_id,
            target_column=req.target_column,
            problem_type=req.problem_type,
            algorithms=req.algorithms,
            status="Pending",
            started_at=datetime.now(timezone.utc)
        )
        db.add(job)
        db.commit()
        db.refresh(job)
        return job

    @staticmethod
    def get_job_status(
        job_id: str,
        user: User,
        db: Session
    ) -> Dict[str, Any]:
        job = db.query(TrainingJob).filter(TrainingJob.id == job_id).first()
        if not job:
            raise HTTPException(status_code=404, detail="Training job not found")
        if job.user_id != user.id:
            raise HTTPException(status_code=403, detail="Access denied to this training job")

        dataset_name = job.dataset.dataset_name if job.dataset else "Dataset"
        models = db.query(TrainedModel).filter(TrainedModel.training_job_id == job_id).all()
        is_classification = (job.problem_type or "").lower() == "classification"
        best_id = None
        if models:
            best_obj = max(
                models,
                key=lambda m: TrainingService._rank_key(m.metrics or {}, is_classification),
            )
            best_id = best_obj.id

        models_data = []
        for m in models:
            models_data.append({
                "id": m.id,
                "name": m.model_name,
                "model_name": m.model_name,
                "algorithm": m.algorithm,
                "problem_type": m.problem_type,
                "target_column": m.target_column,
                "dataset_id": m.dataset_id,
                "dataset_name": dataset_name,
                "feature_columns": m.feature_columns,
                "metrics": m.metrics,
                "duration": m.metrics.get("training_duration", "1.5s"),
                "created_at": m.created_at.isoformat() if m.created_at else None,
                "is_best": (m.id == best_id),
            })

        leaderboard: List[Dict[str, Any]] = []
        if (job.status or "").lower() == "completed":
            try:
                leaderboard_path = f"training_jobs/user_{user.id}/{job.id}_leaderboard.json"
                raw_lb = StorageService.download_bytes(leaderboard_path)
                parsed_lb = json.loads(raw_lb.decode("utf-8"))
                if isinstance(parsed_lb, list):
                    leaderboard = parsed_lb
            except Exception:
                leaderboard = []

        return {
            "job_id": job.id,
            "status": job.status,
            "dataset_id": job.dataset_id,
            "dataset_name": dataset_name,
            "problem_type": job.problem_type,
            "target_column": job.target_column,
            "selected_algorithms": job.algorithms,
            "progress_pct": job.progress_pct or 0,
            "current_stage": job.current_stage,
            "completed_algorithms": job.completed_algorithms or [],
            "started_at": job.started_at,
            "completed_at": job.completed_at,
            "error_message": job.error_message,
            "models": models_data,
            "leaderboard": leaderboard,
        }

    @staticmethod
    def cancel_training_job(
        job_id: str,
        user: User,
        db: Session,
    ) -> Dict[str, Any]:
        job = db.query(TrainingJob).filter(TrainingJob.id == job_id).first()
        if not job:
            raise HTTPException(status_code=404, detail="Training job not found")
        if job.user_id != user.id:
            raise HTTPException(status_code=403, detail="Access denied to this training job")

        if job.status in ("Completed", "Failed", "Cancelled"):
            return {"job_id": job.id, "status": job.status}

        job.status = "Cancelled" if job.status == "Pending" else "Cancelling"
        job.current_stage = "Cancelling training job..."
        if job.status == "Cancelled":
            job.completed_at = datetime.now(timezone.utc)
        db.commit()
        return {"job_id": job.id, "status": job.status}

    @staticmethod
    def get_user_training_history(user: User, db: Session) -> List[Dict[str, Any]]:
        models = (
            db.query(TrainedModel)
            .options(joinedload(TrainedModel.dataset))
            .filter(TrainedModel.user_id == user.id)
            .order_by(TrainedModel.created_at.desc())
            .all()
        )
        from app.services.model_service import ModelService
        history = []
        for m in models:
            history.append({
                "id": m.id,
                "modelName": m.model_name,
                "algorithm": m.algorithm,
                "datasetName": ModelService.resolve_dataset_name(m),
                "problemType": m.problem_type,
                "target": m.target_column,
                "trainingDate": m.created_at.strftime("%b %d, %Y - %H:%M"),
                "duration": m.metrics.get("training_duration", "1.2s"),
                "metrics": m.metrics,
                "status": "Success",
                "hyperparameters": m.metrics.get("hyperparameters", {})
            })
        return history

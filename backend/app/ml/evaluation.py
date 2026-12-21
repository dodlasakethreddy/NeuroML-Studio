from typing import Dict, Any, List, Optional
import numpy as np
from sklearn.inspection import permutation_importance
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    roc_curve,
    confusion_matrix,
    classification_report,
    r2_score,
    mean_absolute_error,
    mean_squared_error,
)

def evaluate_classification(y_true, y_pred, y_prob=None, labels: List[Any] = None) -> Dict[str, Any]:
    """Calculate comprehensive classification metrics."""
    acc = float(accuracy_score(y_true, y_pred))
    
    # Handle multiclass vs binary gracefully with weighted average
    precision = float(precision_score(y_true, y_pred, average="weighted", zero_division=0))
    recall = float(recall_score(y_true, y_pred, average="weighted", zero_division=0))
    f1 = float(f1_score(y_true, y_pred, average="weighted", zero_division=0))

    roc_auc: Optional[float] = None
    roc_curve_points: List[Dict[str, float]] = []
    threshold_curve: List[Dict[str, Any]] = []
    if y_prob is not None:
        try:
            probs = np.asarray(y_prob)
            distinct_classes = np.unique(y_true)
            if len(distinct_classes) == 2 and probs.ndim == 2 and probs.shape[1] >= 2:
                pos_probs = probs[:, 1]
                roc_auc = round(float(roc_auc_score(y_true, pos_probs)) * 100, 2)
                fpr, tpr, _ = roc_curve(y_true, pos_probs)
                if len(fpr) > 30:
                    indices = np.linspace(0, len(fpr) - 1, 30, dtype=int)
                else:
                    indices = np.arange(len(fpr))
                roc_curve_points = [
                    {"fpr": round(float(fpr[i]), 4), "tpr": round(float(tpr[i]), 4)}
                    for i in indices
                ]

                y_bin = np.asarray(y_true, dtype=int)
                total_bin = len(y_bin)
                if total_bin > 0:
                    for t_int in range(5, 100, 5):
                        t = round(t_int / 100.0, 2)
                        preds_t = (pos_probs >= t).astype(int)
                        tp = int(np.sum((y_bin == 1) & (preds_t == 1)))
                        tn = int(np.sum((y_bin == 0) & (preds_t == 0)))
                        fp = int(np.sum((y_bin == 0) & (preds_t == 1)))
                        fn = int(np.sum((y_bin == 1) & (preds_t == 0)))
                        t_acc = (tp + tn) / total_bin
                        t_prec = tp / (tp + fp) if (tp + fp) > 0 else 0.0
                        t_rec = tp / (tp + fn) if (tp + fn) > 0 else 0.0
                        t_f1 = (2 * t_prec * t_rec) / (t_prec + t_rec) if (t_prec + t_rec) > 0 else 0.0
                        threshold_curve.append({
                            "threshold": t,
                            "accuracy": round(t_acc * 100, 2),
                            "precision": round(t_prec * 100, 2),
                            "recall": round(t_rec * 100, 2),
                            "f1Score": round(t_f1 * 100, 2),
                            "tn": tn,
                            "fp": fp,
                            "fn": fn,
                            "tp": tp,
                        })
            elif len(distinct_classes) > 2 and probs.ndim == 2 and probs.shape[1] >= len(distinct_classes):
                roc_auc = round(
                    float(roc_auc_score(y_true, probs, multi_class="ovr", average="weighted")) * 100,
                    2,
                )
        except Exception:
            roc_auc = None
            roc_curve_points = []
            threshold_curve = []

    # Confusion matrix
    if labels is None:
        unique_labels = sorted(list(set(y_true) | set(y_pred)))
    else:
        unique_labels = labels

    cm = confusion_matrix(y_true, y_pred, labels=unique_labels).tolist()

    # Detailed report
    report = classification_report(y_true, y_pred, output_dict=True, zero_division=0)

    # Format percentage display helpers for frontend
    return {
        "accuracy": round(acc * 100, 2),
        "precision": round(precision * 100, 2),
        "recall": round(recall * 100, 2),
        "f1Score": round(f1 * 100, 2),
        "roc_auc": roc_auc,
        "roc_curve": roc_curve_points,
        "threshold_curve": threshold_curve,
        "raw_accuracy": acc,
        "raw_precision": precision,
        "raw_recall": recall,
        "raw_f1": f1,
        "confusion_matrix": {
            "matrix": cm,
            "labels": [str(l) for l in unique_labels]
        },
        "classification_report": report
    }

def evaluate_regression(y_true, y_pred) -> Dict[str, Any]:
    """Calculate comprehensive regression metrics."""
    r2 = float(r2_score(y_true, y_pred))
    mae = float(mean_absolute_error(y_true, y_pred))
    mse = float(mean_squared_error(y_true, y_pred))
    rmse = float(np.sqrt(mse))

    # Calculate small sample of residuals for visualization
    y_t = np.array(y_true)
    y_p = np.array(y_pred)
    sample_indices = np.random.choice(len(y_t), size=min(10, len(y_t)), replace=False)
    residuals_sample = [
        {
            "actual": round(float(y_t[idx]), 3),
            "predicted": round(float(y_p[idx]), 3),
            "residual": round(float(y_p[idx] - y_t[idx]), 3)
        }
        for idx in sample_indices
    ]

    return {
        "r2Score": round(r2, 4),
        "mae": round(mae, 4),
        "mse": round(mse, 4),
        "rmse": round(rmse, 4),
        "residuals": residuals_sample
    }


def _map_transformed_scores_to_features(
    preprocessor,
    raw_transformed: np.ndarray,
    features: List[str],
) -> Optional[Dict[str, float]]:
    """Aggregate encoded/scaled feature weights back to original input column names."""
    if preprocessor is None or not hasattr(preprocessor, "transformers_"):
        return None

    col_scores: Dict[str, float] = {col: 0.0 for col in features}
    idx = 0

    for name, transformer, cols in preprocessor.transformers_:
        if name == "remainder" or transformer == "drop":
            continue
        if name == "num":
            for c in cols:
                if idx >= len(raw_transformed):
                    return None
                col_scores[c] = col_scores.get(c, 0.0) + float(raw_transformed[idx])
                idx += 1
        elif name == "cat":
            enc = transformer.named_steps.get("encoder") if hasattr(transformer, "named_steps") else None
            if enc is not None and hasattr(enc, "categories_"):
                n_outs = getattr(enc, "_n_features_outs", None)
                for i, (c, cats) in enumerate(zip(cols, enc.categories_)):
                    span = int(n_outs[i]) if n_outs is not None and i < len(n_outs) else len(cats)
                    if idx + span > len(raw_transformed):
                        return None
                    col_scores[c] = col_scores.get(c, 0.0) + float(np.sum(raw_transformed[idx:idx + span]))
                    idx += span
            else:
                for c in cols:
                    if idx >= len(raw_transformed):
                        return None
                    col_scores[c] = col_scores.get(c, 0.0) + float(raw_transformed[idx])
                    idx += 1

    if idx != len(raw_transformed):
        return None
    return col_scores


def compute_feature_importance(
    full_pipeline,
    X_test,
    y_test,
    features: List[str],
) -> List[Dict[str, Any]]:
    """
    Compute normalized percentage feature importance for any fitted pipeline.
    Uses intrinsic tree importances or linear coefficients when aligned with the
    preprocessor output, and falls back to permutation importance otherwise.
    """
    if not features:
        return []

    model = full_pipeline.named_steps.get("model") if hasattr(full_pipeline, "named_steps") else None
    preprocessor = full_pipeline.named_steps.get("preprocessor") if hasattr(full_pipeline, "named_steps") else None

    col_scores: Optional[Dict[str, float]] = None
    method = "permutation"

    if model is not None:
        raw_weights = None
        if hasattr(model, "feature_importances_"):
            raw_weights = np.abs(np.asarray(model.feature_importances_, dtype=float)).ravel()
            method = "tree_importance"
        elif hasattr(model, "coef_"):
            coef = np.asarray(model.coef_, dtype=float)
            raw_weights = np.mean(np.abs(coef), axis=0).ravel() if coef.ndim > 1 else np.abs(coef).ravel()
            method = "linear_coef"

        if raw_weights is not None:
            col_scores = _map_transformed_scores_to_features(preprocessor, raw_weights, features)

    if col_scores is None:
        method = "permutation"
        try:
            sample_n = min(300, len(X_test))
            if sample_n < 2:
                return []
            X_sample = X_test.iloc[:sample_n] if hasattr(X_test, "iloc") else X_test[:sample_n]
            y_sample = y_test[:sample_n]
            perm = permutation_importance(
                full_pipeline,
                X_sample,
                y_sample,
                n_repeats=5,
                random_state=42,
                n_jobs=1,
            )
            means = np.maximum(np.asarray(perm.importances_mean, dtype=float), 0.0)
            col_scores = {
                feat: float(means[i]) if i < len(means) else 0.0
                for i, feat in enumerate(features)
            }
        except Exception:
            return []

    total = float(sum(max(v, 0.0) for v in col_scores.values()))
    ranked = sorted(col_scores.items(), key=lambda kv: kv[1], reverse=True)

    result: List[Dict[str, Any]] = []
    for feat, score in ranked[:15]:
        positive_score = max(float(score), 0.0)
        pct = round((positive_score / total) * 100, 2) if total > 0 else 0.0
        result.append({
            "feature": feat,
            "importance": pct,
            "raw_score": round(positive_score, 4),
            "method": method,
        })
    return result

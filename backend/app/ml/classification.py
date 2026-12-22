import os
from typing import Dict, Any
from sklearn.linear_model import LogisticRegression
from sklearn.neighbors import KNeighborsClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.svm import SVC
from sklearn.naive_bayes import GaussianNB
# pyrefly: ignore[missing-import]
import xgboost as xgb

def _worker_jobs() -> int:
    # Render free tier runs on 0.1 vCPU / 512 MB RAM; multi-process n_jobs>1 thrashes CPU and spikes RAM.
    if os.getenv("RENDER"):
        return 1
    return min(2, max(1, os.cpu_count() or 1))

def get_logistic_regression(params: Dict[str, Any]) -> LogisticRegression:
    c_val = float(params.get("C", 1.0))
    max_iter = int(params.get("max_iter", 200))
    solver = str(params.get("solver", "lbfgs"))
    class_weight = params.get("class_weight")
    return LogisticRegression(
        C=c_val,
        max_iter=max_iter,
        solver=solver,
        tol=1e-3,
        class_weight=class_weight,
        random_state=42,
    )

def get_knn(params: Dict[str, Any]) -> KNeighborsClassifier:
    n_neighbors = int(params.get("n_neighbors", 5))
    weights = str(params.get("weights", "uniform"))
    metric = str(params.get("metric", "minkowski"))
    return KNeighborsClassifier(n_neighbors=n_neighbors, weights=weights, metric=metric, n_jobs=_worker_jobs())

def get_decision_tree_classifier(params: Dict[str, Any]) -> DecisionTreeClassifier:
    max_depth = params.get("max_depth")
    if max_depth is not None:
        max_depth = int(max_depth)
    min_samples_split = int(params.get("min_samples_split", 2))
    criterion = str(params.get("criterion", "gini"))
    class_weight = params.get("class_weight")
    return DecisionTreeClassifier(
        max_depth=max_depth,
        min_samples_split=min_samples_split,
        criterion=criterion,
        class_weight=class_weight,
        random_state=42,
    )

def get_random_forest_classifier(params: Dict[str, Any]) -> RandomForestClassifier:
    n_estimators = int(params.get("n_estimators", 100))
    max_depth = params.get("max_depth")
    if max_depth is not None:
        max_depth = int(max_depth)
    min_samples_split = int(params.get("min_samples_split", 2))
    criterion = str(params.get("criterion", "gini"))
    class_weight = params.get("class_weight")
    return RandomForestClassifier(
        n_estimators=n_estimators,
        max_depth=max_depth,
        min_samples_split=min_samples_split,
        criterion=criterion,
        class_weight=class_weight,
        random_state=42,
        n_jobs=_worker_jobs()
    )

def get_svc(params: Dict[str, Any]) -> SVC:
    c_val = float(params.get("C", 1.0))
    kernel = str(params.get("kernel", "rbf"))
    gamma = str(params.get("gamma", "scale"))
    class_weight = params.get("class_weight")
    # probability=True is essential for predicting class probabilities; cache_size/tol/max_iter keep it fast
    return SVC(
        C=c_val,
        kernel=kernel,
        gamma=gamma,
        class_weight=class_weight,
        probability=True,
        cache_size=200,
        tol=1e-3,
        max_iter=1200,
        random_state=42,
    )

def get_gaussian_nb(params: Dict[str, Any]) -> GaussianNB:
    var_smoothing = float(params.get("var_smoothing", 1e-9))
    return GaussianNB(var_smoothing=var_smoothing)

def get_gradient_boosting_classifier(params: Dict[str, Any]) -> GradientBoostingClassifier:
    n_estimators = int(params.get("n_estimators", 100))
    learning_rate = float(params.get("learning_rate", 0.1))
    max_depth = int(params.get("max_depth", 3))
    return GradientBoostingClassifier(
        n_estimators=n_estimators,
        learning_rate=learning_rate,
        max_depth=max_depth,
        n_iter_no_change=5,
        validation_fraction=0.1,
        tol=1e-3,
        random_state=42
    )

def get_xgboost_classifier(params: Dict[str, Any]) -> xgb.XGBClassifier:
    n_estimators = int(params.get("n_estimators", 100))
    learning_rate = float(params.get("learning_rate", 0.1))
    max_depth = int(params.get("max_depth", 6))
    subsample = float(params.get("subsample", 0.8))
    scale_pos_weight = float(params.get("scale_pos_weight", 1.0))
    return xgb.XGBClassifier(
        n_estimators=n_estimators,
        learning_rate=learning_rate,
        max_depth=max_depth,
        subsample=subsample,
        scale_pos_weight=scale_pos_weight,
        tree_method="hist",
        random_state=42,
        n_jobs=_worker_jobs(),
        eval_metric="logloss"
    )

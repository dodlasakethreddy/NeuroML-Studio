from datetime import datetime
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, ConfigDict, Field

class TrainingRequest(BaseModel):
    dataset_id: str
    problem_type: str = Field(..., description="Classification or Regression")
    target_column: str
    selected_features: List[str]
    algorithms: List[str] = Field(..., min_length=1, description="List of algorithm IDs or names")
    test_size: float = Field(default=0.2, ge=0.05, le=0.5)
    random_state: int = Field(default=42)
    hyperparameters: Optional[Dict[str, Dict[str, Any]]] = Field(default_factory=dict)
    missing_values: str = Field(default="median", description="mean, median, mode, drop, or constant")
    remove_duplicates: bool = Field(default=False)
    encoding: str = Field(default="one_hot", description="one_hot or label")
    scaling: str = Field(default="standard", description="standard, minmax, robust, or none")
    balance_classes: bool = Field(default=False, description="Apply class balancing for imbalanced classification")
    enable_cv: bool = Field(default=False, description="Run K-Fold cross-validation on training split")
    cv_folds: int = Field(default=5, ge=2, le=10, description="Number of folds for K-Fold cross-validation")
    auto_tune: bool = Field(default=False, description="Run RandomizedSearchCV hyperparameter tuning")
    save_top_k: Optional[int] = Field(default=None, ge=1, le=20, description="If set, evaluate all algorithms and persist only the top-K models")

class TrainingJobResponse(BaseModel):
    job_id: str
    status: str
    dataset_id: str
    problem_type: str
    target_column: str
    selected_algorithms: List[str]
    started_at: datetime
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = None
    trained_models_count: int = 0

    model_config = ConfigDict(from_attributes=True)

class TrainingJobDetailResponse(BaseModel):
    job_id: str
    status: str
    dataset_id: str
    dataset_name: Optional[str] = None
    problem_type: str
    target_column: str
    selected_algorithms: List[str]
    progress_pct: int = 0
    current_stage: Optional[str] = None
    completed_algorithms: List[str] = []
    started_at: datetime
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = None
    models: List[Dict[str, Any]] = []
    leaderboard: List[Dict[str, Any]] = []

class TrainingHistoryItem(BaseModel):
    id: str
    modelName: str
    algorithm: str
    datasetName: str
    problemType: str
    target: str
    trainingDate: str
    duration: str
    metrics: Dict[str, Any]
    status: str
    hyperparameters: Optional[Dict[str, Any]] = None

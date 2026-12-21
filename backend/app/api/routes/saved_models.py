import io
from typing import List
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.database.models import User
from app.core.dependencies import get_current_user
from app.schemas.model import TrainedModelResponse
from app.services.model_service import ModelService
from app.services.training_service import TrainingService

router = APIRouter(prefix="/models", tags=["Saved Models"])

@router.get("/", response_model=List[TrainedModelResponse])
def get_all_models(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    models = ModelService.get_user_models(current_user, db)
    best_by_group = {}
    for m in models:
        resolved_ds = ModelService.resolve_dataset_name(m)
        group_key = (m.dataset_id or f"deleted:{resolved_ds}", (m.problem_type or "").lower())
        is_cls = group_key[1] == "classification"
        score = TrainingService._rank_key(m.metrics or {}, is_cls)
        if group_key not in best_by_group or score > best_by_group[group_key][1]:
            best_by_group[group_key] = (m.id, score)
    best_ids = {pair[0] for pair in best_by_group.values()}

    return [
        TrainedModelResponse(
            id=m.id,
            model_name=m.model_name,
            algorithm=m.algorithm,
            problem_type=m.problem_type,
            target_column=m.target_column,
            dataset_id=m.dataset_id,
            dataset_name=ModelService.resolve_dataset_name(m),
            training_job_id=m.training_job_id,
            feature_columns=m.feature_columns,
            metrics=m.metrics,
            created_at=m.created_at,
            duration=m.metrics.get("training_duration", "1.5s"),
            is_best=(m.id in best_ids),
        )
        for m in models
    ]

@router.get("/{model_id}", response_model=TrainedModelResponse)
def get_model_by_id(
    model_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    m = ModelService.get_model(model_id, current_user, db)
    return TrainedModelResponse(
        id=m.id,
        model_name=m.model_name,
        algorithm=m.algorithm,
        problem_type=m.problem_type,
        target_column=m.target_column,
        dataset_id=m.dataset_id,
        dataset_name=ModelService.resolve_dataset_name(m),
        training_job_id=m.training_job_id,
        feature_columns=m.feature_columns,
        metrics=m.metrics,
        created_at=m.created_at,
        duration=m.metrics.get("training_duration", "1.5s")
    )

@router.delete("/{model_id}")
def delete_model(
    model_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ModelService.delete_model(model_id, current_user, db)
    return {"message": "Model and associated artifacts deleted successfully."}

@router.get("/{model_id}/download")
def download_model_artifact(
    model_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    filename, model_bytes = ModelService.get_model_download(model_id, current_user, db)
    return StreamingResponse(
        io.BytesIO(model_bytes),
        media_type="application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )

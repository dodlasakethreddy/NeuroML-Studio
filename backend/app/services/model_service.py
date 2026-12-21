import posixpath
from typing import List, Tuple
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload
from app.database.models import User, TrainedModel
from app.services.storage_service import StorageService

class ModelService:

    @staticmethod
    def resolve_dataset_name(model: TrainedModel) -> str:
        if model.dataset and model.dataset.dataset_name:
            return model.dataset.dataset_name
        name = model.model_name or ""
        if name.endswith(")") and "(" in name:
            extracted = name[name.rfind("(") + 1 : -1].strip()
            if extracted:
                return f"{extracted} (Removed)"
        return "Deleted Dataset"

    @staticmethod
    def get_user_models(user: User, db: Session) -> List[TrainedModel]:
        return (
            db.query(TrainedModel)
            .options(joinedload(TrainedModel.dataset))
            .filter(TrainedModel.user_id == user.id)
            .order_by(TrainedModel.created_at.desc())
            .all()
        )

    @staticmethod
    def get_model(model_id: str, user: User, db: Session) -> TrainedModel:
        model = db.query(TrainedModel).filter(TrainedModel.id == model_id).first()
        if not model:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Model not found")
        if model.user_id != user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this model")
        return model

    @staticmethod
    def delete_model(model_id: str, user: User, db: Session) -> bool:
        model = ModelService.get_model(model_id, user, db)
        StorageService.delete_object(model.model_path)
        db.delete(model)
        db.commit()
        return True

    @staticmethod
    def get_model_download(model_id: str, user: User, db: Session) -> Tuple[str, bytes]:
        model = ModelService.get_model(model_id, user, db)
        model_bytes = StorageService.download_bytes(model.model_path)
        filename = posixpath.basename(model.model_path) or f"{model.id}.joblib"
        return filename, model_bytes

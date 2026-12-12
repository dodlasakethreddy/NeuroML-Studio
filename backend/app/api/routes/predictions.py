import io
from typing import List
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.database.models import User
from app.core.dependencies import get_current_user
from app.schemas.prediction import (
    PredictionRequest,
    PredictionResponse,
    PredictionHistoryItem,
)
from app.services.prediction_service import PredictionService

router = APIRouter(prefix="/predictions", tags=["Predictions"])

@router.get("/history", response_model=List[PredictionHistoryItem])
def get_prediction_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    history = PredictionService.get_user_prediction_history(current_user, db)
    return [PredictionHistoryItem(**item) for item in history]

@router.get("/batch/{prediction_id}/download")
def download_batch_prediction_csv(
    prediction_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    filename, csv_bytes = PredictionService.get_batch_download(prediction_id, current_user, db)
    return StreamingResponse(
        io.BytesIO(csv_bytes),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )

@router.delete("/{prediction_id}", status_code=status.HTTP_200_OK)
def delete_prediction(
    prediction_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    PredictionService.delete_prediction(prediction_id, current_user, db)
    return {"message": "Prediction record deleted successfully.", "prediction_id": prediction_id}

@router.post("/{model_id}/batch", status_code=status.HTTP_200_OK)
async def make_batch_prediction(
    model_id: str,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only CSV (.csv) files are supported for batch prediction.",
        )
    file_bytes = await file.read()
    return PredictionService.run_batch_prediction(
        model_id=model_id,
        file_bytes=file_bytes,
        filename=file.filename,
        user=current_user,
        db=db,
    )

@router.post("/{model_id}", response_model=PredictionResponse, status_code=status.HTTP_200_OK)
def make_prediction(
    model_id: str,
    req: PredictionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    result = PredictionService.run_prediction(
        model_id=model_id,
        input_data=req.inputs,
        user=current_user,
        db=db
    )
    return PredictionResponse(**result)

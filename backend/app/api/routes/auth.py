from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.database.models import User, Dataset, TrainingJob, TrainedModel, Prediction
from app.schemas.auth import UserRegister, UserLogin, UserProfileUpdate, UserResponse, Token
from app.core.security import hash_password, verify_password, create_access_token
from app.core.dependencies import get_current_user
from app.core.config import settings
from app.services.storage_service import StorageService

router = APIRouter(prefix="/auth", tags=["Authentication"])

COOKIE_NAME = "access_token"

@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(user_in: UserRegister, response: Response, db: Session = Depends(get_db)):
    # Validate uniqueness
    if db.query(User).filter(User.username == user_in.username).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already registered. Please choose another username."
        )
    if db.query(User).filter(User.email == user_in.email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email address already registered."
        )

    # Hash password and create user
    hashed_pw = hash_password(user_in.password)
    user = User(
        username=user_in.username,
        email=user_in.email,
        hashed_password=hashed_pw
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Generate token
    access_token = create_access_token(subject=user.id)

    # Set HTTP-only cookie (HTTPS cross-origin requires SameSite=None + Secure=True)
    max_age = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    response.set_cookie(
        key=COOKIE_NAME,
        value=access_token,
        httponly=True,
        max_age=max_age,
        expires=max_age,
        samesite="none" if settings.is_https_frontend else "lax",
        secure=settings.is_https_frontend
    )

    return Token(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse.model_validate(user)
    )

@router.post("/login", response_model=Token)
def login(login_in: UserLogin, response: Response, db: Session = Depends(get_db)):
    user = None
    if login_in.email:
        user = db.query(User).filter(User.email == login_in.email).first()
    elif login_in.username:
        user = db.query(User).filter(User.username == login_in.username).first()

    if not user or not verify_password(login_in.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email/username or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(subject=user.id)

    # Set HTTP-only cookie (HTTPS cross-origin requires SameSite=None + Secure=True)
    max_age = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    response.set_cookie(
        key=COOKIE_NAME,
        value=access_token,
        httponly=True,
        max_age=max_age,
        expires=max_age,
        samesite="none" if settings.is_https_frontend else "lax",
        secure=settings.is_https_frontend
    )

    return Token(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse.model_validate(user)
    )

@router.get("/me", response_model=UserResponse)
def get_current_user_profile(current_user: User = Depends(get_current_user)):
    return UserResponse.model_validate(current_user)

@router.patch("/me", response_model=UserResponse)
def update_current_user_profile(
    profile_in: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if profile_in.display_name is not None:
        current_user.display_name = profile_in.display_name.strip() or None
    if profile_in.role is not None:
        current_user.role = profile_in.role.strip() or None
    if profile_in.avatar_url is not None:
        current_user.avatar_url = profile_in.avatar_url.strip() or None
    db.commit()
    db.refresh(current_user)
    return UserResponse.model_validate(current_user)

@router.post("/logout")
def logout(response: Response, current_user: User = Depends(get_current_user)):
    response.delete_cookie(
        key=COOKIE_NAME,
        samesite="none" if settings.is_https_frontend else "lax",
        secure=settings.is_https_frontend,
        httponly=True
    )
    return {"message": "Successfully logged out. Client authentication cookie cleared."}


def _delete_user_storage_artifacts(user_id: int, db: Session) -> int:
    """Collect and delete all Supabase Storage datasets, models, leaderboards, and batch CSVs owned by user_id."""
    model_paths = [
        row[0]
        for row in db.query(TrainedModel.model_path).filter(TrainedModel.user_id == user_id).all()
        if row[0]
    ]
    dataset_paths = [
        row[0]
        for row in db.query(Dataset.file_path).filter(Dataset.user_id == user_id).all()
        if row[0]
    ]
    job_leaderboard_paths = [
        f"training_jobs/user_{user_id}/{row[0]}_leaderboard.json"
        for row in db.query(TrainingJob.id).filter(TrainingJob.user_id == user_id).all()
        if row[0]
    ]
    batch_paths = [
        row[0].get("output_file_path")
        for row in db.query(Prediction.input_data).filter(Prediction.user_id == user_id).all()
        if isinstance(row[0], dict) and row[0].get("output_file_path")
    ]
    all_storage_paths = list(dict.fromkeys(model_paths + dataset_paths + job_leaderboard_paths + batch_paths))
    if all_storage_paths:
        StorageService.delete_objects(all_storage_paths, ignore_errors=True)
    return len(all_storage_paths)


@router.delete("/workspace")
def clear_user_workspace_data(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete all datasets, trained models, jobs, and predictions for the user while keeping the account."""
    deleted_files = _delete_user_storage_artifacts(current_user.id, db)

    deleted_predictions = db.query(Prediction).filter(Prediction.user_id == current_user.id).delete(synchronize_session=False)
    deleted_models = db.query(TrainedModel).filter(TrainedModel.user_id == current_user.id).delete(synchronize_session=False)
    deleted_jobs = db.query(TrainingJob).filter(TrainingJob.user_id == current_user.id).delete(synchronize_session=False)
    deleted_datasets = db.query(Dataset).filter(Dataset.user_id == current_user.id).delete(synchronize_session=False)
    db.commit()

    return {
        "message": "All saved models, datasets, training jobs, and predictions deleted permanently.",
        "deleted_datasets": deleted_datasets,
        "deleted_models": deleted_models,
        "deleted_jobs": deleted_jobs,
        "deleted_predictions": deleted_predictions,
        "deleted_files_count": deleted_files,
    }


@router.delete("/me")
def delete_current_user_account(
    response: Response,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Permanently delete the authenticated user, Supabase Storage artifacts, and DB records."""
    deleted_files = _delete_user_storage_artifacts(current_user.id, db)

    db.delete(current_user)
    db.commit()

    response.delete_cookie(
        key=COOKIE_NAME,
        samesite="none" if settings.is_https_frontend else "lax",
        secure=settings.is_https_frontend,
        httponly=True,
    )
    return {
        "message": "Account and all associated datasets, models, and predictions deleted successfully.",
        "deleted_files_count": deleted_files,
    }

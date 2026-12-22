import time
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.database.connection import init_db

# Import route handlers
from app.api.routes.auth import router as auth_router
from app.api.routes.datasets import router as datasets_router
from app.api.routes.preprocessing import router as preprocessing_router
from app.api.routes.training import router as training_router
from app.api.routes.comparison import router as comparison_router
from app.api.routes.saved_models import router as saved_models_router
from app.api.routes.predictions import router as predictions_router
from app.api.routes.support import router as support_router

logger = logging.getLogger("uvicorn.error")

@asynccontextmanager
async def lifespan(app: FastAPI):
    if settings.has_default_secret:
        logger.warning("SECURITY WARNING: SECRET_KEY is using the default fallback value. Set SECRET_KEY in environment.")
    # Startup: Initialize Database Tables and clean any interrupted training jobs
    init_db()
    try:
        from datetime import datetime, timezone
        from app.database.connection import get_session
        from app.database.models import TrainingJob

        db = get_session()
        try:
            stale_jobs = db.query(TrainingJob).filter(
                TrainingJob.status.in_(["Running", "Pending"])
            ).all()
            for j in stale_jobs:
                j.status = "Failed"
                j.completed_at = datetime.now(timezone.utc)
                j.error_message = "Server restarted while training was in progress."
            if stale_jobs:
                db.commit()
        finally:
            db.close()
    except Exception as exc:
        logger.warning(f"Startup stale job cleanup skipped: {exc}")
    yield
    # Shutdown logic if any

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Production-grade REST API backend for NeuroML Studio AI/ML Training Platform.",
    version="1.0.0",
    lifespan=lifespan
)

# 1. Process Time & Request Logging Middleware
@app.middleware("http")
async def add_process_time_and_log_middleware(request: Request, call_next):
    start_time = time.time()
    try:
        response = await call_next(request)
        process_time = time.time() - start_time
        response.headers["X-Process-Time"] = f"{process_time:.4f}s"
        return response
    except Exception as exc:
        process_time = time.time() - start_time
        logger.error(
            f"Unhandled exception in request {request.method} {request.url.path}: {type(exc).__name__}: {exc}",
            exc_info=True,
        )
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "detail": f"Server error in {request.method} {request.url.path}: {type(exc).__name__}: {exc}"
            },
            headers={
                "X-Process-Time": f"{process_time:.4f}s",
                "Access-Control-Allow-Origin": request.headers.get("origin", "*"),
                "Access-Control-Allow-Credentials": "true",
            }
        )

# 2. CORS Middleware (Allow localhost dev, LAN IPs, and Vercel deployments)
cors_allowed_origins = list(set(
    settings.cors_origins + [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://neuro-ml-studio.vercel.app",
    ]
))

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_allowed_origins,
    allow_origin_regex=r"^https://[a-zA-Z0-9-]+\.vercel\.app$|^https?://(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$",
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition", "X-Process-Time", "Set-Cookie"],
)

# Include Routers
app.include_router(auth_router, prefix=settings.API_V1_STR)
app.include_router(datasets_router, prefix=settings.API_V1_STR)
app.include_router(preprocessing_router, prefix=settings.API_V1_STR)
app.include_router(training_router, prefix=settings.API_V1_STR)
app.include_router(comparison_router, prefix=settings.API_V1_STR)
app.include_router(saved_models_router, prefix=settings.API_V1_STR)
app.include_router(predictions_router, prefix=settings.API_V1_STR)
app.include_router(support_router, prefix=settings.API_V1_STR)

@app.api_route("/health", methods=["GET", "HEAD"], tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "version": "1.0.0"
    }

@app.get("/", tags=["Root"])
def root():
    return {
        "message": "Welcome to NeuroML Studio API",
        "docs_url": "/docs",
        "health_check": "/health"
    }

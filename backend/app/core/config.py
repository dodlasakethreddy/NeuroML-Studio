
import os
from pathlib import Path
from typing import List
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent

# Load environment variables from backend/.env
load_dotenv(BASE_DIR / ".env")


class Settings:
    # Application
    PROJECT_NAME: str = os.getenv(
        "PROJECT_NAME",
        "NeuroML Studio Backend"
    )

    API_V1_STR: str = os.getenv("API_V1_STR", "/api")

    # JWT Authentication
    SECRET_KEY: str = os.getenv(
        "SECRET_KEY",
        "neuroml_production_jwt_secret_key_change_in_prod"
    )

    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")

    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(
        os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60")
    )

    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "")

    # Supabase Storage (Private Bucket)
    SUPABASE_URL: str = os.getenv("SUPABASE_URL", "").rstrip("/")
    SUPABASE_SECRET_KEY: str = os.getenv("SUPABASE_SECRET_KEY", "")
    SUPABASE_BUCKET_NAME: str = os.getenv("SUPABASE_BUCKET_NAME", "ai-hub-storage")

    MAX_UPLOAD_SIZE_MB: int = int(
        os.getenv("MAX_UPLOAD_SIZE_MB", "50")
    )

    # Frontend URL
    FRONTEND_URL: str = os.getenv(
        "FRONTEND_URL",
        "https://neuro-ml-studio.vercel.app"
    )

    # CORS Allowed Origins
    ALLOWED_ORIGINS: str = os.getenv(
        "ALLOWED_ORIGINS",
        (
            "https://neuro-ml-studio.vercel.app,"
            "http://localhost:5173,"
            "http://localhost:3000,"
            "http://127.0.0.1:5173,"
            "http://127.0.0.1:3000"
        )
    )

    @property
    def is_https_frontend(self) -> bool:
        return self.FRONTEND_URL.strip().lower().startswith("https://")

    @property
    def has_default_secret(self) -> bool:
        return self.SECRET_KEY == "neuroml_production_jwt_secret_key_change_in_prod"

    @property
    def cors_origins(self) -> List[str]:
        origins = [
            self.FRONTEND_URL.strip().rstrip("/"),
            *[
                origin.strip().rstrip("/")
                for origin in self.ALLOWED_ORIGINS.split(",")
                if origin.strip()
            ]
        ]

        # Remove duplicates and empty values
        return list(set(origin for origin in origins if origin))


settings = Settings()

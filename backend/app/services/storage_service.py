import logging
from typing import Dict
from urllib.parse import quote
import httpx
from fastapi import HTTPException, status
from app.core.config import settings

logger = logging.getLogger(__name__)


class StorageService:
    """Client wrapper for Supabase Storage REST API using a private bucket."""

    REQUEST_TIMEOUT_SECONDS = 60.0

    @staticmethod
    def _validate_config() -> tuple[str, str, str]:
        supabase_url = settings.SUPABASE_URL.strip().rstrip("/")
        secret_key = settings.SUPABASE_SECRET_KEY.strip()
        bucket = settings.SUPABASE_BUCKET_NAME.strip()

        if not supabase_url or not secret_key or not bucket:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=(
                    "Supabase Storage is not configured. Please set "
                    "SUPABASE_URL, SUPABASE_SECRET_KEY, and SUPABASE_BUCKET_NAME."
                ),
            )
        return supabase_url, secret_key, bucket

    @staticmethod
    def _build_headers(secret_key: str, extra: Dict[str, str] | None = None) -> Dict[str, str]:
        """
        Build Supabase auth headers.
        New `sb_secret_...` keys must only go in `apikey` (not `Authorization: Bearer`),
        while legacy JWT service_role keys use both `apikey` and `Authorization: Bearer`.
        """
        headers: Dict[str, str] = {"apikey": secret_key}
        if secret_key.count(".") == 2:
            headers["Authorization"] = f"Bearer {secret_key}"
        if extra:
            headers.update(extra)
        return headers

    @staticmethod
    def _encode_path(object_path: str) -> str:
        cleaned = object_path.lstrip("/")
        return quote(cleaned, safe="/")

    @classmethod
    def upload_bytes(
        cls,
        object_path: str,
        data: bytes,
        content_type: str = "application/octet-stream",
        upsert: bool = False,
    ) -> str:
        """Upload raw bytes to the configured private Supabase Storage bucket."""
        supabase_url, secret_key, bucket = cls._validate_config()
        encoded_path = cls._encode_path(object_path)
        url = f"{supabase_url}/storage/v1/object/{bucket}/{encoded_path}"
        headers = cls._build_headers(
            secret_key,
            {
                "Content-Type": content_type,
                "x-upsert": "true" if upsert else "false",
            },
        )

        try:
            with httpx.Client(timeout=cls.REQUEST_TIMEOUT_SECONDS) as client:
                response = client.post(url, headers=headers, content=data)
        except httpx.HTTPError as exc:
            logger.error(f"Supabase upload network error for '{object_path}': {exc}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Failed to upload file to Supabase Storage: {exc}",
            )

        if response.status_code not in (200, 201):
            logger.error(
                f"Supabase upload failed ({response.status_code}) for '{object_path}': {response.text}"
            )
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Supabase Storage upload error ({response.status_code}): {response.text}",
            )

        return object_path.lstrip("/")

    @classmethod
    def download_bytes(cls, object_path: str) -> bytes:
        """Download an object from the configured private Supabase Storage bucket."""
        if not object_path:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Storage path is missing.",
            )

        supabase_url, secret_key, bucket = cls._validate_config()
        encoded_path = cls._encode_path(object_path)
        url = f"{supabase_url}/storage/v1/object/{bucket}/{encoded_path}"
        headers = cls._build_headers(secret_key)

        try:
            with httpx.Client(timeout=cls.REQUEST_TIMEOUT_SECONDS) as client:
                response = client.get(url, headers=headers)
        except httpx.HTTPError as exc:
            logger.error(f"Supabase download network error for '{object_path}': {exc}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Failed to download file from Supabase Storage: {exc}",
            )

        if response.status_code == 404 or (
            response.status_code == 400 and "not found" in response.text.lower()
        ):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Stored file '{object_path}' was not found in Supabase Storage.",
            )

        if response.status_code != 200:
            logger.error(
                f"Supabase download failed ({response.status_code}) for '{object_path}': {response.text}"
            )
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Supabase Storage download error ({response.status_code}): {response.text}",
            )

        return response.content

    @classmethod
    def delete_object(cls, object_path: str, ignore_errors: bool = False) -> None:
        """
        Delete an object from Supabase Storage.
        Raises HTTPException on failure unless ignore_errors=True (e.g. rollback cleanup).
        """
        if not object_path:
            return

        supabase_url, secret_key, bucket = cls._validate_config()
        cleaned_path = object_path.lstrip("/")
        url = f"{supabase_url}/storage/v1/object/{bucket}"
        headers = cls._build_headers(secret_key, {"Content-Type": "application/json"})

        try:
            with httpx.Client(timeout=cls.REQUEST_TIMEOUT_SECONDS) as client:
                response = client.request("DELETE", url, headers=headers, json={"prefixes": [cleaned_path]})
        except httpx.HTTPError as exc:
            logger.error(f"Supabase delete network error for '{cleaned_path}': {exc}")
            if ignore_errors:
                return
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Failed to delete file from Supabase Storage: {exc}",
            )

        if response.status_code not in (200, 204, 404):
            logger.error(
                f"Supabase delete failed ({response.status_code}) for '{cleaned_path}': {response.text}"
            )
            if ignore_errors:
                return
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Supabase Storage delete error ({response.status_code}): {response.text}",
            )

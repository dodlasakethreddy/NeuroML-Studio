import logging
import threading
from typing import Dict
from urllib.parse import quote
import httpx
from fastapi import HTTPException, status
from app.core.config import settings

logger = logging.getLogger(__name__)


class StorageService:
    """Client wrapper for Supabase Storage REST API using a private bucket."""

    REQUEST_TIMEOUT_SECONDS = 60.0
    _client: httpx.Client | None = None
    _client_lock = threading.Lock()

    @classmethod
    def _get_client(cls) -> httpx.Client:
        """Reuse a persistent HTTP keep-alive connection pool across Supabase calls."""
        if cls._client is None or cls._client.is_closed:
            with cls._client_lock:
                if cls._client is None or cls._client.is_closed:
                    cls._client = httpx.Client(
                        timeout=cls.REQUEST_TIMEOUT_SECONDS,
                        limits=httpx.Limits(max_keepalive_connections=10, max_connections=20),
                    )
        return cls._client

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
            response = cls._get_client().post(url, headers=headers, content=data)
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
            response = cls._get_client().get(url, headers=headers)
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
    def delete_objects(cls, object_paths: list[str], ignore_errors: bool = False) -> None:
        """
        Delete multiple objects from Supabase Storage in batches.
        Raises HTTPException on failure unless ignore_errors=True (e.g. rollback cleanup).
        """
        cleaned_paths = [p.lstrip("/") for p in object_paths if p]
        if not cleaned_paths:
            return

        supabase_url, secret_key, bucket = cls._validate_config()
        url = f"{supabase_url}/storage/v1/object/{bucket}"
        headers = cls._build_headers(secret_key, {"Content-Type": "application/json"})

        batch_size = 100
        for start in range(0, len(cleaned_paths), batch_size):
            batch = cleaned_paths[start : start + batch_size]
            try:
                response = cls._get_client().request("DELETE", url, headers=headers, json={"prefixes": batch})
            except httpx.HTTPError as exc:
                logger.error(f"Supabase delete network error for {len(batch)} objects: {exc}")
                if ignore_errors:
                    continue
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail=f"Failed to delete files from Supabase Storage: {exc}",
                )

            if response.status_code not in (200, 204, 404):
                logger.error(
                    f"Supabase delete failed ({response.status_code}) for {len(batch)} objects: {response.text}"
                )
                if ignore_errors:
                    continue
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail=f"Supabase Storage delete error ({response.status_code}): {response.text}",
                )

    @classmethod
    def delete_object(cls, object_path: str, ignore_errors: bool = False) -> None:
        """
        Delete an object from Supabase Storage.
        Raises HTTPException on failure unless ignore_errors=True (e.g. rollback cleanup).
        """
        if not object_path:
            return
        cls.delete_objects([object_path], ignore_errors=ignore_errors)

import io
import json
import sys
from pathlib import Path
from typing import Dict

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.database.base import Base  # noqa: E402
from app.database import connection as db_conn  # noqa: E402
from app.main import app as fastapi_app  # noqa: E402
from app.services.dataset_service import DatasetService  # noqa: E402
from app.services.storage_service import StorageService  # noqa: E402
from app.services import training_service as ts_mod  # noqa: E402


@pytest.fixture()
def isolated_env(monkeypatch):
    """Provide an isolated SQLite DB + in-memory Supabase Storage mock per test."""
    test_engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    import app.database.models  # noqa: F401
    Base.metadata.create_all(bind=test_engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    def override_get_session():
        return TestingSessionLocal()

    monkeypatch.setattr(db_conn, "engine", test_engine)
    monkeypatch.setattr(db_conn, "SessionLocal", TestingSessionLocal)
    monkeypatch.setattr(db_conn, "get_engine", lambda: test_engine)
    monkeypatch.setattr(db_conn, "get_session", override_get_session)
    monkeypatch.setattr(ts_mod, "get_session", override_get_session)
    monkeypatch.setattr(db_conn, "init_db", lambda: None)
    fastapi_app.dependency_overrides[db_conn.get_db] = override_get_db

    # Mock Supabase Storage in memory
    memory_bucket: Dict[str, bytes] = {}

    @classmethod
    def fake_upload(cls, object_path: str, data: bytes, content_type: str = "application/octet-stream", upsert: bool = False) -> str:
        key = object_path.lstrip("/")
        memory_bucket[key] = data
        return key

    @classmethod
    def fake_download(cls, object_path: str) -> bytes:
        key = object_path.lstrip("/")
        if key not in memory_bucket:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail=f"Missing mock object: {key}")
        return memory_bucket[key]

    @classmethod
    def fake_delete_objects(cls, object_paths, ignore_errors: bool = False) -> None:
        for p in object_paths:
            if p:
                memory_bucket.pop(p.lstrip("/"), None)

    monkeypatch.setattr(StorageService, "upload_bytes", fake_upload)
    monkeypatch.setattr(StorageService, "download_bytes", fake_download)
    monkeypatch.setattr(StorageService, "delete_objects", fake_delete_objects)

    # Clear DataFrame & stats caches between tests
    ts_mod_cache_clear = getattr(DatasetService, "invalidate_cache", None)
    if callable(ts_mod_cache_clear):
        from app.services.dataset_service import _DF_CACHE, _STATS_CACHE
        _DF_CACHE.clear()
        _STATS_CACHE.clear()

    with TestClient(fastapi_app) as client:
        yield client, memory_bucket

    fastapi_app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=test_engine)


def _make_classification_csv(n_rows: int = 80) -> bytes:
    lines = ["Amount,Hour,Category,Is_Fraud"]
    cats = ["Grocery", "Electronics", "Travel", "Retail"]
    for i in range(n_rows):
        fraud = 1 if i % 4 == 0 else 0
        amt = 350 + (i * 11) % 500 if fraud else 15 + (i * 7) % 120
        hr = i % 5 if fraud else 9 + (i % 12)
        cat = cats[i % len(cats)]
        lines.append(f"{amt},{hr},{cat},{fraud}")
    return "\n".join(lines).encode("utf-8")


def _make_regression_csv(n_rows: int = 60) -> bytes:
    lines = ["sqft,bedrooms,neighborhood,price"]
    hoods = ["Downtown", "Suburbs", "Lakeside"]
    for i in range(n_rows):
        sqft = 900 + i * 25
        beds = 1 + (i % 4)
        hood = hoods[i % len(hoods)]
        price = sqft * 200 + beds * 15000 + (i % 3) * 5000
        lines.append(f"{sqft},{beds},{hood},{price}")
    return "\n".join(lines).encode("utf-8")


def test_health_get_and_head(isolated_env):
    client, _ = isolated_env
    res_get = client.get("/health")
    assert res_get.status_code == 200
    assert res_get.json()["status"] == "healthy"

    res_head = client.head("/health")
    assert res_head.status_code == 200


def test_auth_profile_persistence_and_tenant_isolation(isolated_env):
    client, _ = isolated_env

    # Register user A
    reg_a = client.post(
        "/api/auth/register",
        json={"username": "alice", "email": "alice@example.com", "password": "password123"},
    )
    assert reg_a.status_code == 201
    token_a = reg_a.json()["access_token"]
    headers_a = {"Authorization": f"Bearer {token_a}"}

    # Duplicate email fails
    dup = client.post(
        "/api/auth/register",
        json={"username": "alice2", "email": "alice@example.com", "password": "password123"},
    )
    assert dup.status_code == 400

    # Update user A profile in PostgreSQL
    patch_res = client.patch(
        "/api/auth/me",
        headers=headers_a,
        json={"display_name": "Alice ML", "role": "AI Researcher", "avatar_url": "https://example.com/a.png"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["display_name"] == "Alice ML"
    assert patch_res.json()["role"] == "AI Researcher"

    # Re-login preserves updated profile
    login_a = client.post("/api/auth/login", json={"email": "alice@example.com", "password": "password123"})
    assert login_a.status_code == 200
    assert login_a.json()["user"]["display_name"] == "Alice ML"

    # Upload dataset as user A
    up_res = client.post(
        "/api/datasets/upload",
        headers=headers_a,
        files={"file": ("fraud.csv", _make_classification_csv(40), "text/csv")},
    )
    assert up_res.status_code == 201
    ds_id = up_res.json()["id"]

    # Register user B and confirm cross-tenant access is blocked
    reg_b = client.post(
        "/api/auth/register",
        json={"username": "bob_user", "email": "bob@example.com", "password": "password123"},
    )
    assert reg_b.status_code == 201
    headers_b = {"Authorization": f"Bearer {reg_b.json()['access_token']}"}

    assert client.get(f"/api/datasets/{ds_id}", headers=headers_b).status_code == 403
    assert client.get("/api/datasets/", headers=headers_b).json() == []


def test_eda_preprocessing_automl_and_inference_flow(isolated_env):
    client, memory_bucket = isolated_env
    reg = client.post(
        "/api/auth/register",
        json={"username": "ml_engineer", "email": "ml@example.com", "password": "password123"},
    )
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    # 1. Reject non-CSV
    bad = client.post(
        "/api/datasets/upload",
        headers=headers,
        files={"file": ("notes.txt", b"hello", "text/plain")},
    )
    assert bad.status_code == 400

    # 2. Upload classification CSV
    up = client.post(
        "/api/datasets/upload",
        headers=headers,
        files={"file": ("fraud.csv", _make_classification_csv(80), "text/csv")},
    )
    assert up.status_code == 201
    ds_id = up.json()["id"]

    # 3. EDA endpoints
    rows_res = client.get(f"/api/datasets/{ds_id}/rows?page=1&page_size=25&max_rows=50&sort_by=Amount&sort_order=desc", headers=headers)
    assert rows_res.status_code == 200
    assert rows_res.json()["total_rows"] == 80
    assert rows_res.json()["total_loaded"] == 50
    assert len(rows_res.json()["rows"]) == 25

    stats_res = client.get(f"/api/datasets/{ds_id}/statistics", headers=headers)
    assert stats_res.status_code == 200
    assert "Amount" in stats_res.json()["numerical_statistics"]

    corr_res = client.get(f"/api/datasets/{ds_id}/correlation", headers=headers)
    assert corr_res.status_code == 200
    assert len(corr_res.json()["columns"]) >= 2

    dist_res = client.get(f"/api/datasets/{ds_id}/distribution?column=Amount", headers=headers)
    assert dist_res.status_code == 200
    assert len(dist_res.json()["distribution"]) > 0

    scatter_res = client.get(f"/api/datasets/{ds_id}/scatter?x_col=Amount&y_col=Hour&sample_size=50", headers=headers)
    assert scatter_res.status_code == 200
    assert scatter_res.json()["total_valid_points"] == 80
    assert scatter_res.json()["sampled_points"] == 50
    assert len(scatter_res.json()["points"]) == 50

    # 4. Non-mutating preprocessing dry-fit
    prep_res = client.post(
        f"/api/preprocessing/{ds_id}",
        headers=headers,
        json={
            "target_column": "Is_Fraud",
            "selected_features": ["Amount", "Hour", "Category"],
            "missing_values": "median",
            "remove_duplicates": True,
            "encoding": "one_hot",
            "scaling": "standard",
            "test_size": 0.2,
        },
    )
    assert prep_res.status_code == 200
    assert len(prep_res.json()["preview_rows"]) <= 10

    # 5. Async 1-Click AutoML (save_top_k=1 across 3 algorithms + balance_classes=True)
    train_res = client.post(
        "/api/training/start",
        headers=headers,
        json={
            "dataset_id": ds_id,
            "problem_type": "Classification",
            "target_column": "Is_Fraud",
            "selected_features": ["Amount", "Hour", "Category"],
            "algorithms": ["logistic_regression", "random_forest", "decision_tree"],
            "test_size": 0.2,
            "missing_values": "median",
            "encoding": "one_hot",
            "scaling": "standard",
            "balance_classes": True,
            "enable_cv": True,
            "cv_folds": 3,
            "auto_tune": True,
            "save_top_k": 1,
        },
    )
    assert train_res.status_code == 201
    job_id = train_res.json()["job_id"]

    job_detail = client.get(f"/api/training/{job_id}", headers=headers)
    assert job_detail.status_code == 200
    detail = job_detail.json()
    assert detail["status"] == "Completed"
    assert len(detail["models"]) == 1  # Only #1 persisted
    assert len(detail["leaderboard"]) == 3  # All 3 evaluated & archived

    champion = detail["models"][0]
    model_id = champion["id"]
    assert "roc_curve" in champion["metrics"]
    assert len(champion["metrics"]["roc_curve"]) >= 2
    assert "threshold_curve" in champion["metrics"]
    assert len(champion["metrics"]["threshold_curve"]) == 19
    assert champion["metrics"]["cv"]["folds"] == 3
    assert champion["metrics"]["tuning"]["method"] == "RandomizedSearchCV"
    assert len(champion["metrics"].get("feature_importance", [])) > 0

    # 6. Model list & .joblib download
    models_res = client.get("/api/models/", headers=headers)
    assert models_res.status_code == 200
    assert models_res.json()[0]["training_job_id"] == job_id
    assert models_res.json()[0]["is_best"] is True

    dl_res = client.get(f"/api/models/{model_id}/download", headers=headers)
    assert dl_res.status_code == 200
    assert len(dl_res.content) > 100

    # 7. Single-row inference (blank Hour auto-imputed via pipeline)
    pred_res = client.post(
        f"/api/predictions/{model_id}",
        headers=headers,
        json={"inputs": {"Amount": 420.0, "Hour": "", "Category": "Electronics"}},
    )
    assert pred_res.status_code == 200
    assert str(pred_res.json()["predicted_result"]) in ("0", "1")
    assert str(pred_res.json()["latency_ms"]).endswith("ms")

    # 8. Batch CSV inference + re-download + delete
    batch_csv = b"Amount,Hour,Category\n450,1,Electronics\n22,14,Grocery\n"
    batch_res = client.post(
        f"/api/predictions/{model_id}/batch",
        headers=headers,
        files={"file": ("batch_in.csv", batch_csv, "text/csv")},
    )
    assert batch_res.status_code == 200
    batch_data = batch_res.json()
    assert batch_data["total_rows"] == 2
    pred_id = batch_data["id"]

    dl_batch = client.get(f"/api/predictions/batch/{pred_id}/download", headers=headers)
    assert dl_batch.status_code == 200
    assert "predicted_Is_Fraud" in dl_batch.text

    del_pred = client.delete(f"/api/predictions/{pred_id}", headers=headers)
    assert del_pred.status_code == 200

    # 9. Clear workspace purges storage & DB while keeping user
    clr = client.delete("/api/auth/workspace", headers=headers)
    assert clr.status_code == 200
    assert client.get("/api/datasets/", headers=headers).json() == []
    assert client.get("/api/models/", headers=headers).json() == []
    assert len(memory_bucket) == 0


def test_regression_training_and_account_delete(isolated_env):
    client, memory_bucket = isolated_env
    reg = client.post(
        "/api/auth/register",
        json={"username": "reg_user", "email": "reg@example.com", "password": "password123"},
    )
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    up = client.post(
        "/api/datasets/upload",
        headers=headers,
        files={"file": ("housing.csv", _make_regression_csv(60), "text/csv")},
    )
    ds_id = up.json()["id"]

    train_res = client.post(
        "/api/training/start",
        headers=headers,
        json={
            "dataset_id": ds_id,
            "problem_type": "Regression",
            "target_column": "price",
            "selected_features": ["sqft", "bedrooms", "neighborhood"],
            "algorithms": ["linear_regression", "ridge"],
            "test_size": 0.2,
        },
    )
    assert train_res.status_code == 201
    job_id = train_res.json()["job_id"]
    detail = client.get(f"/api/training/{job_id}", headers=headers).json()
    assert detail["status"] == "Completed"
    assert len(detail["models"]) == 2
    assert detail["models"][0]["metrics"]["r2Score"] > 0.9
    assert len(detail["models"][0]["metrics"]["residuals"]) > 0

    # Delete account cascades everything
    del_acc = client.delete("/api/auth/me", headers=headers)
    assert del_acc.status_code == 200
    assert len(memory_bucket) == 0
    assert client.get("/api/auth/me", headers=headers).status_code == 401


def test_dataset_delete_preserves_saved_models_and_predictions(isolated_env):
    client, memory_bucket = isolated_env
    reg = client.post(
        "/api/auth/register",
        json={"username": "keep_user", "email": "keep@example.com", "password": "password123"},
    )
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    up = client.post(
        "/api/datasets/upload",
        headers=headers,
        files={"file": ("housing_keep.csv", _make_regression_csv(50), "text/csv")},
    )
    assert up.status_code == 201
    ds_id = up.json()["id"]

    train_res = client.post(
        "/api/training/start",
        headers=headers,
        json={
            "dataset_id": ds_id,
            "problem_type": "Regression",
            "target_column": "price",
            "selected_features": ["sqft", "bedrooms", "neighborhood"],
            "algorithms": ["linear_regression"],
            "test_size": 0.2,
        },
    )
    assert train_res.status_code == 201
    models_before = client.get("/api/models/", headers=headers).json()
    assert len(models_before) == 1
    model_id = models_before[0]["id"]

    # Delete the dataset
    del_ds = client.delete(f"/api/datasets/{ds_id}", headers=headers)
    assert del_ds.status_code == 200
    assert client.get("/api/datasets/", headers=headers).json() == []

    # Saved model and its storage artifact must still exist
    models_after = client.get("/api/models/", headers=headers).json()
    assert len(models_after) == 1
    assert models_after[0]["id"] == model_id
    assert models_after[0]["dataset_id"] is None
    assert "housing_keep" in models_after[0]["dataset_name"]
    assert any(k.startswith("trained_models/") for k in memory_bucket)
    assert not any(k.startswith("datasets/") for k in memory_bucket)

    # Preserved model can still be downloaded and used for predictions
    dl_model = client.get(f"/api/models/{model_id}/download", headers=headers)
    assert dl_model.status_code == 200

    pred_res = client.post(
        f"/api/predictions/{model_id}",
        headers=headers,
        json={"inputs": {"sqft": 1800, "bedrooms": 3, "neighborhood": "Urban"}},
    )
    assert pred_res.status_code == 200
    assert "predicted_result" in pred_res.json()
    assert len(pred_res.json().get("explanation", [])) > 0


def test_support_contact_submission(isolated_env):
    client, _ = isolated_env
    res = client.post(
        "/api/support/contact",
        json={
            "name": "Ada Lovelace",
            "email": "ada@example.com",
            "category": "Feedback",
            "subject": "AutoML leaderboard export",
            "message": "The CSV leaderboard export works smoothly across datasets.",
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["ticket_id"].startswith("SUP-")
    assert data["status"] == "received"

    reg = client.post(
        "/api/auth/register",
        json={"username": "ada_user", "email": "ada@example.com", "password": "password123"},
    )
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}
    tickets_res = client.get("/api/support/tickets", headers=headers)
    assert tickets_res.status_code == 200
    tickets = tickets_res.json()
    assert len(tickets) == 1
    assert tickets[0]["ticket_id"] == data["ticket_id"]


def test_training_progress_fields_and_cancel_endpoint(isolated_env):
    client, _ = isolated_env
    reg = client.post(
        "/api/auth/register",
        json={"username": "prog_user", "email": "prog@example.com", "password": "password123"},
    )
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    up = client.post(
        "/api/datasets/upload",
        headers=headers,
        files={"file": ("prog_housing.csv", _make_regression_csv(45), "text/csv")},
    )
    ds_id = up.json()["id"]

    train_res = client.post(
        "/api/training/start",
        headers=headers,
        json={
            "dataset_id": ds_id,
            "problem_type": "Regression",
            "target_column": "price",
            "selected_features": ["sqft", "bedrooms", "neighborhood"],
            "algorithms": ["linear_regression", "ridge"],
            "test_size": 0.2,
        },
    )
    assert train_res.status_code == 201
    job_id = train_res.json()["job_id"]

    detail = client.get(f"/api/training/{job_id}", headers=headers).json()
    assert detail["status"] == "Completed"
    assert detail["progress_pct"] == 100
    assert detail["current_stage"] == "Completed"
    assert detail["completed_algorithms"] == ["linear_regression", "ridge"]

    cancel_res = client.post(f"/api/training/{job_id}/cancel", headers=headers)
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "Completed"

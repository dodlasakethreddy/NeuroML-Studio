# NeuroML Studio — Cloud AutoML, Explainable ML & Inference Platform

**NeuroML Studio** is a multi-tenant, full-stack machine learning SaaS workbench built with **React 18, Vite, Tailwind CSS, Recharts, FastAPI, Scikit-Learn, XGBoost, Neon Serverless PostgreSQL, and Supabase Private Storage**. It unifies tabular CSV ingestion, exploratory data analysis (EDA), leakage-free preprocessing, 17-algorithm AutoML benchmarking, Explainable AI (XAI), and real-time single-row or 50,000-row batch predictions inside a dual-theme (**Dark Studio** & **White Theme**) web workspace.

![System Architecture](docs/assets/diag_01_system_architecture.png)

---

## Core Capabilities

### 1. Multi-Tenant Auth, Resilience & Cloud Persistence
- **PyJWT (`HS256`) + bcrypt (12 salt rounds)**: Stateless JWT Bearer authentication with HTTP-only `access_token` cookie support (`SameSite`/`Secure` auto-tuned for HTTPS).
- **Strict Tenant Isolation**: Every PostgreSQL query scopes strictly by `user_id == current_user.id`, and Supabase Private Storage objects isolate under `datasets/user_{id}/`, `trained_models/user_{id}/`, `training_jobs/user_{id}/`, and `batch_predictions/user_{id}/`.
- **Workspace Lifecycle**: Persisted user profiles (`PATCH /api/auth/me`), one-click cloud workspace clearing (`DELETE /api/auth/workspace`), and permanent account + blob deletion (`DELETE /api/auth/me`).
- **In-App Error Boundary**: App-level and route-level React `ErrorBoundary` wrapping keeps the workspace recoverable with **Try Again**, **Reload Page**, and **Dashboard** actions.

### 2. Dashboard, CSV Ingestion & Data Explorer
- **Executive Dashboard (`/`)**: 5-step interactive ML workflow progress stepper (`Upload CSV → Explore EDA → Preprocess → AutoML Train → Predict`), live FastAPI health & latency status strip (`Ping` / `Sync`), dataset-scoped benchmarking filter & champion spotlight, clickable bar tooltips, tabbed `Recent Datasets` / `Recent Predictions`, and empty-state 1-click starter datasets.
- **CSV Upload & Starter Data**: Drag-and-drop CSV upload up to `50 MB` (`POST /api/datasets/upload`) plus **1-Click Starter Datasets** (`starter_credit_fraud_300.csv`, `starter_employee_attrition_250.csv`, `starter_smart_housing_250.csv`) for instant testing.
- **Data Explorer (`/data-explorer`)**:
  - **Overview**: Schema breakdown (Numeric vs. Categorical, missing counts, unique counts, memory footprint).
  - **Table View**: Server-paginated (`25` rows/page default, up to `50,000` rows), searchable, sortable table with custom row-load caps, `Show All`, client-side query caching, and backend LRU DataFrame caching.
  - **Descriptive Statistics**: Full `count`, `mean`, `std`, `min`, quartiles, `max`, and dominant categories.
  - **Visualizations**: Adaptive 10-bin histograms / top-15 category bar charts (`/distribution`), full-dataset sampled 2D scatter plots up to `500` points (`/scatter`), and top-15 Pearson correlation heatmaps (`/correlation`).

### 3. Leakage-Free Preprocessing, AutoML, CV & Tuning
- **Preprocessing Builder (`/preprocessing`)**: Non-mutating `ColumnTransformer` dry-fit returning a 10-row preview while persisting the recipe (`missing_values`, `remove_duplicates`, `encoding`, `scaling`, `test_size`) per dataset for train-time execution strictly on `X_train`.
- **8 Classification Algorithms**: Logistic Regression, KNN, Decision Tree, Random Forest, SVC (`3,500`-row scaling cap), Gaussian Naive Bayes, Gradient Boosting (early stopping), and XGBoost (`tree_method="hist"`).
- **9 Regression Algorithms**: Linear Regression, Polynomial Regression (`Pipeline`), Ridge, Lasso, Decision Tree, Random Forest, SVR (`3,500`-row cap), Gradient Boosting, and XGBoost.
- **1-Click AutoML, K-Fold CV & Auto-Tuning**: Evaluates all algorithms asynchronously via FastAPI `BackgroundTasks`, supports **K-Fold Cross-Validation** (`3 / 5 / 10` folds reporting `mean ± std`), optional **`RandomizedSearchCV`** hyperparameter auto-tuning, imbalanced class handling (`class_weight="balanced"` / binary `scale_pos_weight`), archives the full benchmark leaderboard JSON to Supabase, persists the `#1` champion `.joblib` (`save_top_k=1`), and computes tree/linear/Permutation Importance (`n_repeats=5`, up to 300 test rows).

### 4. Model Comparison, Threshold Tuning, Registry & Inference
- **Model Comparison (`/model-comparison`)**: Champion spotlight, validation charts, **ROC Curve diagnostics**, **Interactive Decision Threshold Slider** (`0.05`–`0.95` exact holdout Precision/Recall/F1 + live Confusion Matrix updates for binary classifiers), regression residuals, XAI driver bars, and full AutoML Run Benchmark leaderboard viewer.
- **Saved Models (`/saved-models`)**: Default **Grid View** & Table View switcher, champion `#Best` badges, spec inspection modal, `.joblib` binary stream downloads, and cloud deletion.
- **Inference Studio (`/predictions`)**: Dynamic single-row form (blank-field `NaN` auto-imputation, sample auto-fill, class probability bars, latency `ms`, copyable `cURL`/Python API snippets) + Bulk Batch CSV scoring (up to `25 MB` / `50,000` rows) persisted to Supabase and PostgreSQL history.

### 5. Automated Testing & CI Workflows
- **Backend Test Suite**: `backend/tests/test_api_and_ml.py` covers auth/profile persistence, cross-tenant isolation, EDA (`/rows`, `/statistics`, `/correlation`, `/distribution`, `/scatter`), preprocessing, AutoML (`save_top_k=1`, K-Fold CV, `RandomizedSearchCV`, ROC & threshold curves), single + batch inference, workspace clearing, and account deletion.
- **GitHub Actions**: `.github/workflows/ci.yml` runs backend pytest and frontend production build verification; `.github/workflows/keep-alive.yml` provides a manual Render warm-up dispatch.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18.3, Vite 5.4, React Router DOM 6.26, Tailwind CSS 3.4, Recharts 2.13, Axios, Lucide React |
| **Backend API** | FastAPI, Uvicorn, Pydantic v2, PyJWT, Passlib / bcrypt, httpx (pooled keep-alive) |
| **ML Engine** | Scikit-Learn, XGBoost, Pandas, NumPy, Joblib |
| **Database & Storage** | Neon Serverless PostgreSQL (SQLAlchemy 2.0 + Alembic), Supabase Private Storage (`ai-hub-storage`) |
| **Hosting** | Vercel (SPA) + Render (FastAPI) |

---

## Project Structure

```text
NeuroML-Studio/
├── backend/
│   ├── alembic/                  # Alembic migrations (4262c79ead71_initial_schema.py)
│   ├── app/
│   │   ├── api/routes/           # auth, datasets, preprocessing, training, comparison, saved_models, predictions
│   │   ├── core/                 # config.py, security.py, dependencies.py
│   │   ├── database/             # base.py, connection.py, models.py
│   │   ├── ml/                   # classification.py, regression.py, preprocessing.py, evaluation.py, model_factory.py
│   │   ├── schemas/              # Pydantic request/response contracts
│   │   ├── services/             # dataset, preprocessing, training, evaluation, model, prediction, storage
│   │   └── main.py               # FastAPI app, lifespan, middleware, /health
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/           # charts/, common/, datasets/, layout/, models/
│   │   ├── context/              # AuthContext, DatasetContext, ThemeContext
│   │   ├── pages/                # 13 lazy-loaded routes
│   │   ├── routes/               # AppRoutes.jsx
│   │   ├── services/             # api.js, authService, datasetService, modelService, predictionService
│   │   └── styles/               # global.css (Dark Studio & html.light White Theme tokens)
│   ├── vercel.json
│   └── package.json
└── docs/                         # Word/PDF technical documentation, architecture diagrams & career kit
```

---

## Local Development Setup

### 1. Backend (FastAPI)
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env   # Fill DATABASE_URL, SUPABASE_URL, SUPABASE_SECRET_KEY, SECRET_KEY
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (React + Vite)
```powershell
cd frontend
npm install
# Optional: create .env with VITE_API_BASE_URL=http://localhost:8000
npm run dev
```

Open `http://localhost:5173`. Complete documentation and architecture diagrams live in [docs/NeuroML_Studio_Documentation.pdf](docs/NeuroML_Studio_Documentation.pdf) and [docs/NeuroML_Studio_One_Page_Summary.pdf](docs/NeuroML_Studio_One_Page_Summary.pdf).

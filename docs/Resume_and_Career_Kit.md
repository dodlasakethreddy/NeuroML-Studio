# NeuroML Studio — Resume, Portfolio, LinkedIn & Technical Interview Kit

> **Accuracy Policy**: Every bullet, stack component, endpoint behavior, and ML safeguard below is verified directly against the NeuroML Studio repository. Placeholder metrics (like dataset sizes or accuracy scores) cite only observed app runs (`credit_card_fraud_detection_15000.csv`: 15,000 rows × 12 columns, 98.37% Random Forest accuracy) and never invent artificial production claims.

---

## 1. ATS-Optimized Resume Project Entry (Universal)

**NeuroML Studio — Cloud AutoML & Explainable ML SaaS** | *React 18, FastAPI, Scikit-Learn, XGBoost, Neon PostgreSQL, Supabase*
- Architected and deployed a decoupled three-tier AutoML web platform enabling tabular CSV ingestion, exploratory analytics, leakage-free preprocessing, multi-model training, and real-time/batch inference.
- Engineered an asynchronous FastAPI training pipeline (`BackgroundTasks`) supporting **17 supervised algorithms** (8 classification, 9 regression) with train-only `ColumnTransformer` fitting, class-imbalance weighting (`class_weight` / `scale_pos_weight`), kernel SVC/SVR 3,500-row scaling safeguards, and Top-K `.joblib` artifact persistence.
- Built real-time single-row prediction endpoints (with blank-field `NaN` auto-imputation, class probability distributions, and latency tracking) and **50,000-row batch CSV scoring** backed by Supabase Private Storage and PostgreSQL audit history.
- Designed interactive EDA and Explainable AI modules including server-paginated tables, Pearson correlation heatmaps, 2×2 confusion matrices, and tree/linear/Permutation Feature Importance.
- Implemented multi-tenant JWT (`HS256`) + `bcrypt` authentication (Bearer + HTTP-only cookie fallback), strict `user_id` row/object isolation, cold-start wake/retry handling, and dual Dark/White themes.

---

## 2. AI / ML Engineer Resume Version

**NeuroML Studio — End-to-End Tabular AutoML & XAI Workbench** | *Python, FastAPI, Scikit-Learn, XGBoost, Pandas, NumPy, PostgreSQL*
- Built an end-to-end tabular ML pipeline eliminating training-serving skew by serializing fitted `ColumnTransformer` preprocessors, `LabelEncoder` mappings, schemas, and estimators together inside `.joblib` bundles.
- Implemented 8 classification and 9 regression estimators with configurable imputation (`mean`/`median`/`mode`/`constant`), `OneHotEncoder` (`max_categories=30`) / `OrdinalEncoder`, and `StandardScaler`/`MinMaxScaler`/`RobustScaler`.
- Engineered storage-lean **1-Click AutoML** (`save_top_k=1`) that evaluates all candidate algorithms, archives full validation leaderboards to Supabase JSON, and persists only the highest-scoring champion pipeline.
- Added Explainable AI (`compute_feature_importance`) mapping transformed one-hot feature weights back to raw columns, falling back to 300-row `permutation_importance` for kernel SVM and KNN models.
- Safeguarded compute stability on 15,000+ row datasets via 3,500-row kernel SVM subsampling, XGBoost histogram splitters (`tree_method="hist"`), gradient boosting early stopping, and capped worker parallelism.

---

## 3. Full-Stack Software Engineer Resume Version

**NeuroML Studio — Multi-Tenant Cloud ML SaaS** | *React 18, Vite, Tailwind CSS, Recharts, FastAPI, SQLAlchemy 2, Neon PostgreSQL, Supabase*
- Developed a lazy-loaded 12-route React SPA with `AuthContext`, per-user `localStorage` workspace caching (`DatasetContext`), `Ctrl+K` Command Palette, responsive mobile drawer, and Dark Studio / White Theme tokens.
- Designed a 5-table Neon Serverless PostgreSQL schema (`users`, `datasets`, `training_jobs`, `trained_models`, `predictions`) with SQLAlchemy 2.0 ORM, Alembic migrations, SSL connection pooling, and cascading cloud cleanup.
- Integrated Supabase Private Storage REST APIs (`httpx`) with user-partitioned object keys (`datasets/`, `trained_models/`, `training_jobs/`, `batch_predictions/`) and binary streaming downloads.
- Hardened distributed reliability using Axios 401 interceptors, `/health` cold-start wake pings with retry recovery, FastAPI `X-Process-Time` timing middleware, and startup orphan-job reconciliation.

---

## 4. LinkedIn Project Description (Featured / Projects Section)

NeuroML Studio is a cloud-native AutoML workbench I engineered end-to-end using React 18, FastAPI, Scikit-Learn, XGBoost, Neon PostgreSQL, and Supabase Private Storage. It unifies tabular CSV ingestion, interactive EDA (server-paginated rows, descriptive stats, Pearson heatmaps, distributions), leakage-free `ColumnTransformer` preprocessing, 1-Click AutoML benchmarking across 17 supervised algorithms with class-imbalance handling and Explainable AI, and real-time single-row or 50,000-row batch CSV inference with full PostgreSQL audit logging.

---

## 5. LinkedIn Launch Post

Excited to share **NeuroML Studio** — an end-to-end Cloud AutoML & Explainable ML Platform I built from the ground up!

Tabular ML workflows often break across disconnected notebooks, ad-hoc preprocessing scripts, and unversioned model files. I built **NeuroML Studio** to bring the entire workflow into one multi-tenant web SaaS:

- **Frontend (Vercel):** React 18 + Vite + Tailwind CSS (Dark Studio & White Theme), Recharts EDA & XAI visualizations, `Ctrl+K` Command Palette, and mobile-first navigation
- **Backend (Render):** FastAPI + Pydantic + asynchronous `BackgroundTasks` execution
- **ML Engine:** 8 Classification & 9 Regression algorithms (Scikit-Learn + XGBoost), leakage-free `ColumnTransformer` pipelines, class-imbalance balancing, Permutation Importance XAI, and storage-lean 1-Click AutoML (`save_top_k=1`)
- **Cloud Persistence:** Neon Serverless PostgreSQL (SQLAlchemy + Alembic) + Supabase Private Storage for isolated CSVs, `.joblib` bundles, leaderboards, and batch scoring outputs

Three engineering lessons I loved solving:
1. Eliminating training-serving skew by packaging preprocessing + estimator + encoder inside every `.joblib` bundle.
2. Keeping multi-model AutoML responsive on 15,000+ row datasets via 3,500-row kernel SVM caps and `tree_method="hist"`.
3. Handling cloud cold starts and interrupted training jobs gracefully across frontend and backend lifecycles.

Would love feedback from fellow ML and full-stack engineers!

#MachineLearning #FullStack #FastAPI #ReactJS #AutoML #PostgreSQL #XGBoost #SoftwareEngineering

---

## 6. Portfolio Project Description (Case Study Intro)

**NeuroML Studio** is a production-style, multi-tenant AutoML SaaS application taking tabular datasets from raw CSV upload to real-time and batch inference. Architected across Vercel (React 18), Render (FastAPI), Neon PostgreSQL, and Supabase Private Storage, it pairs exploratory data profiling and non-mutating preprocessing dry-fits with 17 supervised algorithms, Explainable AI attribution, and strict user-scoped cloud persistence.

---

## 7. GitHub README Highlights (Upgrade Blueprint)

> Note: The current repository `README.md` only documents early frontend setup and sample datasets. Replace or expand it with the verified architecture summary below and embed the generated diagrams from `docs/assets/`:
> - `docs/assets/diag_01_system_architecture.png`
> - `docs/assets/diag_03_database_storage.png`
> - `docs/assets/diag_04_ml_training_pipeline.png`
> - `docs/assets/screen_datasets_dark.png`
> - `docs/assets/screen_training_automl_results.png`
> - `docs/assets/screen_saved_models_grid_dark.jpg`

---

## 8. Technical Interview Pitches & Expected Follow-Up Q&A

### 60-Second Elevator Pitch
> "NeuroML Studio is a full-stack cloud AutoML platform I built so users can take a tabular CSV from exploration all the way to single-row and batch inference in one web app. The frontend is a lazy-loaded React 18 and Tailwind SPA with Recharts EDA and dual Dark/White themes. The backend is FastAPI backed by Neon PostgreSQL via SQLAlchemy and Supabase Private Storage for CSVs and `.joblib` pipelines. Users can explore paginated rows and correlations, configure preprocessing, benchmark 8 classification or 9 regression algorithms asynchronously with 1-Click AutoML, inspect Explainable AI feature drivers, and run real-time or 50,000-row batch predictions with latency tracking."

### 3-Minute Deep-Dive Pitch
> 1. **Architecture:** Decoupled three-tier SaaS — React SPA on Vercel, stateless FastAPI API on Render, and Neon PostgreSQL + Supabase Private Storage (`ai-hub-storage`). Protected via PyJWT HS256 + 12-round bcrypt with dual Bearer/cookie transport and `user_{id}/` storage partitioning.
> 2. **Leakage-Free ML Pipeline:** Preprocessing dry-fits a `ColumnTransformer` (imputation, `OneHotEncoder(max_categories=30)` / `OrdinalEncoder`, scalers) on a 10-row preview without mutating the source CSV. At training time, FastAPI spawns a `BackgroundTasks` job, splits train/test with stratification, and fits the transformer strictly on `X_train`.
> 3. **AutoML Performance & Serving:** 1-Click AutoML benchmarks all algorithms, subsamples kernel SVC/SVR at 3,500 rows, archives the full leaderboard JSON to Supabase, and persists only the `#1` `.joblib` bundle (`save_top_k=1`). At inference time, `PredictionService` streams that `.joblib` bundle so single-row JSON (including blank-field `NaN` auto-imputation) and batch CSVs up to 50k rows share the exact training transforms.

### Likely Technical Interview Questions & Grounded Answers
1. **How do you prevent data leakage and training-serving skew?**
   - `build_preprocessor` is dry-fit only for preview during `/api/preprocessing/{id}`; during `execute_training_job`, it is fit strictly on `X_train` after `train_test_split`, then serialized together with the estimator and `LabelEncoder` into `.joblib` for serving.
2. **Why did you store `.joblib` models in Supabase Storage instead of PostgreSQL bytea or Render local disk?**
   - Render containers have ephemeral filesystems, and keeping large binary weights out of PostgreSQL preserves fast relational queries and small connection payloads while retaining strict `user_{id}/` isolation.
3. **What happens if a user triggers 1-Click AutoML on an imbalanced dataset?**
   - Enabling `balance_classes` injects `class_weight="balanced"` for linear/tree/SVM classifiers and computes `neg_count / pos_count` as `scale_pos_weight` for binary XGBoost.
4. **How do you handle cold starts or mid-job server restarts?**
   - `AuthContext` pings `/health` on login, `DatasetContext` performs one retry on startup fetch errors, and FastAPI's startup lifespan hook marks any leftover `Pending`/`Running` `TrainingJob` rows as `Failed`.
5. **What would you harden or build next?**
   - Enforce a non-default `SECRET_KEY` and `secure=True` HTTP cookies in production, persist Settings user profiles to PostgreSQL, integrate `checkBackendHealth()` into the Settings status pill, and add automated data-drift / CI-CD retraining pipelines.

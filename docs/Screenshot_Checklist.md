# NeuroML Studio — Screenshot Inventory & Capture Checklist

This checklist tracks authentic screenshots already present in `docs/assets/` versus screens that currently use clearly labeled placeholders (because full-page captures were unavailable or preceded UI updates).

## Summary Status

| Screen / Module | Route | Status in Docs | Asset File (`docs/assets/`) | Action Needed (If Any) |
| :--- | :--- | :--- | :--- | :--- |
| **Dashboard (Overview)** | `/` | **Placeholder** | `placeholder_dashboard.png` | Capture full desktop (1440×900) in Dark Studio with populated KPI cards, chart & spotlight |
| **Datasets (Dark Studio)** | `/datasets` | **Actual Full Capture** | `screen_datasets_dark.png` | Ready (optional recapture with fraud dataset if desired) |
| **Datasets (White Theme)** | `/datasets` | **Actual Full Capture** | `screen_datasets_light.png` | Ready |
| **Data Explorer** | `/data-explorer` | **Actual Partial Capture** | `screen_data_explorer_schema.jpg` | Optional: capture full-page Table View, Descriptive Stats & Correlation Heatmap tabs |
| **Preprocessing** | `/preprocessing` | **Placeholder** | `placeholder_preprocessing.png` | Capture full `/preprocessing` page in Dark Studio after running `Apply Preprocessing` cleanly |
| **Model Training (Header)** | `/model-training` | **Actual Capture** | `screen_training_header.png` | Ready |
| **Model Training (AutoML Results)** | `/model-training` | **Actual Capture** | `screen_training_automl_results.png` | Ready |
| **Model Comparison** | `/model-comparison` | **Placeholder** | `placeholder_model_comparison.png` | Capture `/model-comparison` in Dark Studio showing Champion banner, chart, Confusion Matrix & XAI |
| **Saved Models (Grid Dark)** | `/saved-models` | **Actual Full Capture** | `screen_saved_models_grid_dark.jpg` | Optional: also capture Table View (now default view on `/saved-models`) |
| **Saved Model Card (White Theme)** | `/saved-models` | **Actual Card Capture** | `screen_saved_model_card_light.png` | Ready |
| **Predictions (Single & History)** | `/predictions` | **Actual Composite Capture** | `screen_predictions_composite.png` | Optional: capture a Batch CSV scoring result preview + mobile view |
| **Toast Feedback (White Theme)** | `/upload-dataset` | **Actual Capture** | `screen_toast_upload_light.png` | Ready |
| **Training History (MLOps)** | `/training-history` | **Placeholder** | `placeholder_mlops_training_history.png` | Capture `/training-history` in Dark Studio with 3+ completed runs and Run Inspector modal |
| **Settings (Post-Fix)** | `/settings` | **Placeholder (Pre-fix existed)** | `placeholder_settings_post_fix.png` | Recapture `/settings` in Dark Studio & White Theme after commit `35f7d57` contrast fix |
| **Login / Register** | `/login`, `/register` | **Not in Doc Gallery** | *None* | Optional: capture `/login` hero split layout for portfolio case study |

## Recommended Capture Settings (For Replacing Placeholders)
1. **Desktop Viewport:** `1440 × 900` (100% browser zoom, crisp full-window framing).
2. **Mobile Responsive Check:** `390 × 844` (to showcase commit `163a42c` responsive sidebar drawer & navbar).
3. **Seed Data Before Capture:** Ensure at least 2–3 uploaded datasets (e.g., `credit_card_fraud_detection_15000.csv`, `smart_homevalue_3000_rows_23_columns.csv`), 1 completed 1-Click AutoML run, and 2–3 logged predictions exist so every chart, KPI card, and leaderboard is populated.
4. **Regenerate Docs After Capture:** Drop the new screenshots into `docs/assets/` using the target filenames above and re-run `build_docx.py` and `build_pdf.py` (updating `doc_content.py` captions from Placeholder to Actual Screenshot).

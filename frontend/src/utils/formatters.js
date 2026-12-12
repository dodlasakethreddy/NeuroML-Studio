// Utility formatting functions for NeuroML Studio

export const formatNumber = (num) => {
  if (num === null || num === undefined) return '-';
  return new Intl.NumberFormat('en-US').format(num);
};

export const formatPercent = (val, decimals = 1) => {
  if (val === null || val === undefined) return '-';
  return `${Number(val).toFixed(decimals)}%`;
};

export const formatDecimal = (val, decimals = 3) => {
  if (val === null || val === undefined) return '-';
  return Number(val).toFixed(decimals);
};

export const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

export const formatDate = (dateInput) => {
  if (!dateInput) return '-';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return String(dateInput);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

export const truncate = (str, maxLen = 30) => {
  if (!str) return '';
  if (str.length <= maxLen) return str;
  return str.substring(0, maxLen) + '...';
};

const ALGORITHM_DISPLAY_NAMES = {
  random_forest: 'Random Forest',
  random_forest_classifier: 'Random Forest',
  xgboost: 'XGBoost',
  xgboost_classifier: 'XGBoost',
  gradient_boosting: 'Gradient Boosting',
  gradient_boosting_classifier: 'Gradient Boosting',
  svm: 'Support Vector Machine (SVM)',
  svc: 'Support Vector Machine (SVM)',
  support_vector_machine: 'Support Vector Machine (SVM)',
  logistic_regression: 'Logistic Regression',
  knn: 'K-Nearest Neighbors',
  k_nearest_neighbors: 'K-Nearest Neighbors',
  decision_tree: 'Decision Tree',
  decision_tree_classifier: 'Decision Tree',
  naive_bayes: 'Naive Bayes',
  gaussian_nb: 'Naive Bayes',
  rf_regressor: 'Random Forest Regressor',
  random_forest_regressor: 'Random Forest Regressor',
  gb_regressor: 'Gradient Boosting Regressor',
  gradient_boosting_regressor: 'Gradient Boosting Regressor',
  xgboost_regressor: 'XGBoost Regressor',
  linear_regression: 'Linear Regression',
  ridge: 'Ridge Regression',
  ridge_regression: 'Ridge Regression',
  lasso: 'Lasso Regression',
  lasso_regression: 'Lasso Regression',
  dt_regressor: 'Decision Tree Regressor',
  decision_tree_regressor: 'Decision Tree Regressor',
  svr: 'Support Vector Regressor',
  support_vector_regressor: 'Support Vector Regressor',
  polynomial_regression: 'Polynomial Regression',
};

export const formatAlgorithmName = (raw) => {
  if (!raw) return 'Model';
  const base = String(raw).split(' (')[0].trim();
  const key = base.toLowerCase().replace(/[\s-]+/g, '_');
  if (ALGORITHM_DISPLAY_NAMES[key]) return ALGORITHM_DISPLAY_NAMES[key];
  return base
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
};

export const sortModelsByRank = (models = []) => {
  const clsComposite = (m) => {
    const acc = Number(m.accuracy ?? 0);
    const f1 = Number(m.f1Score ?? 0);
    const auc = m.rocAuc != null ? Number(m.rocAuc) : acc;
    return Number((0.4 * f1 + 0.4 * auc + 0.2 * acc).toFixed(4));
  };

  return [...models].sort((a, b) => {
    const aIsCls = (a.problemType || a.problem_type || '').toLowerCase() === 'classification';
    const bIsCls = (b.problemType || b.problem_type || '').toLowerCase() === 'classification';

    if (aIsCls === bIsCls) {
      if (aIsCls) {
        const diff = clsComposite(b) - clsComposite(a);
        if (diff !== 0) return diff;

        const bF1 = Number(b.f1Score ?? 0);
        const aF1 = Number(a.f1Score ?? 0);
        if (bF1 !== aF1) return bF1 - aF1;

        const bAuc = Number(b.rocAuc ?? 0);
        const aAuc = Number(a.rocAuc ?? 0);
        if (bAuc !== aAuc) return bAuc - aAuc;

        const bAcc = Number(b.accuracy ?? 0);
        const aAcc = Number(a.accuracy ?? 0);
        if (bAcc !== aAcc) return bAcc - aAcc;
      } else {
        const bR2 = Number(b.r2Score ?? -9999);
        const aR2 = Number(a.r2Score ?? -9999);
        if (bR2 !== aR2) return bR2 - aR2;

        const aRmse = Number(a.rmse ?? 999999);
        const bRmse = Number(b.rmse ?? 999999);
        if (aRmse !== bRmse) return aRmse - bRmse;
      }
    }

    if (Boolean(b.isBest) !== Boolean(a.isBest)) {
      return Number(Boolean(b.isBest)) - Number(Boolean(a.isBest));
    }

    const aTime = new Date(a.createdDate || a.trainingDate || 0).getTime() || 0;
    const bTime = new Date(b.createdDate || b.trainingDate || 0).getTime() || 0;
    return bTime - aTime;
  });
};

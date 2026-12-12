// NeuroML Studio - Constants

export const PROBLEM_TYPES = {
  CLASSIFICATION: 'Classification',
  REGRESSION: 'Regression',
};

export const ALGORITHMS = {
  classification: [
    {
      id: 'random_forest',
      name: 'Random Forest',
      category: 'Ensemble',
      description: 'Ensemble of decision trees offering high accuracy and resistance to overfitting.',
      speed: 'Medium',
      accuracyRating: 'High',
      icon: 'Trees',
      recommendedFor: 'Tabular data with mixed feature types and complex non-linear patterns.',
      params: [
        { id: 'n_estimators', label: 'Number of Estimators', type: 'number', default: 100, min: 10, max: 500, step: 10 },
        { id: 'max_depth', label: 'Max Depth', type: 'number', default: 12, min: 1, max: 50, step: 1 },
        { id: 'min_samples_split', label: 'Min Samples Split', type: 'number', default: 2, min: 2, max: 20, step: 1 },
        { id: 'criterion', label: 'Criterion', type: 'select', default: 'gini', options: ['gini', 'entropy', 'log_loss'] },
      ]
    },
    {
      id: 'xgboost',
      name: 'XGBoost',
      category: 'Boosting',
      description: 'Optimized gradient boosted decision tree library designed for high efficiency and performance.',
      speed: 'Fast',
      accuracyRating: 'Very High',
      icon: 'Zap',
      recommendedFor: 'Competitive ML, complex tabular datasets, structured features.',
      params: [
        { id: 'n_estimators', label: 'Number of Estimators', type: 'number', default: 150, min: 20, max: 1000, step: 10 },
        { id: 'learning_rate', label: 'Learning Rate', type: 'number', default: 0.05, min: 0.001, max: 1.0, step: 0.01 },
        { id: 'max_depth', label: 'Max Depth', type: 'number', default: 6, min: 1, max: 20, step: 1 },
        { id: 'subsample', label: 'Subsample Ratio', type: 'number', default: 0.8, min: 0.1, max: 1.0, step: 0.05 },
      ]
    },
    {
      id: 'gradient_boosting',
      name: 'Gradient Boosting',
      category: 'Boosting',
      description: 'Sequential ensemble technique that corrects errors of prior trees to minimize loss.',
      speed: 'Medium',
      accuracyRating: 'High',
      icon: 'TrendingUp',
      recommendedFor: 'Medium-sized tabular datasets requiring high precision.',
      params: [
        { id: 'n_estimators', label: 'Number of Estimators', type: 'number', default: 100, min: 10, max: 500, step: 10 },
        { id: 'learning_rate', label: 'Learning Rate', type: 'number', default: 0.1, min: 0.01, max: 0.5, step: 0.01 },
        { id: 'max_depth', label: 'Max Depth', type: 'number', default: 4, min: 1, max: 15, step: 1 },
      ]
    },
    {
      id: 'svm',
      name: 'Support Vector Machine',
      category: 'Kernel',
      description: 'Finds optimal hyperplane that maximizes margin between classes in high dimensions.',
      speed: 'Moderate',
      accuracyRating: 'High',
      icon: 'Layers',
      recommendedFor: 'High-dimensional spaces with clear margins of separation.',
      params: [
        { id: 'C', label: 'Regularization (C)', type: 'number', default: 1.0, min: 0.01, max: 100, step: 0.1 },
        { id: 'kernel', label: 'Kernel', type: 'select', default: 'rbf', options: ['rbf', 'linear', 'poly', 'sigmoid'] },
        { id: 'gamma', label: 'Gamma', type: 'select', default: 'scale', options: ['scale', 'auto'] },
      ]
    },
    {
      id: 'logistic_regression',
      name: 'Logistic Regression',
      category: 'Linear',
      description: 'Statistical baseline classifier modeling log-odds of a binary or multi-class outcome.',
      speed: 'Very Fast',
      accuracyRating: 'Moderate',
      icon: 'Activity',
      recommendedFor: 'Linear decision boundaries, rapid baseline benchmarking and interpretability.',
      params: [
        { id: 'C', label: 'Inverse Regularization (C)', type: 'number', default: 1.0, min: 0.001, max: 10, step: 0.1 },
        { id: 'solver', label: 'Solver', type: 'select', default: 'lbfgs', options: ['lbfgs', 'liblinear', 'saga'] },
        { id: 'max_iter', label: 'Max Iterations', type: 'number', default: 200, min: 50, max: 2000, step: 50 },
      ]
    },
    {
      id: 'knn',
      name: 'K-Nearest Neighbors',
      category: 'Instance-Based',
      description: 'Non-parametric method that assigns class based on majority vote of nearest training instances.',
      speed: 'Fast Training / Slow Predict',
      accuracyRating: 'Good',
      icon: 'Users',
      recommendedFor: 'Localized data clusters, non-linear boundaries, small to medium datasets.',
      params: [
        { id: 'n_neighbors', label: 'Number of Neighbors (k)', type: 'number', default: 5, min: 1, max: 50, step: 1 },
        { id: 'weights', label: 'Weighting Function', type: 'select', default: 'uniform', options: ['uniform', 'distance'] },
        { id: 'metric', label: 'Distance Metric', type: 'select', default: 'minkowski', options: ['minkowski', 'euclidean', 'manhattan'] },
      ]
    },
    {
      id: 'decision_tree',
      name: 'Decision Tree',
      category: 'Tree-Based',
      description: 'Hierarchical tree model partitioning feature space based on information gain or Gini impurity.',
      speed: 'Very Fast',
      accuracyRating: 'Moderate',
      icon: 'GitFork',
      recommendedFor: 'Explainable AI, non-linear relationships without feature scaling.',
      params: [
        { id: 'max_depth', label: 'Max Depth', type: 'number', default: 8, min: 1, max: 30, step: 1 },
        { id: 'min_samples_split', label: 'Min Samples Split', type: 'number', default: 4, min: 2, max: 20, step: 1 },
        { id: 'criterion', label: 'Split Criterion', type: 'select', default: 'gini', options: ['gini', 'entropy'] },
      ]
    },
    {
      id: 'naive_bayes',
      name: 'Naive Bayes',
      category: 'Probabilistic',
      description: 'Probabilistic classifier based on Bayes theorem with strong independence assumptions.',
      speed: 'Extremely Fast',
      accuracyRating: 'Moderate',
      icon: 'Cpu',
      recommendedFor: 'Text classification, high-dimensional categorical features, rapid prototyping.',
      params: [
        { id: 'var_smoothing', label: 'Variance Smoothing', type: 'number', default: 1e-9, min: 1e-12, max: 1e-5, step: 1e-10 },
      ]
    },
  ],
  regression: [
    {
      id: 'xgboost_regressor',
      name: 'XGBoost Regressor',
      category: 'Boosting',
      description: 'Extreme gradient boosting optimized for fast, high-accuracy continuous tabular predictions.',
      speed: 'Fast',
      accuracyRating: 'Very High',
      icon: 'Zap',
      recommendedFor: 'Structured regression tasks requiring top predictive performance.',
      params: [
        { id: 'n_estimators', label: 'Number of Estimators', type: 'number', default: 120, min: 20, max: 500, step: 10 },
        { id: 'learning_rate', label: 'Learning Rate', type: 'number', default: 0.08, min: 0.01, max: 0.5, step: 0.01 },
        { id: 'max_depth', label: 'Max Depth', type: 'number', default: 6, min: 1, max: 15, step: 1 },
        { id: 'subsample', label: 'Subsample Ratio', type: 'number', default: 0.8, min: 0.2, max: 1.0, step: 0.05 },
      ]
    },
    {
      id: 'rf_regressor',
      name: 'Random Forest Regressor',
      category: 'Ensemble',
      description: 'Ensemble of decision trees for regression averaging predictions across all trees.',
      speed: 'Medium',
      accuracyRating: 'High',
      icon: 'Trees',
      recommendedFor: 'Non-linear continuous targets with complex multi-feature interactions.',
      params: [
        { id: 'n_estimators', label: 'Number of Estimators', type: 'number', default: 120, min: 10, max: 500, step: 10 },
        { id: 'max_depth', label: 'Max Depth', type: 'number', default: 14, min: 1, max: 40, step: 1 },
        { id: 'criterion', label: 'Criterion', type: 'select', default: 'squared_error', options: ['squared_error', 'absolute_error', 'friedman_mse'] },
      ]
    },
    {
      id: 'gb_regressor',
      name: 'Gradient Boosting Regressor',
      category: 'Boosting',
      description: 'Additive boosting framework producing robust predictions by fitting trees to negative gradients.',
      speed: 'Medium',
      accuracyRating: 'High',
      icon: 'TrendingUp',
      recommendedFor: 'High precision continuous outcome prediction with tabular inputs.',
      params: [
        { id: 'n_estimators', label: 'Number of Estimators', type: 'number', default: 100, min: 10, max: 500, step: 10 },
        { id: 'learning_rate', label: 'Learning Rate', type: 'number', default: 0.1, min: 0.01, max: 0.5, step: 0.01 },
        { id: 'max_depth', label: 'Max Depth', type: 'number', default: 4, min: 1, max: 15, step: 1 },
      ]
    },
    {
      id: 'linear_regression',
      name: 'Linear Regression',
      category: 'Linear',
      description: 'Standard Ordinary Least Squares (OLS) fitting optimal linear coefficients to minimize residuals.',
      speed: 'Very Fast',
      accuracyRating: 'Moderate',
      icon: 'Activity',
      recommendedFor: 'Simple linear relationships, high interpretability of feature weights.',
      params: [
        { id: 'fit_intercept', label: 'Fit Intercept', type: 'select', default: 'true', options: ['true', 'false'] },
      ]
    },
    {
      id: 'ridge_regression',
      name: 'Ridge Regression',
      category: 'Regularized Linear',
      description: 'Linear model with L2 regularization penalty to prevent multicollinearity and overfitting.',
      speed: 'Very Fast',
      accuracyRating: 'Good',
      icon: 'Shield',
      recommendedFor: 'Correlated predictors, preventing parameter explosion.',
      params: [
        { id: 'alpha', label: 'Alpha (L2 Penalty)', type: 'number', default: 1.0, min: 0.001, max: 100, step: 0.1 },
        { id: 'solver', label: 'Solver', type: 'select', default: 'auto', options: ['auto', 'svd', 'cholesky', 'lsqr'] },
      ]
    },
    {
      id: 'lasso_regression',
      name: 'Lasso Regression',
      category: 'Regularized Linear',
      description: 'Linear model with L1 penalty that forces unimportant feature coefficients to exactly zero.',
      speed: 'Fast',
      accuracyRating: 'Good',
      icon: 'Sliders',
      recommendedFor: 'Sparse feature selection and high-dimensional regression.',
      params: [
        { id: 'alpha', label: 'Alpha (L1 Penalty)', type: 'number', default: 0.1, min: 0.001, max: 10, step: 0.01 },
        { id: 'max_iter', label: 'Max Iterations', type: 'number', default: 1000, min: 100, max: 5000, step: 100 },
      ]
    },
    {
      id: 'dt_regressor',
      name: 'Decision Tree Regressor',
      category: 'Tree-Based',
      description: 'Single decision tree partitioning space into piecewise constant segments.',
      speed: 'Very Fast',
      accuracyRating: 'Moderate',
      icon: 'GitFork',
      recommendedFor: 'Non-linear step functions, clear visual interpretation.',
      params: [
        { id: 'max_depth', label: 'Max Depth', type: 'number', default: 6, min: 1, max: 25, step: 1 },
        { id: 'min_samples_split', label: 'Min Samples Split', type: 'number', default: 2, min: 2, max: 20, step: 1 },
      ]
    },
    {
      id: 'svr',
      name: 'Support Vector Regressor (SVR)',
      category: 'Kernel',
      description: 'Finds continuous function within an epsilon-tube of training points using kernel trick.',
      speed: 'Moderate',
      accuracyRating: 'High',
      icon: 'Layers',
      recommendedFor: 'Complex non-linear regression with localized relationships.',
      params: [
        { id: 'C', label: 'Regularization (C)', type: 'number', default: 10.0, min: 0.1, max: 200, step: 1.0 },
        { id: 'epsilon', label: 'Epsilon Tube Width', type: 'number', default: 0.1, min: 0.01, max: 1.0, step: 0.01 },
        { id: 'kernel', label: 'Kernel', type: 'select', default: 'rbf', options: ['rbf', 'linear', 'poly'] },
      ]
    },
    {
      id: 'polynomial_regression',
      name: 'Polynomial Regression',
      category: 'Curvilinear',
      description: 'Linear model augmented with polynomial feature combinations to capture curvature.',
      speed: 'Fast',
      accuracyRating: 'Good',
      icon: 'Maximize2',
      recommendedFor: 'Curved relationships with a modest number of input variables.',
      params: [
        { id: 'degree', label: 'Polynomial Degree', type: 'number', default: 2, min: 2, max: 4, step: 1 },
        { id: 'include_bias', label: 'Include Bias', type: 'select', default: 'false', options: ['true', 'false'] },
      ]
    },
  ]
};

export const SAMPLE_DATASETS = [];
export const SAMPLE_MODELS = [];
export const RECENT_ACTIVITIES = [];

export const PREPROCESSING_OPTIONS = {
  missingValues: [
    { id: 'mean', name: 'Mean Imputation', desc: 'Replace nulls with column arithmetic mean (Numerical only)' },
    { id: 'median', name: 'Median Imputation', desc: 'Replace nulls with 50th percentile (Robust to outliers)' },
    { id: 'mode', name: 'Mode Imputation', desc: 'Replace nulls with most frequent value (Categorical & Discrete)' },
    { id: 'drop', name: 'Drop Missing Rows', desc: 'Discard any row containing NaN values across selected features' },
    { id: 'constant', name: 'Constant Value (0 / "Unknown")', desc: 'Fill with fixed placeholder' },
  ],
  encoding: [
    { id: 'one_hot', name: 'One-Hot Encoding', desc: 'Create binary indicator columns for each category (Best for nominal data)' },
    { id: 'label', name: 'Label Encoding', desc: 'Convert unique strings into integer indices 0, 1, 2... (Best for ordinal data)' },
  ],
  scaling: [
    { id: 'standard', name: 'StandardScaler (Z-Score)', desc: 'Zero mean and unit variance (x - mean) / std' },
    { id: 'minmax', name: 'MinMaxScaler (0 to 1)', desc: 'Compress features into a bounded [0, 1] range' },
    { id: 'robust', name: 'RobustScaler (IQR)', desc: 'Scales features using statistics that are robust to outliers' },
    { id: 'none', name: 'None (Raw Values)', desc: 'Leave continuous scales untouched' },
  ],
  splits: [
    { id: '80_20', label: '80% Train / 20% Test', train: 80, test: 20 },
    { id: '70_30', label: '70% Train / 30% Test', train: 70, test: 30 },
    { id: '75_25', label: '75% Train / 25% Test', train: 75, test: 25 },
  ]
};

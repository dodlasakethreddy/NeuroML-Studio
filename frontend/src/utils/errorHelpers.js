/**
 * Maps raw backend / network / ML error messages into plain-English explanations
 * and actionable solutions across Training, Predictions, and Dataset Upload.
 */
export const getErrorSolutionDetails = (rawMessage, { context = 'training', problemType = 'Classification' } = {}) => {
  const msg = String(rawMessage || 'An unexpected error occurred. Please try again.');
  const lower = msg.toLowerCase();

  // Shared: Network / Render cold-start / timeout errors
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('network error') ||
    lower.includes('timeout') ||
    lower.includes('502') ||
    lower.includes('503') ||
    lower.includes('504') ||
    lower.includes('cors')
  ) {
    return {
      title: 'Backend Server Waking Up or Unreachable',
      summary:
        'The backend API did not respond in time. On free cloud hosting (Render), the server sleeps after inactivity and can take 15–30 seconds to wake up.',
      solutions: [
        'Wait 15–20 seconds for the backend server to finish waking up, then click retry.',
        'Check the connection indicator in the top bar (Synced) and verify your internet connection.',
      ],
      quickAction: null,
      raw: msg,
    };
  }

  if (context === 'training') {
    // 0. Continuous numeric target selected for Classification
    if (
      lower.includes('continuous numeric values') ||
      lower.includes('represents a regression problem') ||
      lower.includes("select 'regression' as the problem type")
    ) {
      return {
        title: 'Regression Target Selected for Classification',
        summary: msg,
        solutions: [
          'Click "Switch to Regression" below to change the Task Type and load Regression algorithms (Linear, Ridge, Random Forest, XGBoost, etc.).',
          'Or choose a categorical column (such as a label, status, or category) if you intended to run Classification.',
        ],
        quickAction:
          problemType === 'Classification'
            ? { label: 'Switch to Regression', targetType: 'Regression' }
            : null,
        raw: null,
      };
    }

    // 1. Stratified split / CV class count too low
    if (
      lower.includes('least populated class') ||
      lower.includes('too few members') ||
      lower.includes('cannot be less than 2')
    ) {
      const match = msg.match(/classes with too few members are:\s*\[([^\]]+)\]/i);
      const rareClasses = match ? match[1] : null;
      return {
        title: 'Class Sample Count Too Low for Classification',
        summary: rareClasses
          ? `Your target column contains class value(s) (${rareClasses}) with only 1 row. Classification needs at least 2 rows per class to split data into training and testing sets.`
          : 'One or more classes in your target column have too few rows to split cleanly between training and testing sets.',
        solutions: [
          'Switch Task Type to Regression if your target column represents continuous numbers (e.g., scores, ratings, prices).',
          'Verify your Target Column — make sure an ID or unique numeric column is not selected by mistake.',
          'If this is truly Classification, remove or merge rare 1-row classes in your CSV, or reduce/disable Cross-Validation folds.',
        ],
        quickAction:
          problemType === 'Classification'
            ? { label: 'Switch to Regression', targetType: 'Regression' }
            : null,
        raw: msg,
      };
    }

    // 2. Single distinct class in target
    if (lower.includes('at least 2 distinct classes')) {
      return {
        title: 'Target Column Has Only One Class',
        summary:
          'Classification requires at least 2 distinct target categories, but only 1 unique value remained after preprocessing.',
        solutions: [
          'Choose a target column that has at least 2 different labels.',
          'Check Preprocessing — "Drop Rows" on missing values may have removed all rows of the minority class. Try Median/Mode imputation instead.',
        ],
        quickAction: null,
        raw: msg,
      };
    }

    // 3. Non-numeric target in Regression
    if (
      lower.includes('could not convert string to float') ||
      lower.includes('numeric target') ||
      lower.includes('must be numeric')
    ) {
      return {
        title: 'Non-Numeric Target Selected for Regression',
        summary:
          'Regression predicts continuous numbers, but the selected target column contains text or categorical labels.',
        solutions: [
          'Switch Task Type to Classification if you want to predict categories or text labels.',
          'Clean any non-numeric text values from your target column before running Regression.',
        ],
        quickAction:
          problemType === 'Regression'
            ? { label: 'Switch to Classification', targetType: 'Classification' }
            : null,
        raw: msg,
      };
    }

    // 4. KNN n_neighbors > n_samples
    if (lower.includes('n_neighbors') || lower.includes('expected n_neighbors <= n_samples')) {
      return {
        title: 'Too Few Rows for K-Nearest Neighbors (KNN)',
        summary:
          'KNN requires at least as many training samples as the configured number of neighbors (n_neighbors).',
        solutions: [
          'Click the gear icon on K-Nearest Neighbors and lower n_neighbors (e.g., to 3).',
          'Or deselect KNN if your dataset has very few rows after splitting.',
        ],
        quickAction: null,
        raw: msg,
      };
    }

    // 5. Empty dataset after preprocessing
    if (lower.includes('0 sample') || lower.includes('empty') || lower.includes('no valid rows')) {
      return {
        title: 'No Rows Left After Preprocessing',
        summary: 'Removing missing values or duplicates left too few rows to train and evaluate a model.',
        solutions: [
          'Open Preprocessing and change Missing Values from "Drop Rows" to "Median / Mode" imputation.',
          'Verify your CSV has enough complete rows for the selected feature columns.',
        ],
        quickAction: null,
        raw: msg,
      };
    }

    return {
      title: 'Training Failed',
      summary: msg,
      solutions: [
        'Confirm that the Task Type (Classification vs. Regression) matches your selected Target Column.',
        'Check Preprocessing settings (missing value strategy and feature encoding) and try again.',
      ],
      quickAction: null,
      raw: null,
    };
  }

  if (context === 'prediction') {
    if (lower.includes('missing') && (lower.includes('column') || lower.includes('feature'))) {
      return {
        title: 'Missing Feature Columns in Input',
        summary:
          'The uploaded CSV or input payload is missing one or more feature columns that this model was trained on.',
        solutions: [
          'Click "Download CSV Template" in Batch CSV mode to get a file with the exact required column headers.',
          'Ensure column names match spelling and capitalization (target column is optional and not required).',
        ],
        quickAction: null,
        raw: msg,
      };
    }

    if (lower.includes('could not convert') || lower.includes('invalid literal') || lower.includes('nan')) {
      return {
        title: 'Invalid Feature Value Type',
        summary: 'One or more numeric feature fields received text or invalid characters.',
        solutions: [
          'Enter valid numbers (without currency symbols or commas) for numeric feature columns.',
          'Leave blank cells empty rather than writing "N/A" or "?" so the model pipeline can impute them automatically.',
        ],
        quickAction: null,
        raw: msg,
      };
    }

    if (lower.includes('404') || lower.includes('not found')) {
      return {
        title: 'Model Artifact Not Found',
        summary: 'The selected model or its stored pipeline file could not be loaded.',
        solutions: [
          'Select another saved model from the model dropdown, or re-train the model in Model Training.',
        ],
        quickAction: null,
        raw: msg,
      };
    }

    return {
      title: 'Prediction Failed',
      summary: msg,
      solutions: [
        'Verify that all feature inputs match the expected data types shown in the form.',
        'If using Batch CSV, download the CSV Template and compare your column headers.',
      ],
      quickAction: null,
      raw: null,
    };
  }

  // context === 'upload'
  if (lower.includes('413') || lower.includes('too large') || lower.includes('size')) {
    return {
      title: 'Dataset File Too Large',
      summary: 'The selected CSV exceeds the upload size limit.',
      solutions: [
        'Trim unused columns or sample rows locally before uploading.',
        'Ensure you are uploading a plain .csv file rather than an Excel workbook (.xlsx).',
      ],
      quickAction: null,
      raw: msg,
    };
  }

  if (lower.includes('utf') || lower.includes('decode') || lower.includes('parse') || lower.includes('empty')) {
    return {
      title: 'Could Not Parse CSV File',
      summary: 'The file could not be read as a valid UTF-8 comma-separated CSV.',
      solutions: [
        'Re-save the file as "CSV UTF-8 (Comma delimited) (*.csv)" from Excel or Google Sheets.',
        'Make sure the file is not empty and has a header row in line 1.',
      ],
      quickAction: null,
      raw: msg,
    };
  }

  return {
    title: 'Dataset Upload Failed',
    summary: msg,
    solutions: [
      'Ensure the file is a valid .csv with a header row and at least 2 rows of data.',
      'Try again in a few seconds if the backend was waking up.',
    ],
    quickAction: null,
    raw: null,
  };
};

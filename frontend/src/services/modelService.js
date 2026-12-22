import api from './api';
import { formatAlgorithmName } from '../utils/formatters';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://neuroml-studio-backend.onrender.com';

export const normalizeModel = (m) => {
  if (!m) return null;
  const metrics = m.metrics || {};
  const rawAlgo = m.algorithm || m.model_name || m.name || 'Model';
  const cleanAlgo = formatAlgorithmName(rawAlgo);
  const cleanDataset = m.dataset_name || m.datasetName || 'Dataset';
  return {
    ...m,
    id: m.id,
    name: cleanAlgo,
    modelName: cleanAlgo,
    model_name: cleanAlgo,
    rawName: m.model_name || m.name || rawAlgo,
    rawAlgorithm: m.algorithm,
    algorithm: cleanAlgo,
    problemType: m.problem_type || m.problemType || 'Classification',
    problem_type: m.problem_type || m.problemType || 'Classification',
    target: m.target_column || m.target,
    target_column: m.target_column || m.target,
    features: m.feature_columns || m.features || [],
    feature_columns: m.feature_columns || m.features || [],
    datasetId: m.dataset_id || m.datasetId,
    dataset_id: m.dataset_id || m.datasetId,
    trainingJobId: m.training_job_id || m.trainingJobId || null,
    datasetName: cleanDataset,
    metrics: metrics,
    accuracy: metrics.accuracy ?? m.accuracy,
    precision: metrics.precision ?? m.precision,
    recall: metrics.recall ?? m.recall,
    f1Score: metrics.f1_score ?? metrics.f1Score ?? m.f1Score,
    rocAuc: metrics.roc_auc ?? metrics.rocAuc ?? m.rocAuc,
    r2Score: metrics.r2_score ?? metrics.r2Score ?? m.r2Score,
    mae: metrics.mae ?? m.mae,
    mse: metrics.mse ?? m.mse,
    rmse: metrics.rmse ?? m.rmse,
    confusionMatrix: metrics.confusion_matrix ?? m.confusion_matrix,
    rocCurve: metrics.roc_curve ?? m.roc_curve ?? [],
    thresholdCurve: metrics.threshold_curve ?? m.threshold_curve ?? [],
    cv: metrics.cv ?? m.cv ?? null,
    tuning: metrics.tuning ?? m.tuning ?? null,
    featureImportance: metrics.feature_importance ?? m.feature_importance ?? [],
    hyperparameters: metrics.hyperparameters ?? m.hyperparameters ?? {},
    createdDate: m.created_at || m.createdDate || new Date().toISOString(),
    duration: m.duration || metrics.training_duration || '1.2s',
    isBest: m.is_best ?? m.isBest ?? false,
  };
};

export const modelService = {
  // Start training job (asynchronous background execution)
  startTraining: async ({
    datasetId,
    problemType,
    targetColumn,
    selectedFeatures,
    algorithms,
    testSize = 0.2,
    randomState = 42,
    hyperparameters = {},
  }) => {
    return await api.post('/training/start', {
      dataset_id: datasetId,
      problem_type: problemType,
      target_column: targetColumn,
      selected_features: selectedFeatures,
      algorithms,
      test_size: testSize,
      random_state: randomState,
      hyperparameters,
    });
  },

  // Poll status of training job
  getJobStatus: async (jobId) => {
    return await api.get(`/training/${jobId}`);
  },

  // High-level automated training orchestration with status polling
  trainModels: async (config, onProgress) => {
    const datasetId = config.dataset?.id || config.datasetId;
    const problemType = config.problemType || config.problem_type;
    const targetColumn = config.target || config.targetColumn || config.target_column;
    const selectedFeatures = config.features || config.selectedFeatures || config.selected_features;
    const rawAlgorithms = config.algorithms || [];
    const algorithms = rawAlgorithms.map((a) => (typeof a === 'string' ? a : (a.id || a.name)));
    const hyperparameters = config.hyperparameters || {};
    const testSize = config.testSize ?? config.test_size ?? 0.2;
    const missingValues = config.missingValues || config.missing_values || 'median';
    const removeDuplicates = config.removeDuplicates ?? config.remove_duplicates ?? false;
    const encoding = config.encoding || 'one_hot';
    const scaling = config.scaling || 'standard';
    const balanceClasses = Boolean(config.balanceClasses ?? config.balance_classes ?? false);
    const enableCv = Boolean(config.enableCv ?? config.enable_cv ?? false);
    const cvFolds = Number(config.cvFolds ?? config.cv_folds ?? 5);
    const autoTune = Boolean(config.autoTune ?? config.auto_tune ?? false);
    const saveTopK = config.saveTopK ?? config.save_top_k ?? null;

    if (onProgress) {
      onProgress({ percent: 10, stage: 'Queuing job...', log: `Dispatched ${algorithms.length} algorithm pipelines to background queue...` });
    }

    const startRes = await api.post('/training/start', {
      dataset_id: datasetId,
      problem_type: problemType,
      target_column: targetColumn,
      selected_features: selectedFeatures,
      algorithms,
      test_size: testSize,
      random_state: 42,
      hyperparameters,
      missing_values: missingValues,
      remove_duplicates: removeDuplicates,
      encoding,
      scaling,
      balance_classes: balanceClasses,
      enable_cv: enableCv,
      cv_folds: cvFolds,
      auto_tune: autoTune,
      save_top_k: saveTopK,
    });

    const jobId = startRes.job_id || startRes.id;
    if (!jobId) {
      throw new Error('Training job initialization failed.');
    }

    if (onProgress) {
      onProgress({
        jobId,
        percent: 8,
        stage: 'Queued training job...',
        completedAlgorithms: [],
      });
    }

    // Polling loop
    let attempts = 0;
    const maxAttempts = 180;
    let jobDetails = null;
    let jobCompleted = false;
    let lastStageLogged = null;

    while (attempts < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      attempts++;

      jobDetails = await api.get(`/training/${jobId}`);
      const status = (jobDetails.status || '').toLowerCase();
      const completedAlgorithms = Array.isArray(jobDetails.completed_algorithms)
        ? jobDetails.completed_algorithms
        : [];
      const currentStage =
        jobDetails.current_stage || `Training ${algorithms.length} models (${jobDetails.status})...`;
      const backendPct = Number(jobDetails.progress_pct);
      const pct = Number.isFinite(backendPct) && backendPct > 0
        ? Math.min(98, backendPct)
        : Math.min(18 + Math.round(77 * (1 - Math.exp(-attempts / 14))), 96);

      if (onProgress) {
        const shouldLog = currentStage && currentStage !== lastStageLogged;
        if (shouldLog) lastStageLogged = currentStage;
        onProgress({
          jobId,
          percent: pct,
          stage: currentStage,
          currentStage,
          completedAlgorithms,
          log: shouldLog ? `[${new Date().toLocaleTimeString()}] ${currentStage}` : null,
        });
      }

      if (status === 'completed') {
        jobCompleted = true;
        if (onProgress) {
          onProgress({
            jobId,
            percent: 100,
            stage: 'Completed',
            completedAlgorithms,
            log: 'All models trained and evaluated successfully!',
          });
        }
        break;
      }

      if (status === 'cancelled') {
        const cancelErr = new Error('Training job cancelled by user.');
        cancelErr.cancelled = true;
        throw cancelErr;
      }

      if (status === 'failed') {
        throw new Error(jobDetails.error_message || 'Training job encountered an execution error.');
      }
    }

    if (!jobCompleted) {
      throw new Error('Training job timed out while waiting for the worker. Please check Training History or retry.');
    }

    // Retrieve models for this completed job or user models
    const allModels = await api.get('/models/');
    const allModelsById = new Map(
      (Array.isArray(allModels) ? allModels : []).map((m) => [m.id, m])
    );

    const jobModels = (jobDetails?.models && jobDetails.models.length > 0)
      ? jobDetails.models.map((jm) => {
          const fullModel = allModelsById.get(jm.id) || {};
          return normalizeModel({
            dataset_id: jobDetails.dataset_id ?? datasetId,
            dataset_name: jobDetails.dataset_name,
            problem_type: jobDetails.problem_type ?? problemType,
            target_column: jobDetails.target_column ?? targetColumn,
            feature_columns: selectedFeatures,
            ...fullModel,
            ...jm,
          });
        })
      : (Array.isArray(allModels) ? allModels.map(normalizeModel) : []);

    const jobLeaderboard = Array.isArray(jobDetails?.leaderboard)
      ? jobDetails.leaderboard.map((entry) => ({
          ...entry,
          name: formatAlgorithmName(entry.algorithm || 'Model'),
          displayAlgorithm: formatAlgorithmName(entry.algorithm || 'Model'),
          rocAuc: entry.roc_auc ?? entry.rocAuc ?? null,
        }))
      : [];

    if (onProgress && jobLeaderboard.length > 0) {
      onProgress({ percent: 100, stage: 'Completed', leaderboard: jobLeaderboard });
    }

    return Object.assign(jobModels, { leaderboard: jobLeaderboard });
  },

  // Cancel an active training job
  cancelTraining: async (jobId) => {
    return await api.post(`/training/${jobId}/cancel`);
  },

  // Get training runs history
  getTrainingHistory: async () => {
    return await api.get('/training/history');
  },

  // Get model comparison for a job
  compareModels: async (trainingJobId) => {
    return await api.get(`/models/compare/${trainingJobId}`);
  },

  // Get all saved models
  getAllModels: async () => {
    const res = await api.get('/models/');
    return Array.isArray(res) ? res.map(normalizeModel) : [];
  },

  // Alias for backward compatibility
  getModels: async () => {
    const res = await api.get('/models/');
    return Array.isArray(res) ? res.map(normalizeModel) : [];
  },

  // Get single model details
  getModelById: async (modelId) => {
    const res = await api.get(`/models/${modelId}`);
    return normalizeModel(res);
  },

  // Delete a saved model
  deleteModel: async (modelId) => {
    return await api.delete(`/models/${modelId}`);
  },

  // Get direct download URL for model artifact
  getModelDownloadUrl: (modelId) => {
    return `${API_BASE_URL}/api/models/${modelId}/download`;
  },

  // Authenticated model artifact download from backend (Supabase Storage)
  downloadModel: async (modelId, filename) => {
    const blob = await api.get(`/models/${modelId}/download`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename || `${modelId}.joblib`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

export default modelService;

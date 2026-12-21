import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import datasetService from '../services/datasetService';
import modelService from '../services/modelService';
import predictionService from '../services/predictionService';
import authService from '../services/authService';
import { checkBackendHealth } from '../services/api';
import { useAuth } from './AuthContext';

const DatasetContext = createContext();

const getCacheKey = (userId) => (userId ? `neuroml_ws_v1_${userId}` : null);

const readWorkspaceCache = (userId) => {
  const key = getCacheKey(userId);
  if (!key) return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writeWorkspaceCache = (userId, patch) => {
  const key = getCacheKey(userId);
  if (!key) return;
  try {
    const existing = readWorkspaceCache(userId) || {};
    localStorage.setItem(key, JSON.stringify({ ...existing, ...patch, updatedAt: Date.now() }));
  } catch {
    // Ignore quota errors
  }
};

const clearWorkspaceCache = (userId) => {
  try {
    localStorage.removeItem('neuroml_datasets');
    localStorage.removeItem('neuroml_models');
    localStorage.removeItem('neuroml_training_history');
    localStorage.removeItem('neuroml_predictions');
    if (userId) {
      localStorage.removeItem(getCacheKey(userId));
    }
  } catch {}
};

export const DatasetProvider = ({ children }) => {
  const { user, isAuthenticated, demoMode } = useAuth();
  const [datasets, setDatasets] = useState([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState(null);
  const [models, setModels] = useState([]);
  const [selectedModelId, setSelectedModelId] = useState(null);
  const [trainingHistory, setTrainingHistory] = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [preprocessingConfigs, setPreprocessingConfigs] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  const [toasts, setToasts] = useState([]);

  const userIdRef = useRef(user?.id);
  userIdRef.current = user?.id;

  const addToast = useCallback((toast) => {
    const id = Date.now() + Math.random();
    const newToast = { id, type: 'info', ...toast };
    setToasts((prev) => [...prev, newToast]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, toast.duration || 4500);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshData = useCallback(async ({ silent = false } = {}) => {
    const uid = userIdRef.current;
    if (!isAuthenticated) return;

    if (!silent) setIsLoading(true);
    setIsSyncing(true);
    setFetchError(null);

    const runCoreFetch = async () => {
      const dsPromise = datasetService.getAllDatasets().then((list) => {
        const loaded = Array.isArray(list) ? list : [];
        setDatasets(loaded);
        setSelectedDatasetId((prev) =>
          prev && loaded.some((d) => d.id === prev) ? prev : loaded[0]?.id || null
        );
        writeWorkspaceCache(uid, { datasets: loaded });
        return loaded;
      });

      const modPromise = modelService.getAllModels().then((list) => {
        const loaded = Array.isArray(list) ? list : [];
        setModels(loaded);
        setSelectedModelId((prev) =>
          prev && loaded.some((m) => m.id === prev) ? prev : loaded[0]?.id || null
        );
        writeWorkspaceCache(uid, { models: loaded });
        return loaded;
      });

      // Load secondary history feeds in parallel without blocking primary datasets/models
      modelService
        .getTrainingHistory()
        .then((hist) => {
          const loaded = Array.isArray(hist) ? hist : [];
          setTrainingHistory(loaded);
          writeWorkspaceCache(uid, { trainingHistory: loaded });
        })
        .catch(() => {});

      predictionService
        .getPredictionHistory()
        .then((preds) => {
          const loaded = Array.isArray(preds) ? preds : [];
          setPredictions(loaded);
          writeWorkspaceCache(uid, { predictions: loaded });
        })
        .catch(() => {});

      await Promise.all([dsPromise, modPromise]);
    };

    try {
      await runCoreFetch();
    } catch (firstErr) {
      if (firstErr?.status === 401) {
        setIsLoading(false);
        setIsSyncing(false);
        return;
      }

      // Single background retry for Render cold-start / transient Neon wakeup
      try {
        await checkBackendHealth().catch(() => {});
        await new Promise((resolve) => setTimeout(resolve, 2500));
        await runCoreFetch();
      } catch (err) {
        if (err?.status === 401) return;
        const msg = err?.message || 'Could not reach the backend server. Click Retry to sync.';
        setFetchError(msg);
        addToast({
          type: 'error',
          title: 'Sync Failed',
          message: msg,
        });
      }
    } finally {
      setIsLoading(false);
      setIsSyncing(false);
    }
  }, [isAuthenticated, addToast]);

  // Initial load, user switch, or session restore
  useEffect(() => {
    if (!isAuthenticated) {
      setDatasets([]);
      setSelectedDatasetId(null);
      setModels([]);
      setSelectedModelId(null);
      setTrainingHistory([]);
      setPredictions([]);
      setPreprocessingConfigs({});
      setFetchError(null);
      setIsLoading(false);
      setIsSyncing(false);
      return;
    }

    const cached = readWorkspaceCache(user?.id);
    if (cached) {
      const cachedDs = Array.isArray(cached.datasets) ? cached.datasets : [];
      const cachedMods = Array.isArray(cached.models) ? cached.models : [];
      setDatasets(cachedDs);
      setSelectedDatasetId(cachedDs[0]?.id || null);
      setModels(cachedMods);
      setSelectedModelId(cachedMods[0]?.id || null);
      setTrainingHistory(Array.isArray(cached.trainingHistory) ? cached.trainingHistory : []);
      setPredictions(Array.isArray(cached.predictions) ? cached.predictions : []);
      setPreprocessingConfigs(
        cached.preprocessingConfigs && typeof cached.preprocessingConfigs === 'object'
          ? cached.preprocessingConfigs
          : {}
      );
      setIsLoading(false);
      refreshData({ silent: true });
    } else {
      setDatasets([]);
      setModels([]);
      setTrainingHistory([]);
      setPredictions([]);
      refreshData({ silent: false });
    }
  }, [isAuthenticated, user?.id, demoMode, refreshData]);

  const selectedDataset = useMemo(() => {
    return datasets.find((d) => d.id === selectedDatasetId) || datasets[0] || null;
  }, [datasets, selectedDatasetId]);

  const selectedModel = useMemo(() => {
    return models.find((m) => m.id === selectedModelId) || models[0] || null;
  }, [models, selectedModelId]);

  const stats = useMemo(() => {
    const totalDatasets = datasets.length;
    const modelsTrained = models.length;
    const totalPredictions = predictions.length;

    const classificationModels = models.filter(
      (m) => (m.problemType || m.problem_type) === 'Classification' && (m.accuracy || m.metrics?.accuracy)
    );
    const bestAcc =
      classificationModels.length > 0
        ? Math.max(...classificationModels.map((m) => m.accuracy || m.metrics?.accuracy || 0))
        : 0;

    return {
      totalDatasets,
      modelsTrained,
      predictionsMade: totalPredictions,
      bestAccuracy: classificationModels.length > 0 ? `${Number(bestAcc).toFixed(1)}%` : '0.0%',
    };
  }, [datasets, models, predictions]);

  const addDataset = async (datasetData) => {
    try {
      const created = await datasetService.uploadDataset(datasetData);
      setDatasets((prev) => {
        const next = [created, ...prev];
        writeWorkspaceCache(user?.id, { datasets: next });
        return next;
      });
      setSelectedDatasetId(created.id);
      addToast({
        type: 'success',
        title: 'Dataset Uploaded',
        message: `Successfully uploaded ${created.name} (${created.rows} rows).`,
      });
      return created;
    } catch (err) {
      addToast({ type: 'error', title: 'Upload Failed', message: err.message });
      throw err;
    }
  };

  const deleteDataset = async (id) => {
    try {
      await datasetService.deleteDataset(id);
      setDatasets((prev) => {
        const next = prev.filter((d) => d.id !== id);
        writeWorkspaceCache(user?.id, { datasets: next });
        if (selectedDatasetId === id) {
          setSelectedDatasetId(next[0]?.id || null);
        }
        return next;
      });
      setPreprocessingConfigs((prev) => {
        if (!prev[id]) return prev;
        const next = { ...prev };
        delete next[id];
        writeWorkspaceCache(user?.id, { preprocessingConfigs: next });
        return next;
      });
      // Refresh models so preserved models update their dataset metadata (e.g., Removed)
      modelService
        .getAllModels()
        .then((list) => {
          const loaded = Array.isArray(list) ? list : [];
          setModels(loaded);
          writeWorkspaceCache(user?.id, { models: loaded });
        })
        .catch(() => {});
      addToast({ type: 'info', message: 'Dataset removed. Saved models were preserved.' });
    } catch (err) {
      addToast({ type: 'error', message: 'Failed to delete dataset.' });
    }
  };

  const trainModels = async (config, onProgress) => {
    try {
      const trained = await modelService.trainModels(config, onProgress);
      // Re-fetch authoritative model list so isBest badges stay synchronized
      try {
        const freshModels = await modelService.getAllModels();
        if (Array.isArray(freshModels) && freshModels.length > 0) {
          setModels(freshModels);
          writeWorkspaceCache(user?.id, { models: freshModels });
        } else {
          setModels((prev) => {
            const next = [...trained, ...prev];
            writeWorkspaceCache(user?.id, { models: next });
            return next;
          });
        }
      } catch {
        setModels((prev) => {
          const next = [...trained, ...prev];
          writeWorkspaceCache(user?.id, { models: next });
          return next;
        });
      }

      if (trained[0]) {
        setSelectedModelId(trained[0].id);
      }

      try {
        const hist = await modelService.getTrainingHistory();
        const loadedHist = Array.isArray(hist) ? hist : [];
        setTrainingHistory(loadedHist);
        writeWorkspaceCache(user?.id, { trainingHistory: loadedHist });
      } catch (e) {
        console.warn('Could not refresh training history:', e);
      }

      addToast({
        type: 'success',
        title: 'Training Complete',
        message: `Trained ${trained.length} algorithms successfully!`,
      });
      return trained;
    } catch (err) {
      addToast({ type: 'error', title: 'Training Error', message: err.message });
      throw err;
    }
  };

  const deleteModel = async (id) => {
    try {
      await modelService.deleteModel(id);
      setModels((prev) => {
        const next = prev.filter((m) => m.id !== id);
        writeWorkspaceCache(user?.id, { models: next });
        if (selectedModelId === id) {
          setSelectedModelId(next[0]?.id || null);
        }
        return next;
      });
      addToast({ type: 'info', message: 'Model deleted.' });
    } catch (err) {
      addToast({ type: 'error', message: 'Failed to delete model.' });
    }
  };

  const makePrediction = async (model, inputs) => {
    try {
      const result = await predictionService.predict(model, inputs);
      setPredictions((prev) => {
        const next = [result, ...prev];
        writeWorkspaceCache(user?.id, { predictions: next });
        return next;
      });
      addToast({
        type: 'success',
        title: 'Prediction Generated',
        message: `Result: ${result.prediction}`,
      });
      return result;
    } catch (err) {
      addToast({ type: 'error', title: 'Prediction Error', message: err.message });
      throw err;
    }
  };

  const makeBatchPrediction = async (model, file) => {
    try {
      const result = await predictionService.predictBatch(model, file);
      const historyEntry = {
        id: `pred-${String(result.id || Date.now()).slice(0, 8)}`,
        prediction_id: result.prediction_id || result.id,
        model_id: model.id,
        model_name: model.name,
        algorithm: model.algorithm,
        dataset_name: model.datasetName,
        timestamp: result.timestamp,
        prediction: `Batch (${result.total_rows} rows)`,
        confidence:
          result.summary?.avg_confidence != null ? result.summary.avg_confidence / 100 : null,
        latency: result.latency_ms,
        status: 'Success',
        has_batch_csv: Boolean(result.has_batch_csv),
        download_filename: result.download_filename,
      };
      setPredictions((prev) => {
        const next = [historyEntry, ...prev];
        writeWorkspaceCache(user?.id, { predictions: next });
        return next;
      });
      addToast({
        type: 'success',
        title: 'Batch Prediction Complete',
        message: `Scored ${result.total_rows} rows in ${result.latency_ms}.`,
      });
      return result;
    } catch (err) {
      addToast({ type: 'error', title: 'Batch Prediction Error', message: err.message });
      throw err;
    }
  };

  const deletePrediction = async (predictionId) => {
    try {
      await predictionService.deletePrediction(predictionId);
      setPredictions((prev) => {
        const next = prev.filter((p) => (p.prediction_id || p.id) !== predictionId && p.id !== predictionId);
        writeWorkspaceCache(user?.id, { predictions: next });
        return next;
      });
      addToast({ type: 'info', message: 'Prediction record and CSV deleted.' });
    } catch (err) {
      addToast({ type: 'error', title: 'Delete Failed', message: err.message || 'Failed to delete prediction.' });
      throw err;
    }
  };

  const resetToSampleData = () => {
    clearWorkspaceCache(user?.id);
    setDatasets([]);
    setSelectedDatasetId(null);
    setModels([]);
    setSelectedModelId(null);
    setTrainingHistory([]);
    setPredictions([]);
    setPreprocessingConfigs({});
    addToast({ type: 'info', message: 'Local cache cleared.' });
  };

  const clearAllCloudData = async () => {
    const result = await authService.clearWorkspaceData();
    clearWorkspaceCache(user?.id);
    setDatasets([]);
    setSelectedDatasetId(null);
    setModels([]);
    setSelectedModelId(null);
    setTrainingHistory([]);
    setPredictions([]);
    setPreprocessingConfigs({});
    return result;
  };

  const savePreprocessingConfig = useCallback(
    (datasetId, config) => {
      if (!datasetId) return;
      setPreprocessingConfigs((prev) => {
        const next = {
          ...prev,
          [datasetId]: { ...config, savedAt: new Date().toISOString() },
        };
        writeWorkspaceCache(user?.id, { preprocessingConfigs: next });
        return next;
      });
    },
    [user?.id]
  );

  const getPreprocessingConfig = useCallback(
    (datasetId) => (datasetId ? preprocessingConfigs[datasetId] || null : null),
    [preprocessingConfigs]
  );

  return (
    <DatasetContext.Provider
      value={{
        datasets,
        selectedDataset,
        selectedDatasetId,
        setSelectedDatasetId,
        models,
        selectedModel,
        selectedModelId,
        setSelectedModelId,
        trainingHistory,
        predictions,
        stats,
        isLoading,
        isSyncing,
        fetchError,
        refreshData,
        toasts,
        addToast,
        removeToast,
        addDataset,
        deleteDataset,
        trainModels,
        deleteModel,
        makePrediction,
        makeBatchPrediction,
        deletePrediction,
        preprocessingConfigs,
        savePreprocessingConfig,
        getPreprocessingConfig,
        resetToSampleData,
        clearAllCloudData,
      }}
    >
      {children}
    </DatasetContext.Provider>
  );
};

export const useDataset = () => {
  const context = useContext(DatasetContext);
  if (!context) {
    throw new Error('useDataset must be used within a DatasetProvider');
  }
  return context;
};

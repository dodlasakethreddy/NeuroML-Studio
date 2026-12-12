import api from './api';

export const predictionService = {
  // Make a prediction with an existing trained model
  predict: async (modelOrId, inputs) => {
    const modelId = typeof modelOrId === 'object' && modelOrId !== null ? modelOrId.id : modelOrId;
    const res = await api.post(`/predictions/${modelId}`, {
      inputs,
    });

    const predResult = res.predicted_result !== undefined ? res.predicted_result : res.prediction;
    const confidenceVal = typeof res.prediction_probability === 'number'
      ? res.prediction_probability
      : Array.isArray(res.prediction_probability) && res.prediction_probability.length > 0
      ? res.prediction_probability[0].value
      : 0.95;

    return {
      ...res,
      prediction_id: res.prediction_id || res.id,
      prediction: String(predResult),
      predicted_result: predResult,
      confidence: confidenceVal,
      probabilities: Array.isArray(res.prediction_probability) ? res.prediction_probability : [],
    };
  },

  // Bulk CSV batch prediction
  predictBatch: async (modelOrId, file) => {
    const modelId = typeof modelOrId === 'object' && modelOrId !== null ? modelOrId.id : modelOrId;
    const formData = new FormData();
    formData.append('file', file);
    return await api.post(`/predictions/${modelId}/batch`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  // Download a previously saved batch prediction CSV from Supabase Storage
  downloadBatchCsv: async (predictionId, filename) => {
    const blob = await api.get(`/predictions/batch/${predictionId}/download`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename || `${predictionId}_predictions.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  // Get previous predictions history
  getPredictionHistory: async () => {
    return await api.get('/predictions/history');
  },

  // Delete a prediction history record (and its batch CSV in Supabase Storage if present)
  deletePrediction: async (predictionId) => {
    return await api.delete(`/predictions/${predictionId}`);
  },
};

export default predictionService;

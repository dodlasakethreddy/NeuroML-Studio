import api from './api';

export const inferProblemType = (targetCol, totalRows = 0) => {
  if (!targetCol) return 'Classification';
  const colType = (targetCol.type || '').toLowerCase();
  const unique = Number(targetCol.unique ?? 0);
  const sample = targetCol.sample;

  if (colType === 'numeric' || colType === 'number' || colType === 'float' || colType === 'int') {
    const isNonIntegerFloat = typeof sample === 'number' && !Number.isInteger(sample);
    if (isNonIntegerFloat && unique > 10) return 'Regression';
    if (unique > 25 && (totalRows === 0 || unique / Math.max(totalRows, 1) > 0.05)) {
      return 'Regression';
    }
    if (totalRows > 0 && unique > totalRows * 0.5 && unique > 10) {
      return 'Regression';
    }
  }
  return 'Classification';
};

export const normalizeDataset = (d) => {
  if (!d) return null;
  const cols = d.columns_metadata || d.column_metadata || d.columnsList || [];
  const totalRows = d.total_rows ?? d.rows ?? 0;
  const defaultTarget = d.target || cols[cols.length - 1]?.name || '';
  const targetColMeta = cols.find((c) => c.name === defaultTarget) || cols[cols.length - 1];
  const inferredType = d.type || inferProblemType(targetColMeta, totalRows);

  return {
    ...d,
    id: d.id,
    name: d.dataset_name || d.name || 'Dataset.csv',
    dataset_name: d.dataset_name || d.name || 'Dataset.csv',
    rows: totalRows,
    total_rows: totalRows,
    columns: d.total_columns ?? d.columns ?? cols.length,
    total_columns: d.total_columns ?? d.columns ?? cols.length,
    columns_metadata: cols,
    column_metadata: cols,
    columnsList: cols,
    target: defaultTarget,
    type: inferredType,
    uploadDate: d.uploaded_at || d.uploadDate || new Date().toISOString(),
    uploaded_at: d.uploaded_at || d.uploadDate || new Date().toISOString(),
    status: 'Ready',
    previewRows: d.preview_rows || d.previewRows || [],
  };
};

export const datasetService = {
  // Upload CSV file with optional progress tracking
  uploadDataset: async (fileOrData, onUploadProgress) => {
    const file = fileOrData instanceof File ? fileOrData : fileOrData?.file;
    if (!file) {
      throw new Error('No valid CSV file found to upload.');
    }

    const formData = new FormData();
    formData.append('file', file);

    const res = await api.post('/datasets/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onUploadProgress && progressEvent.total) {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onUploadProgress(percentCompleted);
        }
      },
    });
    return normalizeDataset(res);
  },

  // Get all datasets for current user
  getAllDatasets: async () => {
    const res = await api.get('/datasets/');
    return Array.isArray(res) ? res.map(normalizeDataset) : [];
  },

  // Get single dataset by ID
  getDatasetById: async (datasetId) => {
    const res = await api.get(`/datasets/${datasetId}`);
    return normalizeDataset(res);
  },

  // Get preview rows (first 10-20 rows)
  getDatasetPreview: async (datasetId, limit = 20) => {
    return await api.get(`/datasets/${datasetId}/preview?limit=${limit}`);
  },

  // Get 25-per-page paginated, searchable, sortable rows up to maxRows (or all rows)
  getDatasetRows: async (
    datasetId,
    { page = 1, pageSize = 25, maxRows = 100, showAll = false, search = '', sortBy = '', sortOrder = 'asc', signal } = {}
  ) => {
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
    });
    if (showAll) {
      params.set('show_all', 'true');
    } else if (maxRows != null) {
      params.set('max_rows', String(maxRows));
    }
    if (search && search.trim()) params.set('search', search.trim());
    if (sortBy) {
      params.set('sort_by', sortBy);
      params.set('sort_order', sortOrder);
    }
    return await api.get(`/datasets/${datasetId}/rows?${params.toString()}`, {
      timeout: 120000,
      ...(signal ? { signal } : {}),
    });
  },

  // Get comprehensive dataset statistics
  getDatasetStatistics: async (datasetId) => {
    return await api.get(`/datasets/${datasetId}/statistics`);
  },

  // Get correlation matrix for numerical features
  getDatasetCorrelation: async (datasetId) => {
    return await api.get(`/datasets/${datasetId}/correlation`);
  },

  // Get distribution for a specific column
  getDatasetDistribution: async (datasetId, column) => {
    return await api.get(`/datasets/${datasetId}/distribution?column=${encodeURIComponent(column)}`);
  },

  // Get sampled (x, y) scatter points from full dataset
  getDatasetScatter: async (datasetId, xCol, yCol, sampleSize = 500) => {
    const params = new URLSearchParams({
      x_col: xCol,
      y_col: yCol,
      sample_size: String(sampleSize),
    });
    return await api.get(`/datasets/${datasetId}/scatter?${params.toString()}`);
  },

  // Get single column statistics
  getColumnStatistics: async (datasetId, column) => {
    return await api.get(`/datasets/${datasetId}/column-statistics?column=${encodeURIComponent(column)}`);
  },

  // Delete a dataset
  deleteDataset: async (datasetId) => {
    return await api.delete(`/datasets/${datasetId}`);
  },
};

export default datasetService;

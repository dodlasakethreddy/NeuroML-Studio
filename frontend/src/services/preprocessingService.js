import api from './api';

export const preprocessingService = {
  // Apply preprocessing configuration to a dataset
  applyPreprocessing: async (firstArg, secondArg) => {
    // Support both signatures: (datasetId, config) and (config, dataset)
    let datasetId;
    let config;

    if (typeof firstArg === 'string') {
      datasetId = firstArg;
      config = secondArg || {};
    } else if (typeof firstArg === 'object' && firstArg.id) {
      datasetId = firstArg.id;
      config = secondArg || {};
    } else {
      config = firstArg || {};
      datasetId = secondArg?.id || secondArg;
    }

    if (!datasetId) {
      throw new Error('Dataset ID is required to apply preprocessing.');
    }

    const testSplit =
      config.train_test_split ??
      (config.trainSplit !== undefined
        ? Number(((100 - config.trainSplit) / 100).toFixed(2))
        : 0.2);

    const res = await api.post(
      `/preprocessing/${datasetId}`,
      {
        target_column: config.target_column || config.target || null,
        missing_values: config.missing_values || config.missingValues || 'median',
        remove_duplicates:
          config.remove_duplicates !== undefined
            ? config.remove_duplicates
            : config.removeDuplicates !== undefined
              ? config.removeDuplicates
              : true,
        encoding: config.encoding || 'one_hot',
        scaling: config.scaling || 'standard',
        train_test_split: testSplit,
        selected_features: config.selected_features || config.selectedFeatures || null,
      },
      { timeout: 120000 }
    );

    const summary = res?.summary || {};
    return {
      ...res,
      summary: {
        ...summary,
        trainRows: summary.trainRows ?? summary.train_rows ?? 0,
        testRows: summary.testRows ?? summary.test_rows ?? 0,
        processedColumns: summary.processedColumns ?? summary.processed_columns ?? 0,
        originalRows: summary.originalRows ?? summary.original_rows ?? 0,
        remainingRows: summary.remainingRows ?? summary.remaining_rows ?? 0,
      },
    };
  },
};

export default preprocessingService;

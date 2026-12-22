import test from 'node:test';
import assert from 'node:assert/strict';
import { getErrorSolutionDetails } from '../src/utils/errorHelpers.js';
import { STARTER_DATASETS } from '../src/utils/starterDatasets.js';

test('getErrorSolutionDetails translates continuous-target classification error', () => {
  const details = getErrorSolutionDetails(
    "Target column 'price_usd' has 250 continuous numeric values out of 250 rows, which represents a Regression problem, not Classification.",
    { context: 'training', problemType: 'Classification' }
  );
  assert.equal(details.title, 'Regression Target Selected for Classification');
  assert.equal(details.quickAction?.targetType, 'Regression');
  assert.ok(details.solutions.length >= 2);
});

test('getErrorSolutionDetails handles batch CSV missing column error', () => {
  const details = getErrorSolutionDetails('Missing required feature columns: Amount', {
    context: 'prediction',
  });
  assert.equal(details.title, 'Missing Feature Columns in Input');
});

test('STARTER_DATASETS includes 5k, 6k, and 7k row defaults', () => {
  assert.ok(STARTER_DATASETS.length >= 3);
  assert.equal(STARTER_DATASETS[0].rows, 5000);
  assert.equal(STARTER_DATASETS[1].rows, 6000);
  assert.equal(STARTER_DATASETS[2].rows, 7000);
  const sampleCsv = STARTER_DATASETS[0].buildCsv();
  assert.equal(sampleCsv.split('\n').length, 5001);
});

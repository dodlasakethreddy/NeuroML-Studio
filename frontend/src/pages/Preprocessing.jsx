import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sliders,
  Database,
  CheckCircle2,
  RotateCcw,
  Play,
  ArrowRight,
  Split,
  Sparkles,
  Layers,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  Target,
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import PageHeader from '../components/layout/PageHeader';
import DatasetSelector from '../components/datasets/DatasetSelector';
import ColumnSelector from '../components/datasets/ColumnSelector';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import preprocessingService from '../services/preprocessingService';
import { useAuth } from '../context/AuthContext';

const ID_NAME_REGEX = /^(id|.*_id|.*id$|transaction_?id|card_?(num|number)|timestamp|date|datetime|uuid)$/i;

const detectIdLikeColumns = (columnsList = [], totalRows = 0, targetColumn = '') => {
  if (!Array.isArray(columnsList) || totalRows < 20) return [];
  return columnsList
    .filter((col) => {
      if (!col?.name || col.name === targetColumn) return false;
      const unique = Number(col.unique ?? 0);
      const ratio = unique / Math.max(totalRows, 1);
      const isCategorical = (col.type || '').toLowerCase() !== 'numeric';
      if (isCategorical && ratio >= 0.85) return true;
      if (ID_NAME_REGEX.test(col.name) && ratio >= 0.5) return true;
      return false;
    })
    .map((c) => c.name);
};

export const Preprocessing = () => {
  const navigate = useNavigate();
  const { demoMode } = useAuth();
  const {
    datasets,
    selectedDataset,
    setSelectedDatasetId,
    savePreprocessingConfig,
    getPreprocessingConfig,
    addToast,
  } = useDataset();

  // Preprocessing configuration state
  const [targetColumn, setTargetColumn] = useState('');
  const [selectedFeatures, setSelectedFeatures] = useState([]);
  const [missingStrategy, setMissingStrategy] = useState('median');
  const [removeDuplicates, setRemoveDuplicates] = useState(true);
  const [encodingMethod, setEncodingMethod] = useState('one_hot');
  const [scalingMethod, setScalingMethod] = useState('standard');
  const [splitRatio, setSplitRatio] = useState(80); // 80% train, 20% test

  const [isApplying, setIsApplying] = useState(false);
  const [transformationResult, setTransformationResult] = useState(null);

  useEffect(() => {
    if (!selectedDataset) return;
    const cols = selectedDataset.columnsList || [];
    const saved = getPreprocessingConfig(selectedDataset.id);
    const defaultTarget =
      (saved?.targetColumn && cols.some((c) => c.name === saved.targetColumn) && saved.targetColumn) ||
      selectedDataset.target ||
      cols[cols.length - 1]?.name ||
      '';
    setTargetColumn(defaultTarget);

    if (saved?.selectedFeatures?.length) {
      const validSaved = saved.selectedFeatures.filter(
        (name) => name !== defaultTarget && cols.some((c) => c.name === name)
      );
      setSelectedFeatures(validSaved);
    } else {
      setSelectedFeatures(cols.filter((c) => c.name !== defaultTarget).map((c) => c.name));
    }

    setMissingStrategy(saved?.missingValues || 'median');
    setRemoveDuplicates(saved?.removeDuplicates !== undefined ? saved.removeDuplicates : true);
    setEncodingMethod(saved?.encoding || 'one_hot');
    setScalingMethod(saved?.scaling || 'standard');
    setSplitRatio(saved?.trainSplit || 80);
    setTransformationResult(saved?.summary ? { summary: saved.summary } : null);
  }, [selectedDataset?.id]);

  const idLikeColumns = useMemo(
    () => detectIdLikeColumns(selectedDataset?.columnsList, selectedDataset?.rows || 0, targetColumn),
    [selectedDataset, targetColumn]
  );

  const selectedIdLikeColumns = useMemo(
    () => idLikeColumns.filter((name) => selectedFeatures.includes(name)),
    [idLikeColumns, selectedFeatures]
  );

  if (!selectedDataset) {
    return (
      <div className="text-center py-16 neu-card p-8 max-w-md mx-auto">
        <Sliders className="w-12 h-12 text-slate-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-white">No Dataset Selected</h3>
        <p className="text-xs text-slate-400 mt-1 mb-4">
          Select or upload a dataset before configuring preprocessing pipelines.
        </p>
        <Button variant="primary" onClick={() => navigate('/upload-dataset')}>
          Upload Dataset
        </Button>
      </div>
    );
  }

  const handleTargetChange = (newTarget) => {
    setTargetColumn(newTarget);
    const cols = selectedDataset.columnsList || [];
    setSelectedFeatures((prev) => {
      const withoutNew = prev.filter((c) => c !== newTarget);
      if (targetColumn && targetColumn !== newTarget && cols.some((c) => c.name === targetColumn)) {
        return withoutNew.includes(targetColumn) ? withoutNew : [...withoutNew, targetColumn];
      }
      return withoutNew;
    });
  };

  const handleExcludeIdColumns = () => {
    setSelectedFeatures((prev) => prev.filter((name) => !idLikeColumns.includes(name)));
    addToast({
      type: 'info',
      message: `Excluded ${selectedIdLikeColumns.length} high-cardinality ID/timestamp column(s).`,
    });
  };

  const handleApply = async () => {
    if (selectedFeatures.length === 0) {
      addToast({ type: 'error', message: 'Select at least one input feature to preprocess.' });
      return;
    }

    setIsApplying(true);
    try {
      const config = {
        targetColumn,
        selectedFeatures,
        missingValues: missingStrategy,
        removeDuplicates,
        encoding: encodingMethod,
        scaling: scalingMethod,
        trainSplit: splitRatio,
      };

      const result = await preprocessingService.applyPreprocessing(config, selectedDataset, demoMode);
      setTransformationResult(result);
      savePreprocessingConfig(selectedDataset.id, {
        ...config,
        summary: result?.summary || null,
      });
      addToast({
        type: 'success',
        title: 'Preprocessing Applied & Saved',
        message: 'Pipeline recipe saved and will be used automatically in Model Training.',
      });
    } catch (err) {
      addToast({ type: 'error', title: 'Preprocessing Error', message: err.message });
    } finally {
      setIsApplying(false);
    }
  };

  const handleReset = () => {
    const cols = selectedDataset.columnsList || [];
    const defaultTarget = selectedDataset.target || cols[cols.length - 1]?.name || '';
    setTargetColumn(defaultTarget);
    setSelectedFeatures(cols.filter((c) => c.name !== defaultTarget).map((c) => c.name));
    setMissingStrategy('median');
    setRemoveDuplicates(true);
    setEncodingMethod('one_hot');
    setScalingMethod('standard');
    setSplitRatio(80);
    setTransformationResult(null);
    addToast({ type: 'info', message: 'Preprocessing configuration reset to defaults.' });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#2E3F66]">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-extrabold tracking-tight text-white">Data Preprocessing</h2>
            <Badge variant="purple" size="sm">Pipeline Builder</Badge>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Impute missing values, encode categoricals, scale numerical features, and partition train/test sets.
          </p>
        </div>

        {/* Dataset Switcher */}
        <DatasetSelector
          datasets={datasets}
          selectedDataset={selectedDataset}
          onSelect={(id) => {
            setSelectedDatasetId(id);
            setTransformationResult(null);
          }}
        />
      </div>

      {/* Visual Pipeline Flow & 1-Click Presets */}
      <div className="neu-card p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { label: 'Raw CSV', val: `${selectedDataset.rows?.toLocaleString() || '—'} rows` },
            { label: 'Impute', val: missingStrategy },
            { label: 'Encode', val: encodingMethod === 'one_hot' ? 'One-Hot' : 'Label' },
            { label: 'Scale', val: scalingMethod },
            { label: 'Split', val: `${splitRatio}/${100 - splitRatio}` },
          ].map((node, idx, arr) => (
            <React.Fragment key={node.label}>
              <div className="px-2.5 py-1.5 rounded-lg bg-[#0D1323] border border-[#2E3F66] flex items-center gap-1.5">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">{node.label}:</span>
                <span className="font-mono font-bold text-purple-300">{node.val}</span>
              </div>
              {idx < arr.length - 1 && (
                <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0 hidden sm:inline" />
              )}
            </React.Fragment>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="text-[11px] font-semibold text-slate-400">Presets:</span>
          {[
            {
              label: 'Balanced Default',
              cfg: { missing: 'median', dedup: true, enc: 'one_hot', scale: 'standard', split: 80 },
            },
            {
              label: 'Tree-Friendly',
              cfg: { missing: 'median', dedup: true, enc: 'label', scale: 'none', split: 80 },
            },
            {
              label: 'Linear / SVM Ready',
              cfg: { missing: 'mean', dedup: true, enc: 'one_hot', scale: 'robust', split: 80 },
            },
          ].map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setMissingStrategy(p.cfg.missing);
                setRemoveDuplicates(p.cfg.dedup);
                setEncodingMethod(p.cfg.enc);
                setScalingMethod(p.cfg.scale);
                setSplitRatio(p.cfg.split);
                addToast({ type: 'info', message: `Applied "${p.label}" preprocessing preset.` });
              }}
              className="px-2.5 py-1 rounded-lg bg-[#10172A] hover:bg-purple-600/20 border border-[#334670] hover:border-purple-500/50 text-[11px] font-semibold text-slate-300 transition-colors"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Pipeline Configuration Steps */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          {/* Step 0: Target & Feature Selection + ID Column Guard */}
          <div className="neu-card p-5 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#2E3F66]">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-purple-400" />
                <div>
                  <h4 className="font-bold text-white text-sm">Target &amp; Feature Selection</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Pick the target column and exclude ID or timestamp columns before encoding.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400">Target:</span>
                <select
                  value={targetColumn}
                  onChange={(e) => handleTargetChange(e.target.value)}
                  className="neu-input py-1.5 px-2.5 text-xs font-semibold"
                >
                  {(selectedDataset.columnsList || []).map((col) => (
                    <option key={col.name} value={col.name}>
                      {col.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedIdLikeColumns.length > 0 && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-amber-300">
                      High-cardinality ID/Timestamp column(s) detected:
                    </span>{' '}
                    <span className="text-slate-300 font-mono">
                      {selectedIdLikeColumns.join(', ')}
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Unique identifiers usually add noise and slow down One-Hot Encoding.
                    </p>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={handleExcludeIdColumns}
                  className="shrink-0 border-amber-500/40 text-amber-300 hover:bg-amber-500/20"
                >
                  Exclude ID Columns ({selectedIdLikeColumns.length})
                </Button>
              </div>
            )}

            <ColumnSelector
              columns={selectedDataset.columnsList || []}
              selectedColumns={selectedFeatures}
              onSelectionChange={setSelectedFeatures}
              targetColumn={targetColumn}
            />
          </div>

          {/* Step 1: Missing Values Handling */}
          <div className="neu-card p-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#2E3F66]">
              <div>
                <h4 className="font-bold text-white text-sm">1. Missing Value Imputation</h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  How should missing/null cells be treated across numeric and categorical features?
                </p>
              </div>
              <Badge variant="amber" size="xs">
                {selectedDataset.missingValues || 0} Missing
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-4">
              {[
                { id: 'mean', label: 'Mean Imputation', desc: 'Replace nulls with arithmetic mean (Numeric only)' },
                { id: 'median', label: 'Median Imputation', desc: 'Replace with 50th percentile (Robust to outliers)' },
                { id: 'mode', label: 'Mode Imputation', desc: 'Replace with most frequent value' },
                { id: 'drop', label: 'Drop Missing Rows', desc: 'Remove any row containing null values' },
              ].map((opt) => (
                <label
                  key={opt.id}
                  onClick={() => setMissingStrategy(opt.id)}
                  className={`p-3 rounded-xl border text-xs cursor-pointer flex flex-col justify-between transition-all ${
                    missingStrategy === opt.id
                      ? 'bg-purple-950/40 border-purple-500 text-white ring-1 ring-purple-500/60'
                      : 'bg-[#10172A] border-[#334670] text-slate-300 hover:border-[#4B6194]'
                  }`}
                >
                  <div className="font-bold flex items-center justify-between mb-1">
                    <span>{opt.label}</span>
                    <input
                      type="radio"
                      name="missing"
                      checked={missingStrategy === opt.id}
                      onChange={() => setMissingStrategy(opt.id)}
                      className="accent-purple-600"
                    />
                  </div>
                  <span className="text-[11px] text-slate-400 leading-snug">{opt.desc}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Step 2: Duplicate Removal */}
          <div className="neu-card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-bold text-white text-sm">2. Duplicate Row Removal</h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Automatically identify and discard identical duplicate rows in dataset.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRemoveDuplicates(!removeDuplicates)}
                className={`w-12 h-6 rounded-full border transition-colors relative p-0.5 ${
                  removeDuplicates
                    ? 'bg-purple-600 border-purple-400/60'
                    : 'bg-[#10172A] border-[#374B75]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    removeDuplicates ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Step 3: Categorical Encoding */}
          <div className="neu-card p-5">
            <h4 className="font-bold text-white text-sm pb-1">3. Categorical Feature Encoding</h4>
            <p className="text-xs text-slate-400 mb-4">
              Convert text and nominal columns into numeric vectors.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { id: 'one_hot', name: 'One-Hot Encoding', desc: 'Create binary dummy columns for each category (Best for tree models & linear)' },
                { id: 'label', name: 'Label Encoding', desc: 'Assign 0, 1, 2... integer index to each unique string label' },
              ].map((enc) => (
                <div
                  key={enc.id}
                  onClick={() => setEncodingMethod(enc.id)}
                  className={`p-3.5 rounded-xl border cursor-pointer text-xs transition-all ${
                    encodingMethod === enc.id
                      ? 'bg-purple-950/40 border-purple-500 text-white ring-1 ring-purple-500/60'
                      : 'bg-[#10172A] border-[#334670] text-slate-300 hover:border-[#4B6194]'
                  }`}
                >
                  <div className="font-bold flex items-center justify-between mb-1">
                    <span>{enc.name}</span>
                    <input
                      type="radio"
                      name="encoding"
                      checked={encodingMethod === enc.id}
                      onChange={() => setEncodingMethod(enc.id)}
                      className="accent-purple-600"
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">{enc.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Step 4: Feature Scaling */}
          <div className="neu-card p-5">
            <h4 className="font-bold text-white text-sm pb-1">4. Feature Scaling & Normalization</h4>
            <p className="text-xs text-slate-400 mb-4">
              Standardize feature ranges to improve convergence in gradient-based & distance models (SVM, KNN).
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { id: 'standard', name: 'StandardScaler', formula: '(x - μ) / σ', desc: 'Mean = 0, Std = 1' },
                { id: 'minmax', name: 'MinMaxScaler', formula: '(x - min) / (max - min)', desc: 'Bounded in [0, 1]' },
                { id: 'robust', name: 'RobustScaler', formula: '(x - Q2) / IQR', desc: 'Resilient to outliers' },
              ].map((scaler) => (
                <div
                  key={scaler.id}
                  onClick={() => setScalingMethod(scaler.id)}
                  className={`p-3 rounded-xl border cursor-pointer text-xs transition-all ${
                    scalingMethod === scaler.id
                      ? 'bg-purple-950/40 border-purple-500 text-white ring-1 ring-purple-500/60'
                      : 'bg-[#10172A] border-[#334670] text-slate-300 hover:border-[#4B6194]'
                  }`}
                >
                  <div className="font-bold text-white mb-0.5">{scaler.name}</div>
                  <div className="text-[10px] font-mono text-purple-400 mb-1">{scaler.formula}</div>
                  <div className="text-[10px] text-slate-400">{scaler.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Step 5: Train / Test Split */}
          <div className="neu-card p-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#2E3F66]">
              <div>
                <h4 className="font-bold text-white text-sm">5. Train-Test Partitioning</h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Split the preprocessed dataset into training and validation sets.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono font-bold">
                <span className="text-purple-400">{splitRatio}% Train</span>
                <span className="text-slate-500">/</span>
                <span className="text-blue-400">{100 - splitRatio}% Test</span>
              </div>
            </div>

            <div className="pt-4 flex flex-col gap-3">
              <input
                type="range"
                min="50"
                max="90"
                step="5"
                value={splitRatio}
                onChange={(e) => setSplitRatio(Number(e.target.value))}
                className="w-full accent-purple-600 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>50/50</span>
                <span>70/30</span>
                <span className="text-purple-400 font-bold">80/20 (Recommended)</span>
                <span>90/10</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Pipeline Summary & Action Panel */}
        <div className="flex flex-col gap-5">
          <div className="neu-card p-5 flex flex-col gap-4 sticky top-20">
            <div className="flex items-center justify-between pb-3 border-b border-[#2E3F66]">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-purple-500/15 border border-purple-500/35 text-purple-400">
                  <Layers className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-white text-sm">Pipeline Recipe</h3>
              </div>
              <Badge variant={transformationResult ? 'green' : 'purple'} size="xs">
                {transformationResult ? 'Saved for Training' : '5 Operations'}
              </Badge>
            </div>

            {/* Pipeline Step List */}
            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-400 block text-[11px]">Target &amp; Features:</span>
                  <span className="font-semibold text-white">
                    {targetColumn || '—'} • {selectedFeatures.length} inputs
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-400 block text-[11px]">Imputation:</span>
                  <span className="font-semibold text-white capitalize">{missingStrategy} method</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-400 block text-[11px]">Duplicates:</span>
                  <span className="font-semibold text-white">
                    {removeDuplicates ? 'Drop exact duplicates' : 'Retain duplicates'}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-400 block text-[11px]">Encoding:</span>
                  <span className="font-semibold text-white">
                    {encodingMethod === 'one_hot' ? 'One-Hot (Dummy variables)' : 'Label Encoding (Ordinal)'}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-400 block text-[11px]">Feature Scaling:</span>
                  <span className="font-semibold text-white capitalize">{scalingMethod} Scaler</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-400 block text-[11px]">Partition Split:</span>
                  <span className="font-semibold text-purple-400">{splitRatio}% Train / {100 - splitRatio}% Test</span>
                </div>
              </div>
            </div>

            {/* Transformation Output Stats */}
            {transformationResult && (
              <div className="p-3.5 rounded-xl bg-purple-950/30 border border-purple-500/50 text-xs flex flex-col gap-2 mt-2">
                <span className="font-bold text-white text-xs flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Transformed Dataset Stats
                </span>
                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                  <div>
                    <span className="text-slate-400">Train Rows:</span>{' '}
                    <strong className="text-white">{transformationResult.summary.trainRows}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Test Rows:</span>{' '}
                    <strong className="text-white">{transformationResult.summary.testRows}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Processed Cols:</span>{' '}
                    <strong className="text-purple-300">{transformationResult.summary.processedColumns}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Status:</span>{' '}
                    <strong className="text-emerald-400">Ready</strong>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-3 border-t border-[#2E3F66] flex flex-col gap-2.5">
              <Button
                variant="primary"
                onClick={handleApply}
                isLoading={isApplying}
                leftIcon={Play}
              >
                Apply Preprocessing
              </Button>

              {transformationResult && (
                <Button
                  variant="success"
                  onClick={() => navigate('/model-training')}
                  rightIcon={ArrowRight}
                >
                  Proceed to Model Training
                </Button>
              )}

              <Button
                variant="secondary"
                size="sm"
                onClick={handleReset}
                leftIcon={RotateCcw}
              >
                Reset Configuration
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Preprocessing;

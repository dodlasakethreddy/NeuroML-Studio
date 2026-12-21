import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Cpu,
  Play,
  Settings,
  Sparkles,
  Wand2,
  CheckCircle2,
  Target,
  Layers,
  SlidersHorizontal,
  Scale,
  AlertTriangle,
  AlertCircle,
  Lightbulb,
  ArrowRight,
  LayoutGrid,
  Table as TableIcon,
  SlidersHorizontal as TuneIcon,
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import AlgorithmCard from '../components/models/AlgorithmCard';
import ColumnSelector from '../components/datasets/ColumnSelector';
import DatasetSelector from '../components/datasets/DatasetSelector';
import TrainingProgress from '../components/models/TrainingProgress';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import { ALGORITHMS } from '../utils/constants';
import { inferProblemType } from '../services/datasetService';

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

export const getTrainingErrorDetails = (rawMessage, problemType) => {
  const msg = String(rawMessage || 'Training failed. Please check your configuration and retry.');
  const lower = msg.toLowerCase();

  // 1. Stratified split / CV class count too low (e.g., "The least populated classes in y have only 1 member... Classes with too few members are: [4.0]")
  if (lower.includes('least populated class') || lower.includes('too few members') || lower.includes('cannot be less than 2')) {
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
      quickAction: problemType === 'Classification'
        ? { label: 'Switch to Regression', targetType: 'Regression' }
        : null,
      raw: msg,
    };
  }

  // 2. Single distinct class in target
  if (lower.includes('at least 2 distinct classes')) {
    return {
      title: 'Target Column Has Only One Class',
      summary: 'Classification requires at least 2 distinct target categories, but only 1 unique value remained after preprocessing.',
      solutions: [
        'Choose a target column that has at least 2 different labels.',
        'Check Preprocessing — "Drop Rows" on missing values may have removed all rows of the minority class. Try Median/Mode imputation instead.',
      ],
      quickAction: null,
      raw: msg,
    };
  }

  // 3. Non-numeric target in Regression
  if (lower.includes('could not convert string to float') || lower.includes('numeric target') || lower.includes('must be numeric')) {
    return {
      title: 'Non-Numeric Target Selected for Regression',
      summary: 'Regression predicts continuous numbers, but the selected target column contains text or categorical labels.',
      solutions: [
        'Switch Task Type to Classification if you want to predict categories or text labels.',
        'Clean any non-numeric text values from your target column before running Regression.',
      ],
      quickAction: problemType === 'Regression'
        ? { label: 'Switch to Classification', targetType: 'Classification' }
        : null,
      raw: msg,
    };
  }

  // 4. Empty dataset after preprocessing / missing values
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

  // 5. Generic fallback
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
};

const ModelTraining = () => {
  const navigate = useNavigate();
  const {
    datasets,
    selectedDataset,
    setSelectedDatasetId,
    setSelectedModelId,
    getPreprocessingConfig,
    trainModels,
    addToast,
  } = useDataset();

  const [problemType, setProblemType] = useState('Classification');
  const [targetColumn, setTargetColumn] = useState('');
  const [selectedFeatures, setSelectedFeatures] = useState([]);
  const [selectedAlgorithms, setSelectedAlgorithms] = useState([]);
  const [hyperparameters, setHyperparameters] = useState({});
  const [balanceClasses, setBalanceClasses] = useState(false);
  const [enableCv, setEnableCv] = useState(false);
  const [cvFolds, setCvFolds] = useState(5);
  const [autoTune, setAutoTune] = useState(false);
  const [algoViewMode, setAlgoViewMode] = useState('grid'); // 'grid' | 'table'
  const [activeParamModalAlgo, setActiveParamModalAlgo] = useState(null);

  const [isTraining, setIsTraining] = useState(false);
  const [trainingComplete, setTrainingComplete] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState(null);
  const [trainingLogs, setTrainingLogs] = useState([]);
  const [trainingError, setTrainingError] = useState(null);
  const [lastTrainedModels, setLastTrainedModels] = useState([]);
  const [lastLeaderboard, setLastLeaderboard] = useState([]);

  const buildDefaultHyperparams = (algos) => {
    const initial = {};
    algos.forEach((algo) => {
      initial[algo.id] = {};
      algo.params.forEach((p) => {
        initial[algo.id][p.id] = p.default;
      });
    });
    return initial;
  };

  const applyProblemType = (newType, selectAll = false) => {
    setProblemType(newType);
    const pool = newType === 'Classification' ? ALGORITHMS.classification : ALGORITHMS.regression;
    const chosen = selectAll ? pool : pool.slice(0, 3);
    setSelectedAlgorithms(chosen);
    setHyperparameters(buildDefaultHyperparams(pool));
  };

  const savedPreproc = selectedDataset ? getPreprocessingConfig(selectedDataset.id) : null;
  const activeTrainPct = savedPreproc?.trainSplit || 80;
  const activeTestSize = Number(((100 - activeTrainPct) / 100).toFixed(2));
  const activeMissingValues = savedPreproc?.missingValues || 'median';
  const activeRemoveDuplicates = savedPreproc?.removeDuplicates ?? false;
  const activeEncoding = savedPreproc?.encoding || 'one_hot';
  const activeScaling = savedPreproc?.scaling || 'standard';

  useEffect(() => {
    if (selectedDataset) {
      const cols = selectedDataset.columnsList || [];
      const preproc = getPreprocessingConfig(selectedDataset.id);
      const target =
        (preproc?.targetColumn && cols.some((c) => c.name === preproc.targetColumn) && preproc.targetColumn) ||
        selectedDataset.target ||
        cols[cols.length - 1]?.name ||
        'Target';
      setTargetColumn(target);

      const targetMeta = cols.find((c) => c.name === target);
      const type = targetMeta
        ? inferProblemType(targetMeta, selectedDataset.rows || 0)
        : selectedDataset.type || 'Classification';
      applyProblemType(type, false);

      if (preproc?.selectedFeatures?.length) {
        const validSaved = preproc.selectedFeatures.filter(
          (name) => name !== target && cols.some((c) => c.name === name)
        );
        setSelectedFeatures(validSaved);
      } else {
        const feats = cols.filter((c) => c.name !== target).map((c) => c.name);
        setSelectedFeatures(feats);
      }
      setTrainingError(null);
    }
  }, [selectedDataset?.id]);

  const idLikeColumns = useMemo(
    () => detectIdLikeColumns(selectedDataset?.columnsList, selectedDataset?.rows || 0, targetColumn),
    [selectedDataset, targetColumn]
  );

  const selectedIdLikeColumns = useMemo(
    () => idLikeColumns.filter((name) => selectedFeatures.includes(name)),
    [idLikeColumns, selectedFeatures]
  );

  const handleTargetChange = (newTarget) => {
    setTargetColumn(newTarget);
    if (selectedDataset?.columnsList) {
      const feats = selectedDataset.columnsList
        .filter((c) => c.name !== newTarget)
        .map((c) => c.name);
      setSelectedFeatures(feats);
      const targetMeta = selectedDataset.columnsList.find((c) => c.name === newTarget);
      if (targetMeta) {
        const inferred = inferProblemType(targetMeta, selectedDataset.rows || 0);
        if (inferred !== problemType) {
          applyProblemType(inferred, false);
          addToast({
            type: 'info',
            message: `Auto-switched Problem Type to ${inferred} for target "${newTarget}".`,
          });
        }
      }
    }
  };

  if (!selectedDataset) {
    return (
      <div className="text-center py-16 neu-card rounded-2xl border border-[#2E3F66] bg-[#131B2E]/90 p-8 max-w-md mx-auto">
        <Cpu className="w-12 h-12 text-purple-400 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-white">No Dataset Selected</h3>
        <p className="text-xs text-slate-400 mt-1 mb-5">
          Select or upload a CSV dataset to configure AutoML training pipelines.
        </p>
        <Button variant="primary" onClick={() => navigate('/upload-dataset')}>
          Upload Dataset
        </Button>
      </div>
    );
  }

  const currentAvailableAlgos =
    problemType === 'Classification' ? ALGORITHMS.classification : ALGORITHMS.regression;

  const isAllSelected = selectedAlgorithms.length === currentAvailableAlgos.length;

  const handleToggleAlgorithm = (algo) => {
    const isSelected = selectedAlgorithms.some((a) => a.id === algo.id);
    if (isSelected) {
      if (selectedAlgorithms.length === 1) {
        addToast({ type: 'warning', message: 'Select at least one algorithm to train.' });
        return;
      }
      setSelectedAlgorithms(selectedAlgorithms.filter((a) => a.id !== algo.id));
    } else {
      setSelectedAlgorithms([...selectedAlgorithms, algo]);
      setHyperparameters((prev) => ({
        ...prev,
        [algo.id]: algo.params.reduce((acc, p) => ({ ...acc, [p.id]: p.default }), {}),
      }));
    }
  };

  const handleSelectAllAlgos = () => {
    setSelectedAlgorithms(currentAvailableAlgos);
    setHyperparameters((prev) => ({
      ...buildDefaultHyperparams(currentAvailableAlgos),
      ...prev,
    }));
  };

  const handleSelectTopThree = () => {
    setSelectedAlgorithms(currentAvailableAlgos.slice(0, 3));
  };

  const runTrainingPipeline = async (algosOverride = null, saveTopKOverride = null) => {
    const algosToRun = algosOverride || selectedAlgorithms;
    const isAllAlgosRun = algosToRun.length === currentAvailableAlgos.length;
    const effectiveSaveTopK = saveTopKOverride ?? (isAllAlgosRun ? 1 : null);

    if (selectedFeatures.length === 0) {
      addToast({ type: 'error', message: 'Please select at least one input feature.' });
      return;
    }
    if (algosToRun.length === 0) {
      addToast({ type: 'error', message: 'Please select at least one algorithm.' });
      return;
    }

    if (algosOverride) {
      setSelectedAlgorithms(algosOverride);
    }

    setLastTrainedModels([]);
    setLastLeaderboard([]);
    setTrainingError(null);
    setIsTraining(true);
    setTrainingComplete(false);
    setTrainingProgress({ percent: 8, stage: 'Preparing training job...' });
    setTrainingLogs([
      `[INIT] Training pipeline started for dataset: ${selectedDataset.name}`,
      `[TASK] Mode: ${isAllAlgosRun ? 'AutoML Full Benchmark (Save Best #1)' : 'Custom Pipeline'} | ${problemType} | Target: ${targetColumn}`,
      `[PREPROC] Impute=${activeMissingValues}, Dedup=${activeRemoveDuplicates}, Encode=${activeEncoding}, Scale=${activeScaling}, Split=${activeTrainPct}/${100 - activeTrainPct}${problemType === 'Classification' && balanceClasses ? ' | Class Balancing=ON' : ''}`,
      `[VALIDATION] K-Fold CV=${enableCv ? `${cvFolds}-fold ON` : 'OFF'} | Auto-Tune (RandomizedSearchCV)=${autoTune ? 'ON' : 'OFF'}`,
      `[FEATURES] ${selectedFeatures.length} input columns selected`,
      `[QUEUE] Dispatching ${algosToRun.length} algorithms to worker${effectiveSaveTopK ? ` (evaluating all, persisting best #${effectiveSaveTopK})` : ''}...`,
    ]);

    try {
      const trained = await trainModels(
        {
          dataset: selectedDataset,
          problemType,
          target: targetColumn,
          features: selectedFeatures,
          algorithms: algosToRun,
          hyperparameters,
          testSize: activeTestSize,
          missingValues: activeMissingValues,
          removeDuplicates: activeRemoveDuplicates,
          encoding: activeEncoding,
          scaling: activeScaling,
          balanceClasses: problemType === 'Classification' ? balanceClasses : false,
          enableCv,
          cvFolds,
          autoTune,
          saveTopK: effectiveSaveTopK,
        },
        (progressEvent) => {
          setTrainingProgress(progressEvent);
          if (progressEvent.log) {
            setTrainingLogs((prev) => [...prev, progressEvent.log]);
          }
          if (Array.isArray(progressEvent.leaderboard)) {
            setLastLeaderboard(progressEvent.leaderboard);
          }
        }
      );

      setLastTrainedModels(Array.isArray(trained) ? trained : []);
      if (Array.isArray(trained?.leaderboard) && trained.leaderboard.length > 0) {
        setLastLeaderboard(trained.leaderboard);
      }
      setTrainingComplete(true);
      setTrainingLogs((prev) => [
        ...prev,
        `[FINISH] Evaluated ${algosToRun.length} algorithm(s); saved top ${trained?.length || 1} best model to PostgreSQL & Supabase Storage.`,
        `[READY] Feature importance & evaluation metrics computed.`,
      ]);
    } catch (err) {
      setTrainingLogs((prev) => [...prev, `[ERROR] Training interrupted: ${err.message}`]);
      setTrainingError(err.message || 'Training failed. Please check your configuration and retry.');
      setIsTraining(false);
    } finally {
      setIsTraining(false);
    }
  };

  const handleAutoMLTrainAll = () => {
    const allAlgos = currentAvailableAlgos;
    const defaults = { ...buildDefaultHyperparams(allAlgos), ...hyperparameters };
    setHyperparameters(defaults);
    runTrainingPipeline(allAlgos, 1);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Hero Header */}
      <div className="neu-card relative p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="absolute inset-0 overflow-hidden rounded-2xl pointer-events-none">
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-purple-600/10 rounded-full blur-3xl" />
        </div>
        <div className="relative z-10 min-w-0 flex-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-purple-500/10 border border-purple-500/25 text-[11px] font-semibold text-purple-300 mb-2.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AutoML &amp; Explainable Training Studio</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Model Training &amp; AutoML Benchmark
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Train custom models or run 1-Click AutoML across all {currentAvailableAlgos.length}{' '}
            {problemType.toLowerCase()} algorithms—evaluates all, saves only the #1 best model.
          </p>
        </div>

        <div className="relative z-20 flex flex-wrap sm:flex-nowrap items-center justify-end gap-3 shrink-0">
          {/* Dataset Switcher */}
          <DatasetSelector
            datasets={datasets}
            selectedDataset={selectedDataset}
            onSelect={setSelectedDatasetId}
          />

          {!isTraining && !trainingComplete && (
            <button
              type="button"
              onClick={handleAutoMLTrainAll}
              className="h-[48px] flex items-center gap-2.5 px-4 rounded-xl border border-purple-400/50 hover:border-purple-300 bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white text-xs font-bold shadow-lg shadow-purple-600/25 transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
              title={`Evaluate all ${currentAvailableAlgos.length} algorithms and save only the #1 best model`}
            >
              <div className="w-7 h-7 rounded-lg bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <Wand2 className="w-4 h-4" />
              </div>
              <div className="text-left leading-tight">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-purple-100/85">
                  Quick Training
                </div>
                <div className="text-xs font-bold text-white">
                  AutoML All {currentAvailableAlgos.length} (Best #1)
                </div>
              </div>
            </button>
          )}
        </div>
      </div>

      {/* Error & Solution Banner if last run failed */}
      {trainingError && !isTraining && !trainingComplete && (() => {
        const errInfo = getTrainingErrorDetails(trainingError, problemType);
        return (
          <div className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/35 shadow-sm space-y-3.5 text-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0 mt-0.5">
                  <AlertCircle className="w-4 h-4 text-rose-400" />
                </div>
                <div>
                  <div className="text-sm font-bold text-rose-300">{errInfo.title}</div>
                  <p className="text-slate-300 mt-1 leading-relaxed">{errInfo.summary}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTrainingError(null)}
                className="text-slate-400 hover:text-white text-xs font-semibold shrink-0 px-2 py-1 rounded-lg hover:bg-white/5 transition-colors"
              >
                Dismiss
              </button>
            </div>

            <div className="rounded-xl bg-slate-900/60 border border-slate-700/60 p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-400">
                <Lightbulb className="w-3.5 h-3.5" />
                <span>Recommended Solutions</span>
              </div>
              <ul className="space-y-1.5 text-slate-300 pl-1">
                {errInfo.solutions.map((sol, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{sol}</span>
                  </li>
                ))}
              </ul>
              {errInfo.quickAction && (
                <div className="pt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      applyProblemType(errInfo.quickAction.targetType);
                      setTrainingError(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold text-xs transition-colors shadow-sm"
                  >
                    <span>{errInfo.quickAction.label}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {errInfo.raw && (
              <details className="text-[11px] text-slate-400">
                <summary className="cursor-pointer hover:text-slate-200 font-medium">
                  Technical error details
                </summary>
                <pre className="mt-1.5 p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 overflow-x-auto whitespace-pre-wrap font-mono text-[11px] text-rose-300/90">
                  {errInfo.raw}
                </pre>
              </details>
            )}
          </div>
        );
      })()}

      {/* Training In Progress / Completion View */}
      {isTraining || trainingComplete ? (
        <TrainingProgress
          progress={trainingProgress}
          isFinished={trainingComplete}
          algorithms={selectedAlgorithms}
          logs={trainingLogs}
          trainedModels={lastTrainedModels}
          leaderboard={lastLeaderboard}
          problemType={problemType}
          onViewComparison={() => navigate('/model-comparison')}
          onUseModel={(model) => {
            setSelectedModelId(model.id);
            navigate('/predictions');
          }}
          onReset={() => {
            setIsTraining(false);
            setTrainingComplete(false);
            setTrainingLogs([]);
            setLastTrainedModels([]);
            setLastLeaderboard([]);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Configuration Column */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* Step 1 & 2 Combined: Task Type + Target Variable */}
            <div className="neu-card p-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#2E3F66] mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-purple-500/15 border border-purple-500/35 text-purple-400">
                    <Target className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-white text-sm">1. Task &amp; Target Variable</h3>
                </div>
                <Badge variant="purple" size="xs">
                  {problemType}
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Problem Type Selector */}
                <div className="grid grid-cols-2 gap-2.5">
                  {['Classification', 'Regression'].map((type) => {
                    const active = problemType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => applyProblemType(type, isAllSelected)}
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          active
                            ? 'bg-purple-600/15 border-purple-500 ring-1 ring-purple-500/40 text-white shadow-sm'
                            : 'bg-[#0D1323] border-[#334670] text-slate-300 hover:border-[#4B6194]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-bold">{type}</span>
                          {active && <CheckCircle2 className="w-3.5 h-3.5 text-purple-400" />}
                        </div>
                        <p className="text-[11px] text-slate-400 leading-snug">
                          {type === 'Classification'
                            ? 'Discrete labels & categories'
                            : 'Continuous numeric values'}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Target Column Dropdown */}
                <div className="flex flex-col justify-center bg-[#0D1323] border border-[#2E3F66] rounded-xl p-3.5">
                  <label className="text-[11px] font-semibold text-slate-400 mb-1.5">
                    Target Column (Y to predict)
                  </label>
                  <select
                    value={targetColumn}
                    onChange={(e) => handleTargetChange(e.target.value)}
                    className="neu-input w-full py-2 text-xs font-semibold"
                  >
                    {selectedDataset.columnsList?.map((col) => (
                      <option key={col.name} value={col.name}>
                        {col.name} ({col.type}
                        {col.unique ? ` • ${col.unique} unique` : ''})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {problemType === 'Classification' && (
                <div className="mt-4 p-3.5 rounded-xl bg-[#0D1323] border border-[#2E3F66] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Scale className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">Balance Imbalanced Classes</span>
                        <Badge variant="purple" size="xs">Fraud / Rare Events</Badge>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Applies <code className="text-purple-300">class_weight="balanced"</code> and XGBoost{' '}
                        <code className="text-purple-300">scale_pos_weight</code> to improve minority-class recall.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBalanceClasses((prev) => !prev)}
                    aria-pressed={balanceClasses}
                    className={`w-12 h-6 rounded-full border transition-colors relative p-0.5 shrink-0 ${
                      balanceClasses
                        ? 'bg-purple-600 border-purple-400/60'
                        : 'bg-slate-600/40 border-[#374B75]'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                        balanceClasses ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              )}

              {/* K-Fold Cross-Validation & Hyperparameter Auto-Tuning */}
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#0D1323] border border-[#2E3F66] flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">K-Fold Cross-Validation</span>
                        <Badge variant="blue" size="xs">Mean ± Std</Badge>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Evaluates stability across folds on the training split ({problemType === 'Classification' ? 'Stratified F1' : 'R²'}).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEnableCv((prev) => !prev)}
                      aria-pressed={enableCv}
                      className={`w-11 h-6 rounded-full border transition-colors relative p-0.5 shrink-0 ${
                        enableCv
                          ? 'bg-purple-600 border-purple-400/60'
                          : 'bg-slate-600/40 border-[#374B75]'
                      }`}
                    >
                      <div
                        className={`w-[18px] h-[18px] rounded-full bg-white shadow-sm transition-transform ${
                          enableCv ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#263554] text-[11px]">
                    <span className="text-slate-400 font-medium">Folds:</span>
                    <div className="flex items-center gap-1 bg-[#10172A] p-0.5 rounded-lg border border-[#334670]">
                      {[3, 5, 10].map((k) => (
                        <button
                          key={k}
                          type="button"
                          disabled={!enableCv && !autoTune}
                          onClick={() => setCvFolds(k)}
                          className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold transition-colors disabled:opacity-45 ${
                            cvFolds === k
                              ? 'bg-purple-600 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {k}-fold
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#0D1323] border border-[#2E3F66] flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">Auto-Tune Hyperparameters</span>
                        <Badge variant="green" size="xs">RandomizedSearch</Badge>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Searches up to 6 parameter combinations per algorithm via cross-validation before final fit.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAutoTune((prev) => !prev)}
                      aria-pressed={autoTune}
                      className={`w-11 h-6 rounded-full border transition-colors relative p-0.5 shrink-0 ${
                        autoTune
                          ? 'bg-purple-600 border-purple-400/60'
                          : 'bg-slate-600/40 border-[#374B75]'
                      }`}
                    >
                      <div
                        className={`w-[18px] h-[18px] rounded-full bg-white shadow-sm transition-transform ${
                          autoTune ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="pt-2 border-t border-[#263554] text-[10px] text-slate-400">
                    {autoTune
                      ? 'Active: may add a few seconds per model on larger datasets.'
                      : 'Optional: uses your selected defaults or manual Tune settings.'}
                  </div>
                </div>
              </div>
            </div>

            {/* Step 2: Feature Selection */}
            <div className="neu-card p-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#2E3F66] mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-sm">2. Input Features</h3>
                    <p className="text-[11px] text-slate-400">
                      Choose predictor columns; missing values &amp; categorical encoding run automatically inside the pipeline.
                    </p>
                  </div>
                </div>
                <Badge variant="blue" size="xs">
                  {selectedFeatures.length} Active
                </Badge>
              </div>

              {selectedIdLikeColumns.length > 0 && (
                <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-amber-300">
                        ID/Timestamp column(s) included:
                      </span>{' '}
                      <span className="text-slate-300 font-mono">
                        {selectedIdLikeColumns.join(', ')}
                      </span>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Excluding unique identifiers speeds up training and prevents overfitting.
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={() => {
                      setSelectedFeatures((prev) =>
                        prev.filter((name) => !idLikeColumns.includes(name))
                      );
                      addToast({
                        type: 'info',
                        message: `Excluded ${selectedIdLikeColumns.length} ID/timestamp column(s).`,
                      });
                    }}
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

            {/* Step 3: Algorithms & AutoML Benchmark */}
            <div className="neu-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#2E3F66] mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-400">
                    <Cpu className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-sm">
                      3. Algorithms &amp; AutoML Benchmark
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Select multiple models to compare head-to-head; AutoML All evaluates all and saves the #1 best model.
                    </p>
                  </div>
                </div>

                {/* Quick Mode Presets + Grid/Table Toggle */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 bg-[#10172A] p-1 rounded-xl border border-[#334670]">
                    <button
                      type="button"
                      onClick={handleSelectAllAlgos}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-all ${
                        isAllSelected
                          ? 'bg-purple-600 border-purple-400/50 text-white shadow-sm'
                          : 'border-transparent text-slate-300 hover:text-white hover:bg-[#18223B]/60'
                      }`}
                    >
                      AutoML All ({currentAvailableAlgos.length})
                    </button>
                    <button
                      type="button"
                      onClick={handleSelectTopThree}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-all ${
                        !isAllSelected && selectedAlgorithms.length === 3
                          ? 'bg-purple-600 border-purple-400/50 text-white shadow-sm'
                          : 'border-transparent text-slate-400 hover:text-white hover:bg-[#18223B]/60'
                      }`}
                    >
                      Top 3 Recommended
                    </button>
                  </div>

                  <div className="flex items-center gap-1 bg-[#10172A] p-1 rounded-xl border border-[#334670]">
                    <button
                      type="button"
                      onClick={() => setAlgoViewMode('grid')}
                      className={`p-1.5 rounded-lg border transition-colors ${
                        algoViewMode === 'grid'
                          ? 'bg-purple-600 border-purple-400/50 text-white shadow-sm'
                          : 'border-transparent text-slate-400 hover:text-white'
                      }`}
                      title="Grid View"
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAlgoViewMode('table')}
                      className={`p-1.5 rounded-lg border transition-colors ${
                        algoViewMode === 'table'
                          ? 'bg-purple-600 border-purple-400/50 text-white shadow-sm'
                          : 'border-transparent text-slate-400 hover:text-white'
                      }`}
                      title="Table View"
                    >
                      <TableIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {algoViewMode === 'grid' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {currentAvailableAlgos.map((algo) => (
                    <AlgorithmCard
                      key={algo.id}
                      algorithm={algo}
                      isSelected={selectedAlgorithms.some((a) => a.id === algo.id)}
                      onToggle={() => handleToggleAlgorithm(algo)}
                      onConfigure={() => setActiveParamModalAlgo(algo)}
                    />
                  ))}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#2E3F66] bg-[#0D1323]/60">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-[#10172A] border-b border-[#2E3F66] text-slate-400 uppercase text-[10px]">
                      <tr>
                        <th className="p-3">Select</th>
                        <th className="p-3">Algorithm</th>
                        <th className="p-3">Category</th>
                        <th className="p-3">Speed</th>
                        <th className="p-3">Accuracy Rating</th>
                        <th className="p-3 text-right">Tune</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#283758] text-slate-200">
                      {currentAvailableAlgos.map((algo) => {
                        const isSelected = selectedAlgorithms.some((a) => a.id === algo.id);
                        return (
                          <tr
                            key={algo.id}
                            onClick={() => handleToggleAlgorithm(algo)}
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'bg-purple-600/10' : 'hover:bg-[#18223B]/60'
                            }`}
                          >
                            <td className="p-3">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {}}
                                className="w-4 h-4 accent-purple-600 cursor-pointer"
                              />
                            </td>
                            <td className="p-3 font-semibold text-white">{algo.name}</td>
                            <td className="p-3 text-purple-300 font-medium">{algo.category}</td>
                            <td className="p-3 text-slate-300">{algo.speed}</td>
                            <td className="p-3 text-emerald-400 font-semibold">{algo.accuracyRating}</td>
                            <td className="p-3 text-right">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveParamModalAlgo(algo);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#10172A] hover:bg-purple-600/20 border border-[#334670] hover:border-purple-500/55 text-purple-300 text-[11px] font-semibold transition-colors"
                              >
                                <TuneIcon className="w-3 h-3" />
                                <span>Tune</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Right Sticky Pipeline Summary Rail */}
          <div className="lg:col-span-4 lg:sticky lg:top-6 flex flex-col gap-4">
            <div className="neu-card p-5 flex flex-col gap-4 shadow-xl">
              <div className="flex items-center justify-between pb-3 border-b border-[#2E3F66]">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-purple-500/15 border border-purple-500/35 text-purple-400">
                    <SlidersHorizontal className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-white">Pipeline Blueprint</h3>
                </div>
                {isAllSelected && <Badge variant="purple" size="xs">Save Best #1</Badge>}
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-[#263554]">
                  <span className="text-slate-400">Dataset</span>
                  <span className="font-semibold text-white truncate max-w-[170px]">
                    {selectedDataset.name}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-[#263554]">
                  <span className="text-slate-400">Dataset Shape</span>
                  <span className="font-mono text-slate-200">
                    {selectedDataset.rows?.toLocaleString() || '—'} × {selectedDataset.columns || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-[#263554]">
                  <span className="text-slate-400">Task &amp; Target</span>
                  <span className="font-semibold text-purple-300">
                    {problemType} → {targetColumn}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-[#263554]">
                  <span className="text-slate-400">Input Features</span>
                  <span className="font-mono font-bold text-blue-300">
                    {selectedFeatures.length} columns
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-[#263554]">
                  <span className="text-slate-400">Train / Test Split</span>
                  <span className="font-mono text-slate-200">
                    {activeTrainPct}% / {100 - activeTrainPct}%
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-[#263554]">
                  <span className="text-slate-400">Preprocessing Recipe</span>
                  <button
                    type="button"
                    onClick={() => navigate('/preprocessing')}
                    className="text-right font-semibold text-purple-300 hover:text-purple-200 underline-offset-2 hover:underline"
                    title="Customize preprocessing recipe"
                  >
                    {savedPreproc
                      ? `${activeMissingValues} • ${activeEncoding} • ${activeScaling}`
                      : 'Default (click to edit)'}
                  </button>
                </div>
                {problemType === 'Classification' && (
                  <div className="flex items-center justify-between py-1.5 border-b border-[#263554]">
                    <span className="text-slate-400">Class Balancing</span>
                    <span className={`font-semibold ${balanceClasses ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {balanceClasses ? 'Balanced Weights' : 'Off (Standard)'}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between py-1.5 border-b border-[#263554]">
                  <span className="text-slate-400">Cross-Validation</span>
                  <span className={`font-semibold ${enableCv ? 'text-blue-400' : 'text-slate-400'}`}>
                    {enableCv ? `${cvFolds}-Fold Stratified` : 'Single Holdout'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-[#263554]">
                  <span className="text-slate-400">Auto-Tuning</span>
                  <span className={`font-semibold ${autoTune ? 'text-purple-400' : 'text-slate-400'}`}>
                    {autoTune ? 'RandomizedSearchCV' : 'Manual / Defaults'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-slate-400">Explainability</span>
                  <span className="text-emerald-400 font-semibold">Feature Importance + ROC</span>
                </div>
              </div>

              {/* Selected Algorithms Chips */}
              <div className="rounded-xl bg-[#0D1323] border border-[#2E3F66] p-3">
                <div className="flex items-center justify-between text-[11px] mb-2">
                  <span className="text-slate-400 font-medium">Queued Algorithms</span>
                  <span className="font-bold text-purple-400">
                    {selectedAlgorithms.length} / {currentAvailableAlgos.length}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {selectedAlgorithms.map((a) => (
                    <span
                      key={a.id}
                      className="px-2 py-0.5 rounded-md bg-purple-500/15 border border-purple-500/40 text-purple-200 text-[10px] font-semibold"
                    >
                      {a.name}
                    </span>
                  ))}
                </div>
              </div>

              <Button
                variant="primary"
                size="lg"
                onClick={() => runTrainingPipeline()}
                leftIcon={isAllSelected ? Wand2 : Play}
                className="w-full shadow-glow-purple"
              >
                {isAllSelected
                  ? `Run AutoML (All ${selectedAlgorithms.length} → Save Best #1)`
                  : `Train ${selectedAlgorithms.length} ${selectedAlgorithms.length === 1 ? 'Model' : 'Models'}`}
              </Button>

              {!isAllSelected && (
                <button
                  type="button"
                  onClick={handleAutoMLTrainAll}
                  className="w-full py-2.5 px-4 rounded-xl border border-[#374B75] bg-[#10172A] hover:bg-[#18223B] hover:border-purple-400/60 text-xs font-semibold text-slate-200 flex items-center justify-center gap-2 transition-all"
                >
                  <Wand2 className="w-3.5 h-3.5 text-purple-400" />
                  <span>1-Click AutoML All {currentAvailableAlgos.length} (Save Best #1)</span>
                </button>
              )}
            </div>

            <div className="rounded-xl border border-[#2E3F66] bg-[#0D1323]/80 p-3.5 flex items-start gap-2.5 text-[11px] text-slate-400">
              <Settings className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
              <span>
                Trained Scikit-learn / XGBoost pipelines and preprocessing scalers are serialized together and saved privately in Supabase Storage.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Hyperparameter Modal */}
      {activeParamModalAlgo && (
        <Modal
          isOpen={!!activeParamModalAlgo}
          onClose={() => setActiveParamModalAlgo(null)}
          title={`Hyperparameters: ${activeParamModalAlgo.name}`}
          subtitle="Configure hyperparameters for this algorithm before training."
          footer={
            <Button variant="primary" size="sm" onClick={() => setActiveParamModalAlgo(null)}>
              Done
            </Button>
          }
        >
          <div className="space-y-4">
            {activeParamModalAlgo.params.map((param) => {
              const currentVal =
                hyperparameters[activeParamModalAlgo.id]?.[param.id] !== undefined
                  ? hyperparameters[activeParamModalAlgo.id][param.id]
                  : param.default;

              return (
                <div key={param.id} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-semibold text-slate-200">{param.label}</label>
                    <span className="font-mono text-purple-400 font-bold">{currentVal}</span>
                  </div>

                  {param.type === 'number' ? (
                    <input
                      type="number"
                      step={param.step || 1}
                      min={param.min}
                      max={param.max}
                      value={currentVal}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setHyperparameters((prev) => ({
                          ...prev,
                          [activeParamModalAlgo.id]: {
                            ...prev[activeParamModalAlgo.id],
                            [param.id]: val,
                          },
                        }));
                      }}
                      className="neu-input py-1.5 text-xs font-mono"
                    />
                  ) : (
                    <select
                      value={currentVal}
                      onChange={(e) => {
                        const val = e.target.value;
                        setHyperparameters((prev) => ({
                          ...prev,
                          [activeParamModalAlgo.id]: {
                            ...prev[activeParamModalAlgo.id],
                            [param.id]: val,
                          },
                        }));
                      }}
                      className="neu-input py-1.5 text-xs"
                    >
                      {param.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              );
            })}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ModelTraining;

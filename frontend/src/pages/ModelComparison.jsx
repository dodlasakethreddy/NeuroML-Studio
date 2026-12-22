import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Award,
  Zap,
  ArrowRight,
  Cpu,
  Clock,
  Sparkles,
  Filter,
  Trophy,
  Loader2,
  AlertTriangle,
  Download,
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import modelService from '../services/modelService';
import PageHeader from '../components/layout/PageHeader';
import PerformanceChart from '../components/charts/PerformanceChart';
import ConfusionMatrix from '../components/charts/ConfusionMatrix';
import FeatureImportanceChart from '../components/charts/FeatureImportanceChart';
import RocCurveChart from '../components/charts/RocCurveChart';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import { sortModelsByRank, formatAlgorithmName } from '../utils/formatters';

const jobLeaderboardCache = new Map();

export const ModelComparison = () => {
  const navigate = useNavigate();
  const { models, setSelectedModelId } = useDataset();

  const [activeType, setActiveType] = useState('Classification');
  const [datasetFilter, setDatasetFilter] = useState('all');
  const [selectedModelForInspection, setSelectedModelForInspection] = useState(null);
  const [runLeaderboard, setRunLeaderboard] = useState([]);
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(false);
  const [chartScope, setChartScope] = useState('auto'); // 'auto' | 'run' | 'saved'
  const [dedupeAlgos, setDedupeAlgos] = useState(false);
  const [decisionThreshold, setDecisionThreshold] = useState(0.5);

  const availableDatasets = useMemo(() => {
    const names = new Set(
      models.filter((m) => m.problemType === activeType).map((m) => m.datasetName || 'Dataset')
    );
    return Array.from(names);
  }, [models, activeType]);

  const relevantModels = models.filter((m) => {
    const matchesType = m.problemType === activeType;
    const matchesDataset = datasetFilter === 'all' || (m.datasetName || 'Dataset') === datasetFilter;
    return matchesType && matchesDataset;
  });

  const sortedModels = sortModelsByRank(relevantModels);

  const bestModel = sortedModels[0] || null;
  const currentInspectedModel =
    sortedModels.find((m) => m.id === selectedModelForInspection?.id) || bestModel;

  useEffect(() => {
    setDecisionThreshold(0.5);
  }, [currentInspectedModel?.id]);

  const thresholdPoints = Array.isArray(currentInspectedModel?.thresholdCurve)
    ? currentInspectedModel.thresholdCurve
    : [];
  const activeThresholdPoint = useMemo(() => {
    if (thresholdPoints.length === 0) return null;
    return thresholdPoints.reduce((best, curr) =>
      Math.abs(curr.threshold - decisionThreshold) < Math.abs(best.threshold - decisionThreshold)
        ? curr
        : best
    , thresholdPoints[0]);
  }, [thresholdPoints, decisionThreshold]);
  const defaultThresholdPoint = useMemo(() => {
    if (thresholdPoints.length === 0) return null;
    return thresholdPoints.reduce((best, curr) =>
      Math.abs(curr.threshold - 0.5) < Math.abs(best.threshold - 0.5) ? curr : best
    , thresholdPoints[0]);
  }, [thresholdPoints]);

  useEffect(() => {
    const jobId = currentInspectedModel?.trainingJobId;
    if (!jobId) {
      setRunLeaderboard([]);
      setIsLoadingLeaderboard(false);
      return;
    }
    const cached = jobLeaderboardCache.get(jobId);
    if (cached) {
      setRunLeaderboard(cached);
      setIsLoadingLeaderboard(false);
      return;
    }
    let cancelled = false;
    setIsLoadingLeaderboard(true);
    modelService
      .getJobStatus(jobId)
      .then((res) => {
        if (cancelled) return;
        const lb = Array.isArray(res?.leaderboard) ? res.leaderboard : [];
        jobLeaderboardCache.set(jobId, lb);
        setRunLeaderboard(lb);
      })
      .catch(() => {
        if (!cancelled) setRunLeaderboard([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingLeaderboard(false);
      });
    const handleExportLeaderboardCsv = () => {
    if (!displayedLeaderboardModels || displayedLeaderboardModels.length === 0) return;
    const isCls = activeType === 'Classification';
    const headers = isCls
      ? ['Rank', 'Algorithm', 'Dataset', 'Accuracy (%)', 'Precision (%)', 'Recall (%)', 'F1 Score (%)', 'ROC-AUC (%)', 'Duration']
      : ['Rank', 'Algorithm', 'Dataset', 'R2 Score', 'MAE', 'MSE', 'RMSE', 'Duration'];

    const esc = (v) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };

    const rows = displayedLeaderboardModels.map((m, idx) =>
      isCls
        ? [
            idx + 1,
            m.name || m.algorithm,
            m.datasetName || 'Dataset',
            m.accuracy ?? '',
            m.precision ?? '',
            m.recall ?? '',
            m.f1Score ?? '',
            m.rocAuc ?? '',
            m.duration || '',
          ]
        : [
            idx + 1,
            m.name || m.algorithm,
            m.datasetName || 'Dataset',
            m.r2Score ?? '',
            m.mae ?? '',
            m.mse ?? '',
            m.rmse ?? '',
            m.duration || '',
          ]
    );

    const csv = [headers.join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neuroml_${activeType.toLowerCase()}_leaderboard.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return () => {
      cancelled = true;
    };
  }, [currentInspectedModel?.trainingJobId]);

  const leaderboardChartModels = useMemo(() => {
    return runLeaderboard.map((entry) => ({
      algorithm: formatAlgorithmName(entry.algorithm || 'Model'),
      name: formatAlgorithmName(entry.algorithm || 'Model'),
      accuracy: entry.accuracy ?? 0,
      precision: entry.precision ?? 0,
      recall: entry.recall ?? 0,
      f1Score: entry.f1Score ?? entry.f1_score ?? 0,
      rocAuc: entry.roc_auc ?? entry.accuracy ?? 0,
      r2Score: entry.r2Score ?? entry.r2_score ?? 0,
      mae: entry.mae ?? 0,
      rmse: entry.rmse ?? 0,
      duration: entry.duration || '—',
    }));
  }, [runLeaderboard]);

  const displayedLeaderboardModels = useMemo(() => {
    if (!dedupeAlgos) return sortedModels;
    const seen = new Set();
    return sortedModels.filter((m) => {
      const key = `${m.algorithm}|${m.datasetName}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [sortedModels, dedupeAlgos]);

  const showImbalanceHint = useMemo(() => {
    if (activeType !== 'Classification' || !bestModel) return false;
    return Number(bestModel.accuracy || 0) >= 90 && bestModel.rocAuc != null && Number(bestModel.rocAuc) < 75;
  }, [activeType, bestModel]);

  const hasMultiRunLeaderboard = leaderboardChartModels.length > 1;
  const effectiveChartScope =
    chartScope === 'saved'
      ? 'saved'
      : hasMultiRunLeaderboard
        ? 'run'
        : 'saved';
  const chartModels =
    effectiveChartScope === 'run' && leaderboardChartModels.length > 0
      ? leaderboardChartModels
      : sortedModels;

  const handleUseForPrediction = (model) => {
    setSelectedModelId(model.id);
    navigate('/predictions');
  };

  const handleExportLeaderboardCsv = () => {
    if (!displayedLeaderboardModels || displayedLeaderboardModels.length === 0) return;
    const isCls = activeType === 'Classification';
    const headers = isCls
      ? ['Rank', 'Algorithm', 'Dataset', 'Accuracy (%)', 'Precision (%)', 'Recall (%)', 'F1 Score (%)', 'ROC-AUC (%)', 'Duration']
      : ['Rank', 'Algorithm', 'Dataset', 'R2 Score', 'MAE', 'MSE', 'RMSE', 'Duration'];

    const esc = (v) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };

    const rows = displayedLeaderboardModels.map((m, idx) =>
      isCls
        ? [
            idx + 1,
            m.name || m.algorithm,
            m.datasetName || 'Dataset',
            m.accuracy ?? '',
            m.precision ?? '',
            m.recall ?? '',
            m.f1Score ?? '',
            m.rocAuc ?? '',
            m.duration || '',
          ]
        : [
            idx + 1,
            m.name || m.algorithm,
            m.datasetName || 'Dataset',
            m.r2Score ?? '',
            m.mae ?? '',
            m.mse ?? '',
            m.rmse ?? '',
            m.duration || '',
          ]
    );

    const csv = [headers.join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neuroml_${activeType.toLowerCase()}_leaderboard.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <PageHeader
        title="Model Comparison & Explainability"
        subtitle="Compare algorithms head-to-head, inspect confusion matrices & residuals, and explore top feature drivers."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            {availableDatasets.length > 1 && (
              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={datasetFilter}
                  onChange={(e) => {
                    setDatasetFilter(e.target.value);
                    setSelectedModelForInspection(null);
                  }}
                  className="neu-input text-xs py-1.5 px-3 max-w-[190px] font-medium cursor-pointer"
                >
                  <option value="all">All Datasets</option>
                  {availableDatasets.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-1 bg-[#0D1323] p-1 rounded-xl border border-[#334670]">
              <button
                onClick={() => {
                  setActiveType('Classification');
                  setDatasetFilter('all');
                  setSelectedModelForInspection(null);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                  activeType === 'Classification'
                    ? 'bg-purple-600 border-purple-400/50 text-white shadow-lg shadow-purple-600/25'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                Classification
              </button>
              <button
                onClick={() => {
                  setActiveType('Regression');
                  setDatasetFilter('all');
                  setSelectedModelForInspection(null);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                  activeType === 'Regression'
                    ? 'bg-purple-600 border-purple-400/50 text-white shadow-lg shadow-purple-600/25'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                Regression
              </button>
            </div>
          </div>
        }
      />

      {sortedModels.length === 0 ? (
        <div className="text-center py-16 neu-card rounded-2xl border border-[#2E3F66] bg-[#131B2E]/90 p-8 max-w-md mx-auto">
          <BarChart3 className="w-12 h-12 text-slate-500 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white">No {activeType} Models Yet</h3>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            Run AutoML or train {activeType.toLowerCase()} models to compare performance and feature importance.
          </p>
          <Button variant="primary" leftIcon={Cpu} onClick={() => navigate('/model-training')}>
            Launch Training Studio
          </Button>
        </div>
      ) : (
        <>
          {/* Champion Model Highlight Banner */}
          {bestModel && (
            <div className="relative overflow-hidden rounded-2xl border border-purple-500/45 bg-gradient-to-r from-purple-950/35 via-[#131B2E] to-[#0D1323] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-xl">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-400 border border-amber-500/40 flex items-center justify-center shrink-0">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/40">
                      Top Performing Model
                    </span>
                    <span className="text-xs text-slate-400">• {bestModel.datasetName}</span>
                    <span className="text-xs text-slate-500 font-mono flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {bestModel.duration || '1.5s'}
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-white mt-1">{bestModel.name}</h3>
                  <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-300">
                    {activeType === 'Classification' ? (
                      <>
                        <span>
                          Precision: <strong className="text-blue-300">{bestModel.precision}%</strong>
                        </span>
                        <span>•</span>
                        <span>
                          F1 Score: <strong className="text-amber-300">{bestModel.f1Score}%</strong>
                        </span>
                        {bestModel.rocAuc != null && (
                          <>
                            <span>•</span>
                            <span>
                              ROC-AUC: <strong className="text-emerald-300">{bestModel.rocAuc}%</strong>
                            </span>
                          </>
                        )}
                      </>
                    ) : (
                      <>
                        <span>
                          MAE: <strong className="text-blue-300">{bestModel.mae}</strong>
                        </span>
                        <span>•</span>
                        <span>
                          RMSE: <strong className="text-rose-300">{bestModel.rmse}</strong>
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right">
                  <div className="text-[11px] text-slate-400 font-medium">
                    {activeType === 'Classification' ? 'Validation Accuracy' : 'R² Score'}
                  </div>
                  <div className="text-3xl font-extrabold text-purple-400 mt-0.5">
                    {activeType === 'Classification' ? `${bestModel.accuracy}%` : bestModel.r2Score}
                  </div>
                </div>

                <Button
                  variant="primary"
                  onClick={() => handleUseForPrediction(bestModel)}
                  rightIcon={Zap}
                >
                  Use for Prediction
                </Button>
              </div>
            </div>
          )}

          {/* Performance Comparison Chart */}
          <div className="neu-card rounded-2xl border border-[#2E3F66] bg-[#131B2E]/90 p-5">
            <div className="pb-3 border-b border-[#2E3F66] mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-purple-400" />
                <h3 className="font-bold text-white text-sm">Algorithm Performance Benchmark</h3>
              </div>
              <div className="flex items-center gap-2">
                {hasMultiRunLeaderboard && (
                  <div className="flex items-center gap-1 bg-[#0D1323] p-0.5 rounded-lg border border-[#334670] text-[11px]">
                    <button
                      type="button"
                      onClick={() => setChartScope('run')}
                      className={`px-2.5 py-1 rounded-md border font-semibold transition-colors ${
                        effectiveChartScope === 'run'
                          ? 'bg-purple-600 border-purple-400/50 text-white'
                          : 'border-transparent text-slate-400 hover:text-white'
                      }`}
                    >
                      AutoML Run ({leaderboardChartModels.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartScope('saved')}
                      className={`px-2.5 py-1 rounded-md border font-semibold transition-colors ${
                        effectiveChartScope === 'saved'
                          ? 'bg-purple-600 border-purple-400/50 text-white'
                          : 'border-transparent text-slate-400 hover:text-white'
                      }`}
                    >
                      Saved ({sortedModels.length})
                    </button>
                  </div>
                )}
                <Badge variant="purple" size="xs">
                  {chartModels.length} Models
                </Badge>
              </div>
            </div>

            <PerformanceChart models={chartModels} problemType={activeType} height={295} />

            {showImbalanceHint && (
              <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-slate-300 leading-relaxed">
                    <strong className="text-amber-300">Imbalanced Dataset Detected:</strong>{' '}
                    High accuracy ({bestModel.accuracy}%) vs. lower ROC-AUC ({bestModel.rocAuc}%) makes weighted bars look identical. Switch to{' '}
                    <strong>ROC-AUC</strong> or <strong>Zoom Scale</strong> above, enable <strong>Balance Imbalanced Classes</strong> when training, or lower the <strong>Decision Threshold</strong> below.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => navigate('/model-training')}
                  className="shrink-0 border-amber-500/45 text-amber-300 hover:bg-amber-500/15"
                >
                  Retrain Balanced
                </Button>
              </div>
            )}
          </div>

          {/* Metrics Leaderboard */}
          <div className="neu-card rounded-2xl border border-[#2E3F66] bg-[#131B2E]/90 overflow-hidden">
            <div className="p-4 border-b border-[#2E3F66] flex flex-wrap items-center justify-between gap-2 bg-[#0D1323]/60">
              <div>
                <h3 className="text-sm font-bold text-white">Metrics Leaderboard</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Click any row to inspect its confusion matrix, residuals, and feature importance below.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {sortedModels.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setDedupeAlgos((prev) => !prev)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                      dedupeAlgos
                        ? 'bg-purple-600 border-purple-400/50 text-white'
                        : 'bg-[#10172A] border-[#334670] text-slate-300 hover:border-purple-500/50'
                    }`}
                    title="Hide older duplicate runs of the same algorithm & dataset"
                  >
                    {dedupeAlgos ? 'Best per Algorithm' : 'All Saved Runs'}
                  </button>
                )}
                {displayedLeaderboardModels.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportLeaderboardCsv}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#10172A] border border-[#334670] hover:border-purple-500/50 text-slate-200 text-[11px] font-semibold transition-colors"
                    title="Download leaderboard as CSV"
                  >
                    <Download className="w-3 h-3 text-purple-400" />
                    <span>Export CSV</span>
                  </button>
                )}
                <Badge variant="blue" size="xs">
                  Click row to inspect
                </Badge>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-[#0D1323] border-b border-[#2E3F66] text-slate-400 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="p-3.5">Rank</th>
                    <th className="p-3.5">Algorithm</th>
                    <th className="p-3.5">Dataset</th>
                    {activeType === 'Classification' ? (
                      <>
                        <th className="p-3.5">Accuracy</th>
                        <th className="p-3.5">Precision</th>
                        <th className="p-3.5">Recall</th>
                        <th className="p-3.5">F1 Score</th>
                        <th className="p-3.5">ROC-AUC</th>
                      </>
                    ) : (
                      <>
                        <th className="p-3.5">R² Score</th>
                        <th className="p-3.5">MAE</th>
                        <th className="p-3.5">MSE</th>
                        <th className="p-3.5">RMSE</th>
                      </>
                    )}
                    <th className="p-3.5">Duration</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#283758] text-slate-200">
                  {displayedLeaderboardModels.map((m, idx) => {
                    const isSelected = currentInspectedModel?.id === m.id;
                    const handleExportLeaderboardCsv = () => {
    if (!displayedLeaderboardModels || displayedLeaderboardModels.length === 0) return;
    const isCls = activeType === 'Classification';
    const headers = isCls
      ? ['Rank', 'Algorithm', 'Dataset', 'Accuracy (%)', 'Precision (%)', 'Recall (%)', 'F1 Score (%)', 'ROC-AUC (%)', 'Duration']
      : ['Rank', 'Algorithm', 'Dataset', 'R2 Score', 'MAE', 'MSE', 'RMSE', 'Duration'];

    const esc = (v) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };

    const rows = displayedLeaderboardModels.map((m, idx) =>
      isCls
        ? [
            idx + 1,
            m.name || m.algorithm,
            m.datasetName || 'Dataset',
            m.accuracy ?? '',
            m.precision ?? '',
            m.recall ?? '',
            m.f1Score ?? '',
            m.rocAuc ?? '',
            m.duration || '',
          ]
        : [
            idx + 1,
            m.name || m.algorithm,
            m.datasetName || 'Dataset',
            m.r2Score ?? '',
            m.mae ?? '',
            m.mse ?? '',
            m.rmse ?? '',
            m.duration || '',
          ]
    );

    const csv = [headers.join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neuroml_${activeType.toLowerCase()}_leaderboard.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
                      <tr
                        key={m.id}
                        onClick={() => setSelectedModelForInspection(m)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-purple-950/35' : 'hover:bg-[#18223B]/60'
                        }`}
                      >
                        <td className="p-3.5 font-bold">
                          {idx === 0 ? (
                            <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/35 flex items-center justify-center text-xs">
                              1
                            </span>
                          ) : (
                            <span className="text-slate-400 font-mono pl-2">{idx + 1}</span>
                          )}
                        </td>
                        <td className="p-3.5 font-semibold text-white">
                          <div className="flex items-center gap-2">
                            <span>{m.algorithm}</span>
                            {idx === 0 && <Badge variant="amber" size="xs">Best</Badge>}
                          </div>
                        </td>
                        <td className="p-3.5 text-slate-400">{m.datasetName}</td>

                        {activeType === 'Classification' ? (
                          <>
                            <td className="p-3.5 font-bold text-purple-400">{m.accuracy}%</td>
                            <td className="p-3.5 text-blue-300">{m.precision}%</td>
                            <td className="p-3.5 text-emerald-300">{m.recall}%</td>
                            <td className="p-3.5 text-amber-300 font-semibold">{m.f1Score}%</td>
                            <td className="p-3.5 text-cyan-300 font-mono">
                              {m.rocAuc != null ? `${m.rocAuc}%` : '—'}
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="p-3.5 font-bold text-purple-400">{m.r2Score}</td>
                            <td className="p-3.5 text-blue-300">{m.mae}</td>
                            <td className="p-3.5 text-slate-300">{m.mse}</td>
                            <td className="p-3.5 text-rose-300">{m.rmse}</td>
                          </>
                        )}

                        <td className="p-3.5 text-slate-400 font-mono">{m.duration || '1.5s'}</td>
                        <td className="p-3.5 text-right">
                          <Button
                            variant="primary"
                            size="xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUseForPrediction(m);
                            }}
                          >
                            Predict
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Full AutoML Run Leaderboard (shows all evaluated candidates from Supabase JSON, even when save_top_k=1) */}
          {(isLoadingLeaderboard || runLeaderboard.length > 1) && (
            <div className="neu-card rounded-2xl border border-[#2E3F66] bg-[#131B2E]/90 overflow-hidden">
              <div className="p-4 border-b border-[#2E3F66] flex flex-wrap items-center justify-between gap-2 bg-[#0D1323]/60">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Full AutoML Run Benchmark ({currentInspectedModel?.datasetName})
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Complete candidate ranking archived during this training job (including models evaluated but not saved to keep storage lean).
                    </p>
                  </div>
                </div>
                {isLoadingLeaderboard ? (
                  <Loader2 className="w-4 h-4 text-purple-400 animate-spin" />
                ) : (
                  <Badge variant="purple" size="xs">
                    {runLeaderboard.length} Candidates Evaluated
                  </Badge>
                )}
              </div>

              {runLeaderboard.length > 1 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-[#0D1323] border-b border-[#2E3F66] text-slate-400 font-semibold uppercase text-[10px]">
                      <tr>
                        <th className="p-3">Rank</th>
                        <th className="p-3">Algorithm</th>
                        {activeType === 'Classification' ? (
                          <>
                            <th className="p-3">Accuracy</th>
                            <th className="p-3">F1 Score</th>
                            <th className="p-3">ROC-AUC</th>
                          </>
                        ) : (
                          <>
                            <th className="p-3">R² Score</th>
                            <th className="p-3">MAE</th>
                            <th className="p-3">RMSE</th>
                          </>
                        )}
                        <th className="p-3">Runtime</th>
                        <th className="p-3 text-right">Registry Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#283758] text-slate-200">
                      {runLeaderboard.map((entry, idx) => (
                        <tr key={`${entry.algorithm}-${idx}`} className="hover:bg-[#18223B]/50">
                          <td className="p-3 font-mono font-bold text-slate-400">#{idx + 1}</td>
                          <td className="p-3 font-semibold text-white">
                            {formatAlgorithmName(entry.algorithm || 'Model')}
                          </td>
                          {activeType === 'Classification' ? (
                            <>
                              <td className="p-3 font-mono text-purple-300 font-bold">
                                {entry.accuracy != null ? `${entry.accuracy}%` : '—'}
                              </td>
                              <td className="p-3 font-mono text-amber-300">
                                {(entry.f1Score ?? entry.f1_score) != null
                                  ? `${entry.f1Score ?? entry.f1_score}%`
                                  : '—'}
                              </td>
                              <td className="p-3 font-mono text-cyan-300">
                                {entry.roc_auc != null ? `${entry.roc_auc}%` : '—'}
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="p-3 font-mono text-purple-300 font-bold">
                                {(entry.r2Score ?? entry.r2_score) ?? '—'}
                              </td>
                              <td className="p-3 font-mono text-blue-300">{entry.mae ?? '—'}</td>
                              <td className="p-3 font-mono text-rose-300">{entry.rmse ?? '—'}</td>
                            </>
                          )}
                          <td className="p-3 font-mono text-slate-400">{entry.duration || '—'}</td>
                          <td className="p-3 text-right">
                            {entry.saved ? (
                              <Badge variant="green" size="xs">Saved Champion</Badge>
                            ) : (
                              <Badge variant="default" size="xs">Evaluated Only</Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Deep-Dive Inspection Section: Evaluation Matrix/Residuals + Feature Importance */}
          {currentInspectedModel && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Confusion Matrix or Residuals Table */}
              <div className="neu-card lg:col-span-6 rounded-2xl border border-[#2E3F66] bg-[#131B2E]/90 p-5 flex flex-col gap-4">
                <div className="pb-3 border-b border-[#2E3F66] flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-white text-sm">
                      Diagnostic Breakdown: {currentInspectedModel.algorithm}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {activeType === 'Classification'
                        ? 'Test-split prediction accuracy & error distribution'
                        : 'Sampled actual vs. predicted residual errors'}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => handleUseForPrediction(currentInspectedModel)}
                    rightIcon={ArrowRight}
                  >
                    Test Live
                  </Button>
                </div>

                {activeType === 'Classification' ? (
                  <div className="flex flex-col gap-4">
                    <ConfusionMatrix
                      data={
                        activeThresholdPoint
                          ? [
                              [activeThresholdPoint.tn, activeThresholdPoint.fp],
                              [activeThresholdPoint.fn, activeThresholdPoint.tp],
                            ]
                          : currentInspectedModel.confusionMatrix?.matrix
                      }
                      labels={currentInspectedModel.confusionMatrix?.labels}
                    />

                    {/* Interactive Decision Threshold Tuner (exact holdout curve) */}
                    {thresholdPoints.length >= 2 ? (
                      <div className="rounded-xl border border-[#2E3F66] bg-[#0D1323] p-4 flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="text-xs font-bold text-white">
                              Decision Threshold Tuner
                            </span>
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              Trade off false alarms (FP) vs. missed positives (FN) on the real holdout split.
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-purple-500/15 border border-purple-500/45 font-mono text-xs font-bold text-purple-300">
                            Threshold: {Number(activeThresholdPoint?.threshold ?? decisionThreshold).toFixed(2)}
                          </span>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <input
                            type="range"
                            min="0.05"
                            max="0.95"
                            step="0.05"
                            value={decisionThreshold}
                            onChange={(e) => setDecisionThreshold(Number(e.target.value))}
                            aria-label="Decision threshold"
                            className="w-full accent-purple-600 cursor-pointer"
                          />
                          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                            <button
                              type="button"
                              onClick={() => setDecisionThreshold(0.25)}
                              className={`px-2 py-0.5 rounded-md border font-semibold transition-colors ${
                                Math.abs(decisionThreshold - 0.25) < 0.01
                                  ? 'bg-purple-600 border-purple-400/50 text-white'
                                  : 'bg-[#10172A] border-[#334670] text-slate-300 hover:border-purple-500/50'
                              }`}
                            >
                              High Recall (0.25)
                            </button>
                            <button
                              type="button"
                              onClick={() => setDecisionThreshold(0.5)}
                              className={`px-2 py-0.5 rounded-md border font-semibold transition-colors ${
                                Math.abs(decisionThreshold - 0.5) < 0.01
                                  ? 'bg-purple-600 border-purple-400/50 text-white'
                                  : 'bg-[#10172A] border-[#334670] text-slate-300 hover:border-purple-500/50'
                              }`}
                            >
                              Balanced (0.50)
                            </button>
                            <button
                              type="button"
                              onClick={() => setDecisionThreshold(0.75)}
                              className={`px-2 py-0.5 rounded-md border font-semibold transition-colors ${
                                Math.abs(decisionThreshold - 0.75) < 0.01
                                  ? 'bg-purple-600 border-purple-400/50 text-white'
                                  : 'bg-[#10172A] border-[#334670] text-slate-300 hover:border-purple-500/50'
                              }`}
                            >
                              High Precision (0.75)
                            </button>
                          </div>
                        </div>

                        {activeThresholdPoint && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-center text-[11px]">
                            <div className="rounded-lg bg-[#10172A] border border-[#2E3F66] p-2">
                              <span className="text-[10px] text-slate-400 block">Pos. Precision</span>
                              <strong className="font-mono text-blue-300">
                                {activeThresholdPoint.precision}%
                              </strong>
                            </div>
                            <div className="rounded-lg bg-[#10172A] border border-[#2E3F66] p-2">
                              <span className="text-[10px] text-slate-400 block">Pos. Recall</span>
                              <strong className="font-mono text-emerald-400">
                                {activeThresholdPoint.recall}%
                              </strong>
                            </div>
                            <div className="rounded-lg bg-[#10172A] border border-[#2E3F66] p-2">
                              <span className="text-[10px] text-slate-400 block">Pos. F1</span>
                              <strong className="font-mono text-amber-300">
                                {activeThresholdPoint.f1Score}%
                              </strong>
                            </div>
                            <div className="rounded-lg bg-[#10172A] border border-[#2E3F66] p-2">
                              <span className="text-[10px] text-slate-400 block">FP / FN</span>
                              <strong className="font-mono text-rose-300">
                                {activeThresholdPoint.fp} / {activeThresholdPoint.fn}
                              </strong>
                            </div>
                          </div>
                        )}

                        {defaultThresholdPoint && activeThresholdPoint && Math.abs(activeThresholdPoint.threshold - 0.5) >= 0.05 && (
                          <p className="text-[10px] text-slate-400 font-mono">
                            vs 0.50 default: Recall {(activeThresholdPoint.recall - defaultThresholdPoint.recall >= 0 ? '+' : '')}
                            {(activeThresholdPoint.recall - defaultThresholdPoint.recall).toFixed(1)}% · Precision {(activeThresholdPoint.precision - defaultThresholdPoint.precision >= 0 ? '+' : '')}
                            {(activeThresholdPoint.precision - defaultThresholdPoint.precision).toFixed(1)}% · FN {activeThresholdPoint.fn - defaultThresholdPoint.fn >= 0 ? `+${activeThresholdPoint.fn - defaultThresholdPoint.fn}` : activeThresholdPoint.fn - defaultThresholdPoint.fn}
                          </p>
                        )}
                      </div>
                    ) : (
                      (currentInspectedModel.confusionMatrix?.labels?.length || 0) === 2 && (
                        <div className="rounded-xl border border-dashed border-[#374B75] bg-[#0D1323]/60 px-3.5 py-2.5 text-[11px] text-slate-400">
                          Retrain this binary model once to unlock the interactive Decision Threshold Slider computed from exact holdout probabilities.
                        </div>
                      )
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="bg-[#0D1323] border border-[#2E3F66] p-3 rounded-xl text-center">
                        <div className="text-[10px] text-slate-400">R² Score</div>
                        <div className="text-base font-bold text-purple-400 mt-0.5">
                          {currentInspectedModel.r2Score}
                        </div>
                      </div>
                      <div className="bg-[#0D1323] border border-[#2E3F66] p-3 rounded-xl text-center">
                        <div className="text-[10px] text-slate-400">MAE</div>
                        <div className="text-base font-bold text-blue-300 mt-0.5">
                          {currentInspectedModel.mae}
                        </div>
                      </div>
                      <div className="bg-[#0D1323] border border-[#2E3F66] p-3 rounded-xl text-center">
                        <div className="text-[10px] text-slate-400">RMSE</div>
                        <div className="text-base font-bold text-rose-300 mt-0.5">
                          {currentInspectedModel.rmse}
                        </div>
                      </div>
                    </div>

                    {Array.isArray(currentInspectedModel.metrics?.residuals) &&
                    currentInspectedModel.metrics.residuals.length > 0 ? (
                      <div className="rounded-xl border border-[#2E3F66] bg-[#0D1323] overflow-hidden">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#090E1A] border-b border-[#2E3F66] text-[10px] uppercase text-slate-400">
                            <tr>
                              <th className="p-2.5">Actual</th>
                              <th className="p-2.5">Predicted</th>
                              <th className="p-2.5 text-right">Residual</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#283758] font-mono">
                            {currentInspectedModel.metrics.residuals.slice(0, 6).map((r, idx) => (
                              <tr key={idx}>
                                <td className="p-2.5 text-slate-200">{r.actual}</td>
                                <td className="p-2.5 text-purple-300">{r.predicted}</td>
                                <td
                                  className={`p-2.5 text-right font-semibold ${
                                    Math.abs(r.residual) < (currentInspectedModel.mae || 1)
                                      ? 'text-emerald-400'
                                      : 'text-amber-400'
                                  }`}
                                >
                                  {r.residual > 0 ? `+${r.residual}` : r.residual}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 py-4 text-center">
                        Mean Squared Error: {currentInspectedModel.mse}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Right: Feature Importance (Explainable AI) */}
              <div className="neu-card lg:col-span-6 rounded-2xl border border-[#2E3F66] bg-[#131B2E]/90 p-5 flex flex-col gap-4">
                <div className="pb-3 border-b border-[#2E3F66] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    <h3 className="font-bold text-white text-sm">
                      Explainable AI: Feature Drivers
                    </h3>
                  </div>
                  <Badge variant="purple" size="xs">
                    {currentInspectedModel.features?.length || 0} Inputs
                  </Badge>
                </div>

                <FeatureImportanceChart
                  data={currentInspectedModel.featureImportance}
                  modelName={currentInspectedModel.algorithm}
                />
              </div>

              {activeType === 'Classification' &&
                Array.isArray(currentInspectedModel.rocCurve) &&
                currentInspectedModel.rocCurve.length >= 2 && (
                  <div className="neu-card lg:col-span-12 rounded-2xl border border-[#2E3F66] bg-[#131B2E]/90 p-5 flex flex-col gap-3">
                    <div className="pb-3 border-b border-[#2E3F66] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-emerald-400" />
                        <h3 className="font-bold text-white text-sm">
                          ROC Curve Diagnostics ({currentInspectedModel.algorithm})
                        </h3>
                      </div>
                      <Badge variant="green" size="xs">
                        AUC {currentInspectedModel.rocAuc ?? '—'}%
                      </Badge>
                    </div>
                    <RocCurveChart
                      data={currentInspectedModel.rocCurve}
                      rocAuc={currentInspectedModel.rocAuc}
                      modelName={currentInspectedModel.algorithm}
                    />
                  </div>
                )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ModelComparison;

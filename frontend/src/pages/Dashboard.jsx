import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Database,
  Cpu,
  Zap,
  Trophy,
  Upload,
  ArrowRight,
  TrendingUp,
  Sparkles,
  Award,
  BarChart3,
  Clock,
  CheckCircle2,
  Sliders,
  RefreshCw,
  HardDrive,
  Loader2,
  Filter,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDataset } from '../context/DatasetContext';
import { checkBackendHealth } from '../services/api';
import { parseCSVPreview } from '../utils/validators';
import { STARTER_DATASETS } from '../utils/starterDatasets';
import StatCard from '../components/common/StatCard';
import AccuracyChart from '../components/charts/AccuracyChart';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import { formatDate, sortModelsByRank } from '../utils/formatters';

const HERO_PILLS = [
  '17 ML Algorithms',
  '1-Click AutoML & XAI',
  '50k-Row Batch CSV',
  'Neon DB + Supabase',
];

export const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    stats,
    datasets,
    models,
    predictions,
    preprocessingConfigs,
    selectedDataset,
    setSelectedDatasetId,
    setSelectedModelId,
    addDataset,
    isSyncing,
    fetchError,
    refreshData,
  } = useDataset();

  const [datasetFilter, setDatasetFilter] = useState('all');
  const [chartType, setChartType] = useState('Classification');
  const [bottomTab, setBottomTab] = useState('datasets'); // 'datasets' | 'predictions'
  const [loadingStarterId, setLoadingStarterId] = useState(null);
  const [showAllStarters, setShowAllStarters] = useState(false);
  const [apiStatus, setApiStatus] = useState({ state: 'checking', latencyMs: null });

  const runHealthProbe = useCallback(async () => {
    setApiStatus((prev) => ({ ...prev, state: 'checking' }));
    const t0 = performance.now();
    const res = await checkBackendHealth(12000);
    const ms = Math.round(performance.now() - t0);
    setApiStatus({ state: res.online ? 'online' : 'offline', latencyMs: ms });
  }, []);

  useEffect(() => {
    runHealthProbe();
  }, [runHealthProbe]);

  // Global counts for StatCards and stepper
  const allClsModels = useMemo(
    () => sortModelsByRank(models.filter((m) => m.problemType === 'Classification')),
    [models]
  );
  const allRegModels = useMemo(
    () => sortModelsByRank(models.filter((m) => m.problemType === 'Regression')),
    [models]
  );
  const globalChampion = allClsModels[0] || allRegModels[0] || null;

  // Distinct datasets that have trained models (for apples-to-apples benchmarking)
  const modelDatasets = useMemo(() => {
    const names = new Set(models.map((m) => m.datasetName || 'Dataset'));
    return Array.from(names);
  }, [models]);

  const effectiveDatasetFilter =
    datasetFilter !== 'all' && modelDatasets.includes(datasetFilter) ? datasetFilter : 'all';

  // Scoped models for Top Models Performance Chart & Champion Spotlight
  const scopedModels = useMemo(() => {
    if (effectiveDatasetFilter === 'all') return models;
    return models.filter((m) => (m.datasetName || 'Dataset') === effectiveDatasetFilter);
  }, [models, effectiveDatasetFilter]);

  const clsModels = useMemo(
    () => sortModelsByRank(scopedModels.filter((m) => m.problemType === 'Classification')),
    [scopedModels]
  );
  const regModels = useMemo(
    () => sortModelsByRank(scopedModels.filter((m) => m.problemType === 'Regression')),
    [scopedModels]
  );

  const activeChartType =
    chartType === 'Classification' && clsModels.length === 0 && regModels.length > 0
      ? 'Regression'
      : chartType === 'Regression' && regModels.length === 0 && clsModels.length > 0
      ? 'Classification'
      : chartType;

  const rankedForChart = (activeChartType === 'Classification' ? clsModels : regModels).slice(0, 5);

  const chartData = rankedForChart.map((m, i) => {
    const colors = ['#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', '#06B6D4'];
    return {
      modelId: m.id,
      fullName: m.algorithm || m.name || 'Model',
      datasetName: m.datasetName || '',
      f1Score: m.f1Score ?? null,
      rocAuc: m.rocAuc ?? null,
      rmse: m.rmse ?? null,
      duration: m.duration || '',
      name: (m.algorithm || m.name || 'Model')
        .replace('Support Vector Machine (SVM)', 'SVM')
        .replace('K-Nearest Neighbors', 'KNN')
        .replace('Logistic Regression', 'Logistic Reg.')
        .replace('Gradient Boosting', 'Grad. Boost')
        .replace(' Regressor', ' Reg.'),
      value:
        activeChartType === 'Classification'
          ? Number(m.accuracy || 0)
          : Number(m.r2Score || 0),
      color: colors[i % colors.length],
    };
  });

  // Champion model scoped to selected dataset filter (and active chart task type when present)
  const championModel =
    (activeChartType === 'Classification' ? clsModels[0] : regModels[0]) ||
    clsModels[0] ||
    regModels[0] ||
    null;
  const championFeatures = (championModel?.featureImportance || []).slice(0, 3);

  const totalRowsAcrossDatasets = useMemo(
    () => datasets.reduce((acc, d) => acc + (Number(d.rows) || 0), 0),
    [datasets]
  );

  const configuredPreprocCount = Object.keys(preprocessingConfigs || {}).length;

  // 5-Step Guided Pipeline Progress
  const pipelineSteps = useMemo(() => {
    const rawSteps = [
      {
        id: 'upload',
        step: 1,
        label: 'Upload CSV',
        done: datasets.length > 0,
        meta: datasets.length > 0 ? `${datasets.length} uploaded` : 'Add dataset',
        path: '/upload-dataset',
        icon: Upload,
      },
      {
        id: 'explore',
        step: 2,
        label: 'Explore EDA',
        done: datasets.length > 0,
        meta: selectedDataset?.rows
          ? `${Number(selectedDataset.rows).toLocaleString()} × ${selectedDataset.columns || '—'}`
          : 'Inspect schema',
        path: '/data-explorer',
        icon: Sparkles,
      },
      {
        id: 'preprocess',
        step: 3,
        label: 'Preprocess',
        done: configuredPreprocCount > 0,
        meta:
          configuredPreprocCount > 0
            ? `${configuredPreprocCount} recipe${configuredPreprocCount > 1 ? 's' : ''}`
            : 'Impute & scale',
        path: '/preprocessing',
        icon: Sliders,
      },
      {
        id: 'train',
        step: 4,
        label: 'AutoML Train',
        done: models.length > 0,
        meta: models.length > 0 ? `${models.length} saved` : '17 algorithms',
        path: '/model-training',
        icon: Cpu,
      },
      {
        id: 'predict',
        step: 5,
        label: 'Predict',
        done: predictions.length > 0,
        meta: predictions.length > 0 ? `${predictions.length} runs` : 'Live & batch',
        path: '/predictions',
        icon: Zap,
      },
    ];

    const firstPendingIdx = rawSteps.findIndex((s) => !s.done);
    return rawSteps.map((s, idx) => ({
      ...s,
      isCurrent: idx === firstPendingIdx,
    }));
  }, [datasets.length, selectedDataset, configuredPreprocCount, models.length, predictions.length]);

  const completedStepsCount = pipelineSteps.filter((s) => s.done).length;

  // Recent records
  const recentDatasets = datasets.slice(0, 4);
  const recentPredictions = predictions.slice(0, 5);

  // Chronologically sorted clickable recent activity
  const recentActivities = useMemo(() => {
    const events = [
      ...datasets.map((ds) => ({
        id: `ds-${ds.id}`,
        title: `Dataset "${ds.name}" uploaded`,
        subtitle: `${(ds.rows || 0).toLocaleString()} rows • ${ds.columns || 0} cols`,
        rawTime: ds.uploadDate || ds.uploaded_at,
        time: formatDate(ds.uploadDate || ds.uploaded_at),
        color: '#8B5CF6',
        icon: Upload,
        onClick: () => {
          setSelectedDatasetId(ds.id);
          navigate('/data-explorer');
        },
      })),
      ...models.map((m) => ({
        id: `mod-${m.id}`,
        title: `${m.name} trained`,
        subtitle:
          m.problemType === 'Classification'
            ? `${m.accuracy}% Acc • ${m.datasetName}`
            : `R² ${m.r2Score} • ${m.datasetName}`,
        rawTime: m.createdDate || m.trainingDate,
        time: formatDate(m.createdDate || m.trainingDate),
        color: '#10B981',
        icon: Cpu,
        onClick: () => {
          setSelectedModelId(m.id);
          navigate('/model-comparison');
        },
      })),
      ...predictions.map((p, idx) => ({
        id: `pred-${p.id || idx}`,
        title: `Predicted "${p.predicted_result ?? p.prediction ?? 'Result'}"`,
        subtitle: p.modelName || p.model_name || p.algorithm || 'Live Inference',
        rawTime: p.created_at || p.timestamp,
        time: formatDate(p.created_at || p.timestamp),
        color: '#3B82F6',
        icon: Zap,
        onClick: () => navigate('/predictions'),
      })),
    ];

    return events
      .sort((a, b) => {
        const ta = new Date(a.rawTime || 0).getTime() || 0;
        const tb = new Date(b.rawTime || 0).getTime() || 0;
        return tb - ta;
      })
      .slice(0, 5);
  }, [datasets, models, predictions, navigate, setSelectedDatasetId, setSelectedModelId]);

  const displayName = user?.name || user?.username || 'Engineer';

  // Smart Next Recommended Step
  const nextRecommendation = useMemo(() => {
    if (datasets.length === 0) {
      return {
        label: 'Upload your first CSV dataset to unlock EDA, AutoML, and predictions.',
        cta: 'Upload Dataset',
        icon: Upload,
        action: () => navigate('/upload-dataset'),
      };
    }
    if (models.length === 0) {
      return {
        label: `Dataset "${selectedDataset?.name || datasets[0]?.name}" is ready — run 1-Click AutoML to benchmark algorithms.`,
        cta: 'Run AutoML Training',
        icon: Cpu,
        action: () => navigate('/model-training'),
      };
    }
    if (predictions.length === 0 && globalChampion) {
      return {
        label: `${globalChampion.name} is leading — test live predictions or inspect feature drivers.`,
        cta: 'Predict with Best Model',
        icon: Zap,
        action: () => {
          setSelectedModelId(globalChampion.id);
          navigate('/predictions');
        },
      };
    }
    return {
      label: `Active workspace with ${datasets.length} datasets, ${models.length} trained models, and ${predictions.length} predictions.`,
      cta: 'Train New Pipeline',
      icon: Cpu,
      action: () => navigate('/model-training'),
    };
  }, [datasets, models, predictions, selectedDataset, globalChampion, navigate, setSelectedModelId]);

  const NextActionIcon = nextRecommendation.icon;

  // Dynamic 4th StatCard (Accuracy if any classification models exist, else R2 Score)
  const bestScoreTitle =
    allClsModels.length === 0 && allRegModels.length > 0 ? 'Best R² Score' : 'Best Accuracy';
  const bestScoreValue =
    allClsModels.length === 0 && allRegModels.length > 0
      ? String(allRegModels[0]?.r2Score ?? '0.0')
      : stats.bestAccuracy || '0.0%';

  const handleLoadStarter = async (starter) => {
    setLoadingStarterId(starter.id);
    try {
      const csvText = starter.buildCsv();
      const file = new File([csvText], starter.filename, { type: 'text/csv' });
      const parsed = parseCSVPreview(csvText, 10);
      const saved = await addDataset({
        file,
        name: starter.filename,
        type: starter.problemType,
        fileSize: `${(file.size / 1024).toFixed(1)} KB`,
        totalRows: parsed.totalRows || starter.rows,
        totalColumns: parsed.totalColumns || starter.cols,
        columnsList: parsed.columnsList || [],
        previewRows: parsed.previewRows || [],
        missingValues: 0,
        duplicates: 0,
      });
      if (saved?.id) {
        setSelectedDatasetId(saved.id);
      }
    } catch (err) {
      console.error('Failed to load starter dataset:', err);
    } finally {
      setLoadingStarterId(null);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* 1. Futuristic 3D Hero Banner */}
      <div className="hero-dark-banner relative rounded-2xl overflow-hidden border border-[#2E3F66] ring-1 ring-white/5 bg-[#090E1A] min-h-[225px] flex items-center p-6 md:p-8 shadow-2xl">
        {/* Right-aligned 3D AI Brain & CPU Artwork */}
        <img
          src="/hero-brain.jpg"
          alt="NeuroML Studio 3D Neural Core"
          className="hidden sm:block absolute inset-y-0 right-0 h-full w-full md:w-[70%] object-cover object-center pointer-events-none select-none opacity-95"
        />
        {/* Smooth Left-to-Right Fade Overlay for Crisp Text Readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#090E1A] via-[#090E1A]/90 md:via-[#090E1A]/55 to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090E1A]/60 via-transparent to-transparent pointer-events-none" />

        <div className="relative z-10 max-w-xl">
          <div className="text-[11px] font-bold tracking-[0.22em] uppercase text-purple-400">
            BUILD &bull; TRAIN &bull; DEPLOY
          </div>

          <h2 className="font-display text-2xl sm:text-4xl font-bold text-white tracking-tight leading-tight mt-2">
            Welcome to{' '}
            <span className="bg-gradient-to-r from-purple-400 via-indigo-400 to-cyan-400 bg-clip-text text-transparent">
              NeuroML Studio
            </span>
          </h2>

          <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
            Your End-to-End No-Code AutoML &amp; MLOps Platform
          </p>

          <p className="text-[11px] text-slate-400 mt-1.5">
            Signed in as <span className="text-slate-200 font-semibold">{displayName}</span> &bull;{' '}
            {nextRecommendation.label}
          </p>

          {/* Compact Capability Pills */}
          <div className="flex flex-wrap items-center gap-1.5 mt-3.5">
            {HERO_PILLS.map((pill) => (
              <span
                key={pill}
                className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/15 text-[10px] font-semibold text-slate-200 backdrop-blur-sm"
              >
                {pill}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-5">
            <button
              type="button"
              onClick={() => navigate('/upload-dataset')}
              className="group relative overflow-hidden inline-flex items-center gap-2.5 h-11 pl-2.5 pr-4 rounded-xl border border-purple-300/45 hover:border-purple-200/70 bg-gradient-to-r from-purple-600 via-violet-600 to-blue-600 hover:from-purple-500 hover:via-violet-500 hover:to-blue-500 text-white font-semibold text-xs tracking-wide transition-all duration-200 shadow-[0_10px_28px_-8px_rgba(124,58,237,0.65),inset_0_1px_0_rgba(255,255,255,0.28)] hover:shadow-[0_14px_34px_-8px_rgba(124,58,237,0.8),inset_0_1px_0_rgba(255,255,255,0.35)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-purple-400/60 focus:ring-offset-2 focus:ring-offset-[#090E1A]"
            >
              <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
              <span className="relative z-10 w-6 h-6 rounded-lg bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5 text-white" />
              </span>
              <span className="relative z-10">Start New Project</span>
              <ArrowRight className="relative z-10 w-3.5 h-3.5 text-white/85 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={nextRecommendation.action}
              className="group inline-flex items-center gap-2.5 h-11 pl-2.5 pr-4 rounded-xl bg-[#0D1323]/80 hover:bg-[#16213A]/95 text-slate-100 border border-[#3B507E] hover:border-purple-400/80 font-semibold text-xs tracking-wide transition-all duration-200 backdrop-blur-md shadow-[0_8px_24px_-10px_rgba(2,6,23,0.7),inset_0_1px_0_rgba(255,255,255,0.08)] hover:shadow-[0_12px_28px_-10px_rgba(139,92,246,0.45),inset_0_1px_0_rgba(255,255,255,0.14)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-purple-400/50 focus:ring-offset-2 focus:ring-offset-[#090E1A]"
            >
              <span className="w-6 h-6 rounded-lg bg-purple-500/15 border border-purple-400/35 flex items-center justify-center shrink-0 group-hover:bg-purple-500/25 group-hover:border-purple-300/55 transition-colors">
                <NextActionIcon className="w-3.5 h-3.5 text-purple-300" />
              </span>
              <span>{nextRecommendation.cta}</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-purple-300 transition-all duration-200 group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Live Backend & Cloud Status Strip */}
      <div className="neu-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-[11px]">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-semibold ${
              apiStatus.state === 'online'
                ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-400'
                : apiStatus.state === 'checking'
                ? 'bg-amber-500/10 border-amber-500/35 text-amber-400'
                : 'bg-rose-500/10 border-rose-500/35 text-rose-400'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                apiStatus.state === 'online'
                  ? 'bg-emerald-400'
                  : apiStatus.state === 'checking'
                  ? 'bg-amber-400 animate-pulse'
                  : 'bg-rose-400'
              }`}
            />
            <span>
              {apiStatus.state === 'online'
                ? `API Online • ${apiStatus.latencyMs}ms`
                : apiStatus.state === 'checking'
                ? 'Checking API...'
                : 'API Sleeping / Offline'}
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0D1323] border border-[#2E3F66] text-slate-300 font-medium">
            <Database className="w-3 h-3 text-purple-400" />
            <span>Neon PostgreSQL</span>
          </span>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0D1323] border border-[#2E3F66] text-slate-300 font-medium">
            <HardDrive className="w-3 h-3 text-emerald-400" />
            <span>Supabase Storage</span>
          </span>

          {fetchError && (
            <span className="text-amber-400 font-semibold">Sync warning — retry to refresh</span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={runHealthProbe}
            disabled={apiStatus.state === 'checking'}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0D1323] hover:bg-[#18223B] border border-[#334670] hover:border-purple-500/50 text-slate-300 font-semibold transition-colors disabled:opacity-50"
            title="Ping FastAPI backend health endpoint"
          >
            <RefreshCw className={`w-3 h-3 ${apiStatus.state === 'checking' ? 'animate-spin' : ''}`} />
            <span>Ping</span>
          </button>
          <button
            type="button"
            onClick={() => refreshData({ silent: true })}
            disabled={isSyncing}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0D1323] hover:bg-[#18223B] border border-[#334670] hover:border-purple-500/50 text-slate-300 font-semibold transition-colors disabled:opacity-50"
            title="Refresh workspace metadata"
          >
            <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin text-purple-400' : ''}`} />
            <span>{isSyncing ? 'Syncing...' : 'Sync'}</span>
          </button>
        </div>
      </div>

      {/* 3. Interactive 5-Step Pipeline Progress Strip */}
      <div className="neu-card p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-white">ML Workflow Pipeline</span>
            <Badge variant={completedStepsCount === 5 ? 'green' : 'purple'} size="xs">
              {completedStepsCount} / 5 Complete
            </Badge>
          </div>
          <span className="hidden sm:inline text-[11px] text-slate-400">
            Click any stage to jump directly into that workspace
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {pipelineSteps.map((s) => {
            const StepIcon = s.icon;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => navigate(s.path)}
                className={`group p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                  s.done
                    ? 'bg-emerald-950/20 border-emerald-500/40 hover:border-emerald-400/70'
                    : s.isCurrent
                    ? 'bg-purple-600/15 border-purple-500/60 hover:border-purple-400 shadow-sm'
                    : 'bg-[#0D1323] border-[#2E3F66] hover:border-[#41588D]'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                    s.done
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                      : s.isCurrent
                      ? 'bg-purple-600 border-purple-400/60 text-white'
                      : 'bg-[#131B2E] border-[#334670] text-slate-400 group-hover:text-purple-300'
                  }`}
                >
                  {s.done ? <CheckCircle2 className="w-4 h-4" /> : <StepIcon className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono text-slate-400">{s.step}.</span>
                    <span className="text-xs font-bold text-white truncate">{s.label}</span>
                  </div>
                  <div
                    className={`text-[10px] truncate mt-0.5 ${
                      s.done
                        ? 'text-emerald-400 font-semibold'
                        : s.isCurrent
                        ? 'text-purple-300 font-semibold'
                        : 'text-slate-400'
                    }`}
                  >
                    {s.meta}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Four Executive Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Database}
          iconBgColor="bg-purple-600/20 text-purple-400 border border-purple-500/40"
          title="Datasets"
          value={stats.totalDatasets ?? 0}
          subtitle={
            totalRowsAcrossDatasets > 0
              ? `${totalRowsAcrossDatasets.toLocaleString()} total rows`
              : 'Upload CSV to begin'
          }
          onClick={() => navigate('/datasets')}
        />

        <StatCard
          icon={Cpu}
          iconBgColor="bg-blue-600/20 text-blue-400 border border-blue-500/40"
          title="Models Trained"
          value={stats.modelsTrained ?? 0}
          subtitle={`${allClsModels.length} cls · ${allRegModels.length} reg`}
          onClick={() => navigate('/saved-models')}
        />

        <StatCard
          icon={Zap}
          iconBgColor="bg-emerald-600/20 text-emerald-400 border border-emerald-500/40"
          title="Predictions"
          value={(stats.predictionsMade ?? 0).toLocaleString()}
          subtitle="Live inference logs"
          onClick={() => navigate('/predictions')}
        />

        <StatCard
          icon={Trophy}
          iconBgColor="bg-amber-600/20 text-amber-400 border border-amber-500/40"
          title={bestScoreTitle}
          value={bestScoreValue}
          subtitle={globalChampion ? globalChampion.name : 'Train a model yet'}
          onClick={() => navigate('/model-comparison')}
        />
      </div>

      {/* 5. Empty-State Quick Start (only shown when user has 0 datasets) */}
      {datasets.length === 0 && (
        <div className="neu-card p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#2E3F66]">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <div>
                <h3 className="text-sm font-bold text-white">Quick Start: 1-Click Starter Datasets</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  No datasets yet — load a curated sample CSV directly into your workspace to try EDA, AutoML &amp; predictions immediately.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {STARTER_DATASETS.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowAllStarters((prev) => !prev)}
                  className="px-2.5 py-1 rounded-lg border border-purple-500/35 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 text-[11px] font-semibold transition-colors"
                >
                  {showAllStarters ? 'Show Less' : `More Datasets (+${STARTER_DATASETS.length - 3})`}
                </button>
              )}
              <Badge variant="purple" size="xs">Instant Demo Ready</Badge>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(showAllStarters ? STARTER_DATASETS : STARTER_DATASETS.slice(0, 3)).map((starter) => {
              const isBusy = loadingStarterId === starter.id;
              return (
                <div
                  key={starter.id}
                  className="rounded-xl border border-[#2E3F66] bg-[#0D1323]/70 p-4 flex flex-col justify-between gap-3 hover:border-purple-400/60 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="p-1.5 rounded-lg bg-purple-500/10 border border-purple-500/35 text-purple-400">
                        <Database className="w-4 h-4" />
                      </div>
                      <Badge
                        variant={starter.problemType === 'Classification' ? 'purple' : 'blue'}
                        size="xs"
                      >
                        {starter.problemType}
                      </Badge>
                    </div>
                    <h4 className="text-xs font-bold text-white">{starter.title}</h4>
                    <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                      {starter.description}
                    </p>
                    <div className="mt-2.5 text-[10px] font-mono text-slate-400">
                      {starter.rows} rows • {starter.cols} cols • Target:{' '}
                      <span className="text-emerald-400">{starter.target}</span>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="xs"
                    disabled={Boolean(loadingStarterId)}
                    onClick={() => handleLoadStarter(starter)}
                    className="w-full justify-center"
                  >
                    {isBusy ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Loading...
                      </span>
                    ) : (
                      'Load Starter Dataset'
                    )}
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 6. Middle Row: Scoped Ranked Performance Chart + #1 Champion Spotlight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top Ranked Model Performance Chart (7 cols) */}
        <div className="neu-card lg:col-span-7 rounded-2xl border border-[#2E3F66] bg-[#131B2E]/90 p-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#2E3F66]">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-purple-400" />
              <h3 className="font-bold text-white text-sm">Top Models Performance</h3>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {modelDatasets.length > 1 && (
                <div className="flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
                  <select
                    value={effectiveDatasetFilter}
                    onChange={(e) => setDatasetFilter(e.target.value)}
                    aria-label="Filter benchmark by dataset"
                    className="neu-input text-[11px] py-1 px-2.5 max-w-[175px] font-medium cursor-pointer"
                  >
                    <option value="all">All Datasets</option>
                    {modelDatasets.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-1 bg-[#0D1323] p-0.5 rounded-lg border border-[#334670] text-[11px]">
                <button
                  type="button"
                  onClick={() => setChartType('Classification')}
                  className={`px-2 py-1 rounded-md border font-semibold transition-colors ${
                    activeChartType === 'Classification'
                      ? 'bg-purple-600 border-purple-400/50 text-white'
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  Cls ({clsModels.length})
                </button>
                <button
                  type="button"
                  onClick={() => setChartType('Regression')}
                  className={`px-2 py-1 rounded-md border font-semibold transition-colors ${
                    activeChartType === 'Regression'
                      ? 'bg-purple-600 border-purple-400/50 text-white'
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  Reg ({regModels.length})
                </button>
              </div>

              <Link
                to="/model-comparison"
                className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1 transition-colors"
              >
                <span>Compare</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="pt-2">
            <AccuracyChart
              data={chartData}
              height={235}
              metricKey="value"
              metricLabel={activeChartType === 'Classification' ? 'Accuracy' : 'R² Score'}
              isPercentage={activeChartType === 'Classification'}
              onBarClick={(entry) => {
                if (entry?.modelId) setSelectedModelId(entry.modelId);
                navigate('/model-comparison');
              }}
            />
          </div>

          {chartData.length > 0 && (
            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
              <span>
                {effectiveDatasetFilter === 'all'
                  ? 'Showing top models across all datasets — pick a dataset above for apples-to-apples comparison.'
                  : `Scoped to dataset: ${effectiveDatasetFilter}`}
              </span>
              <span className="hidden sm:inline text-purple-400 font-medium shrink-0 ml-2">
                Click any bar to inspect
              </span>
            </div>
          )}
        </div>

        {/* #1 Champion Model & Feature Drivers Spotlight (5 cols) */}
        <div className="neu-card lg:col-span-5 rounded-2xl border border-[#2E3F66] bg-gradient-to-br from-[#131B2E] via-[#10172A] to-[#0D1323] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#2E3F66]">
            <div className="flex items-center gap-2 min-w-0">
              <Award className="w-4 h-4 text-amber-400 shrink-0" />
              <h3 className="font-bold text-white text-sm truncate">Champion Model Spotlight</h3>
            </div>
            {championModel && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/45 text-amber-300 text-[10px] font-bold uppercase shrink-0">
                {effectiveDatasetFilter === 'all' ? '#1 Overall' : '#1 Dataset'}
              </span>
            )}
          </div>

          {championModel ? (
            <>
              <div className="rounded-xl bg-[#0D1323] border border-[#2E3F66] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="text-base font-extrabold text-white truncate">
                      {championModel.name}
                    </h4>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      {championModel.datasetName} • Target:{' '}
                      <span className="text-slate-200">{championModel.target || '—'}</span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xl font-extrabold text-purple-400 font-mono">
                      {championModel.problemType === 'Classification'
                        ? `${championModel.accuracy}%`
                        : championModel.r2Score}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {championModel.problemType === 'Classification' ? 'Accuracy' : 'R² Score'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 mt-3 pt-2.5 border-t border-[#2E3F66] text-[11px] text-slate-300">
                  {championModel.problemType === 'Classification' ? (
                    <>
                      <span>
                        F1: <strong className="text-amber-300">{championModel.f1Score}%</strong>
                      </span>
                      {championModel.rocAuc != null && (
                        <span>
                          ROC-AUC:{' '}
                          <strong className="text-emerald-300">{championModel.rocAuc}%</strong>
                        </span>
                      )}
                    </>
                  ) : (
                    <>
                      <span>
                        MAE: <strong className="text-blue-300">{championModel.mae}</strong>
                      </span>
                      <span>
                        RMSE: <strong className="text-rose-300">{championModel.rmse}</strong>
                      </span>
                    </>
                  )}
                  <span className="ml-auto font-mono text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {championModel.duration || '1.5s'}
                  </span>
                </div>
              </div>

              {/* Top 3 Feature Drivers */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-slate-300 flex items-center justify-between">
                  <span>Top Feature Drivers (XAI)</span>
                  <span className="text-[10px] text-slate-500">Impact %</span>
                </div>

                {championFeatures.length > 0 ? (
                  <div className="space-y-2">
                    {championFeatures.map((f, idx) => (
                      <div key={f.feature} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-200 font-medium truncate">{f.feature}</span>
                          <span className="font-mono font-bold text-purple-300">
                            {Number(f.importance).toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#090E1A] border border-[#2E3F66] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              idx === 0
                                ? 'bg-gradient-to-r from-purple-500 to-fuchsia-500'
                                : idx === 1
                                ? 'bg-blue-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{
                              width: `${Math.max(
                                (Number(f.importance) / Math.max(Number(championFeatures[0]?.importance), 1)) *
                                  100,
                                8
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Train a new model to compute Explainable AI feature drivers.
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={Zap}
                  onClick={() => {
                    setSelectedModelId(championModel.id);
                    navigate('/predictions');
                  }}
                  className="flex-1"
                >
                  Predict Now
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={BarChart3}
                  onClick={() => {
                    setSelectedModelId(championModel.id);
                    navigate('/model-comparison');
                  }}
                >
                  Inspect
                </Button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
              <Award className="w-10 h-10 text-slate-600 mb-2" />
              <p className="text-xs font-semibold text-slate-300">No Champion Model Yet</p>
              <p className="text-[11px] text-slate-500 mt-1 mb-4 max-w-xs">
                Run AutoML training on a dataset to rank algorithms and surface top feature drivers here.
              </p>
              <Button variant="primary" size="sm" leftIcon={Cpu} onClick={() => navigate('/model-training')}>
                Train Models
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* 7. Bottom Row: Tabbed Recent Datasets / Recent Predictions & Interactive Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Tabbed Recent Datasets / Predictions Card (7 cols) */}
        <div className="neu-card lg:col-span-7 rounded-2xl border border-[#2E3F66] bg-[#131B2E]/90 p-5 flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#2E3F66]">
            <div className="flex items-center gap-1 bg-[#0D1323] p-1 rounded-xl border border-[#334670]">
              <button
                type="button"
                onClick={() => setBottomTab('datasets')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-all ${
                  bottomTab === 'datasets'
                    ? 'bg-purple-600 border-purple-400/50 text-white shadow-sm'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>Recent Datasets</span>
                <span
                  className={`px-1.5 rounded-full text-[10px] font-mono ${
                    bottomTab === 'datasets' ? 'bg-white/20 text-white' : 'bg-[#151E32] text-slate-400'
                  }`}
                >
                  {datasets.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setBottomTab('predictions')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-all ${
                  bottomTab === 'predictions'
                    ? 'bg-purple-600 border-purple-400/50 text-white shadow-sm'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Recent Predictions</span>
                <span
                  className={`px-1.5 rounded-full text-[10px] font-mono ${
                    bottomTab === 'predictions' ? 'bg-white/20 text-white' : 'bg-[#151E32] text-slate-400'
                  }`}
                >
                  {predictions.length}
                </span>
              </button>
            </div>

            <Link
              to={bottomTab === 'datasets' ? '/datasets' : '/predictions'}
              className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1 transition-colors"
            >
              <span>{bottomTab === 'datasets' ? 'View All' : 'Open Studio'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto py-2">
            {bottomTab === 'datasets' ? (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="text-slate-400 border-b border-[#2E3F66] text-[10px] uppercase">
                    <th className="py-2.5 font-semibold">Dataset</th>
                    <th className="py-2.5 font-semibold">Shape</th>
                    <th className="py-2.5 font-semibold">Target</th>
                    <th className="py-2.5 font-semibold">Uploaded</th>
                    <th className="py-2.5 font-semibold text-right">Quick Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#283758] text-slate-200">
                  {recentDatasets.length > 0 ? (
                    recentDatasets.map((ds) => (
                      <tr
                        key={ds.id}
                        onClick={() => {
                          setSelectedDatasetId(ds.id);
                          navigate('/data-explorer');
                        }}
                        className="hover:bg-[#18223B]/60 cursor-pointer transition-colors"
                      >
                        <td className="py-3 font-semibold text-white">
                          <div className="flex items-center gap-2">
                            <Database className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                            <span className="truncate max-w-[160px]" title={ds.name}>
                              {ds.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 font-mono text-slate-300 whitespace-nowrap">
                          {ds.rows?.toLocaleString()} × {ds.columns}
                        </td>
                        <td className="py-3 text-purple-300 font-semibold truncate max-w-[90px]">
                          {ds.target || '—'}
                        </td>
                        <td className="py-3 text-slate-400 whitespace-nowrap">
                          {formatDate(ds.uploadDate)}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDatasetId(ds.id);
                                navigate('/data-explorer');
                              }}
                              title="Explore Data"
                              className="px-2 py-1 rounded-lg bg-[#0D1323] border border-[#334670] hover:border-blue-500/55 text-blue-300 text-[10px] font-semibold transition-colors"
                            >
                              Explore
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDatasetId(ds.id);
                                navigate('/model-training');
                              }}
                              title="Train AutoML Models"
                              className="px-2 py-1 rounded-lg bg-purple-600/20 border border-purple-500/45 hover:border-purple-400 hover:bg-purple-600/35 text-purple-200 text-[10px] font-semibold transition-colors"
                            >
                              Train
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        No datasets uploaded yet. Use a starter dataset above or click &quot;Start New Project&quot;.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="text-slate-400 border-b border-[#2E3F66] text-[10px] uppercase">
                    <th className="py-2.5 font-semibold">Model</th>
                    <th className="py-2.5 font-semibold">Result</th>
                    <th className="py-2.5 font-semibold">Confidence</th>
                    <th className="py-2.5 font-semibold">Latency</th>
                    <th className="py-2.5 font-semibold text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#283758] text-slate-200">
                  {recentPredictions.length > 0 ? (
                    recentPredictions.map((p, idx) => (
                      <tr
                        key={p.id || idx}
                        onClick={() => navigate('/predictions')}
                        className="hover:bg-[#18223B]/60 cursor-pointer transition-colors"
                      >
                        <td className="py-3 font-semibold text-white">
                          <span className="block truncate max-w-[160px]" title={p.modelName || p.model_name}>
                            {p.modelName || p.model_name || '—'}
                          </span>
                        </td>
                        <td className="py-3 font-bold text-purple-300 truncate max-w-[110px]">
                          {p.prediction ?? p.predicted_result ?? '—'}
                        </td>
                        <td className="py-3 font-mono text-emerald-400 whitespace-nowrap">
                          {p.confidence != null ? `${(Number(p.confidence) * 100).toFixed(1)}%` : '—'}
                        </td>
                        <td className="py-3 font-mono text-slate-400 whitespace-nowrap">
                          {p.latency || p.latency_ms || '—'}
                        </td>
                        <td className="py-3 text-right text-slate-400 whitespace-nowrap">
                          {p.timestamp || formatDate(p.created_at)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        No predictions recorded yet. Run a live or batch prediction to see results here.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Clickable Recent Activity Feed (5 cols) */}
        <div className="neu-card lg:col-span-5 rounded-2xl border border-[#2E3F66] bg-[#131B2E]/90 p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between pb-3 border-b border-[#2E3F66]">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <h3 className="font-bold text-white text-sm">Recent Activity</h3>
            </div>
            <Link
              to="/training-history"
              className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1 transition-colors"
            >
              <span>History</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="py-2 space-y-2 flex-1">
            {recentActivities.length > 0 ? (
              recentActivities.map((activity) => {
                const Icon = activity.icon;
                return (
                  <button
                    key={activity.id}
                    type="button"
                    onClick={activity.onClick}
                    className="w-full text-left p-2.5 rounded-xl bg-[#0D1323]/70 hover:bg-[#18223B] border border-[#2A3B61] hover:border-purple-500/55 flex items-center gap-3 transition-all group"
                  >
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border"
                      style={{
                        backgroundColor: `${activity.color}18`,
                        borderColor: `${activity.color}40`,
                        color: activity.color,
                      }}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-white font-semibold truncate group-hover:text-purple-200">
                        {activity.title}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate mt-0.5">
                        {activity.subtitle}
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-500 shrink-0">{activity.time}</span>
                  </button>
                );
              })
            ) : (
              <div className="py-10 text-center text-xs text-slate-500">
                No recent activity yet. Upload a dataset or train a model to see live events.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

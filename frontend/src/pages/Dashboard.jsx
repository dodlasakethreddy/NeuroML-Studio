import React, { useState, useMemo } from 'react';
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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDataset } from '../context/DatasetContext';
import StatCard from '../components/common/StatCard';
import AccuracyChart from '../components/charts/AccuracyChart';
import Button from '../components/common/Button';
import { formatDate, sortModelsByRank } from '../utils/formatters';

export const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    stats,
    datasets,
    models,
    predictions,
    selectedDataset,
    setSelectedDatasetId,
    setSelectedModelId,
  } = useDataset();

  const clsModels = useMemo(
    () => sortModelsByRank(models.filter((m) => m.problemType === 'Classification')),
    [models]
  );
  const regModels = useMemo(
    () => sortModelsByRank(models.filter((m) => m.problemType === 'Regression')),
    [models]
  );

  const [chartType, setChartType] = useState('Classification');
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

  // Overall champion model across user's models (prefer classification accuracy, fallback to regression R2)
  const championModel = clsModels[0] || regModels[0] || null;
  const championFeatures = (championModel?.featureImportance || []).slice(0, 3);

  const totalRowsAcrossDatasets = useMemo(
    () => datasets.reduce((acc, d) => acc + (Number(d.rows) || 0), 0),
    [datasets]
  );

  // Recent datasets (top 4)
  const recentDatasets = datasets.slice(0, 4);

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
        onClick: () => navigate('/model-comparison'),
      })),
      ...predictions.map((p, idx) => ({
        id: `pred-${p.id || idx}`,
        title: `Predicted "${p.predicted_result ?? p.prediction ?? 'Result'}"`,
        subtitle: p.model_name || p.algorithm || 'Live Inference',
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
  }, [datasets, models, predictions, navigate, setSelectedDatasetId]);

  const displayName = user?.name || user?.username || 'Engineer';

  // Smart Next Recommended Step
  const nextRecommendation = useMemo(() => {
    if (datasets.length === 0) {
      return {
        label: 'Upload your first CSV dataset to unlock EDA, AutoML, and predictions.',
        cta: 'Upload Dataset',
        action: () => navigate('/upload-dataset'),
      };
    }
    if (models.length === 0) {
      return {
        label: `Dataset "${selectedDataset?.name || datasets[0]?.name}" is ready — run 1-Click AutoML to benchmark algorithms.`,
        cta: 'Run AutoML Training',
        action: () => navigate('/model-training'),
      };
    }
    if (predictions.length === 0 && championModel) {
      return {
        label: `${championModel.name} is leading — test live predictions or inspect feature drivers.`,
        cta: 'Predict with Best Model',
        action: () => {
          setSelectedModelId(championModel.id);
          navigate('/predictions');
        },
      };
    }
    return {
      label: `Active workspace with ${datasets.length} datasets, ${models.length} trained models, and ${predictions.length} predictions.`,
      cta: 'Train New Pipeline',
      action: () => navigate('/model-training'),
    };
  }, [datasets, models, predictions, selectedDataset, championModel, navigate, setSelectedModelId]);

  // Dynamic 4th StatCard (Accuracy if any classification models exist, else R2 Score)
  const bestScoreTitle =
    clsModels.length === 0 && regModels.length > 0 ? 'Best R² Score' : 'Best Accuracy';
  const bestScoreValue =
    clsModels.length === 0 && regModels.length > 0
      ? String(regModels[0]?.r2Score ?? '0.0')
      : stats.bestAccuracy || '0.0%';

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Personalized Hero Workspace Header */}
      <div className="relative rounded-2xl overflow-hidden border border-[#1F2A44] bg-gradient-to-br from-[#131B2E] via-[#10172A] to-[#0D1323] p-6 md:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-purple-600/12 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-2xl relative z-10">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-purple-500/10 border border-purple-500/25 text-[11px] font-semibold text-purple-300 mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>End-to-End AutoML &amp; Explainable AI</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight leading-tight">
            Welcome back, {displayName}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
            {nextRecommendation.label}
          </p>

          <div className="flex flex-wrap items-center gap-3 mt-5">
            <button
              onClick={nextRecommendation.action}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-semibold text-xs transition-all shadow-lg shadow-purple-600/25 active:scale-[0.98]"
            >
              <Cpu className="w-4 h-4" />
              <span>{nextRecommendation.cta}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => navigate('/upload-dataset')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D1323] hover:bg-[#18223B] text-slate-200 border border-[#1F2A44] hover:border-purple-500/40 font-semibold text-xs transition-all"
            >
              <Upload className="w-4 h-4 text-purple-400" />
              <span>Upload CSV</span>
            </button>
          </div>
        </div>

        {/* 4-Step Pipeline Tiles */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 shrink-0">
          {[
            { step: '01', label: 'Upload CSV', sub: 'Supabase Storage', path: '/upload-dataset' },
            { step: '02', label: 'Explore & Clean', sub: 'EDA & Transforms', path: '/data-explorer' },
            { step: '03', label: 'AutoML Train', sub: '17 Algorithms', path: '/model-training' },
            { step: '04', label: 'Live Inference', sub: 'Real-time Scoring', path: '/predictions' },
          ].map((item) => (
            <button
              key={item.step}
              onClick={() => navigate(item.path)}
              className="text-left px-3.5 py-2.5 rounded-xl bg-[#0D1323]/90 hover:bg-[#18223B] border border-[#1F2A44] hover:border-purple-500/45 transition-all group"
            >
              <div className="text-[10px] font-mono font-bold text-purple-400">{item.step}</div>
              <div className="text-xs font-semibold text-white mt-0.5 group-hover:text-purple-200">
                {item.label}
              </div>
              <div className="text-[10px] text-slate-500">{item.sub}</div>
            </button>
          ))}
        </div>
      </div>

      {/* 2. Four Executive Stat Cards */}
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
          subtitle={`${clsModels.length} cls · ${regModels.length} reg`}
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
          subtitle={championModel ? championModel.name : 'Train a model yet'}
          onClick={() => navigate('/model-comparison')}
        />
      </div>

      {/* 3. Middle Row: Ranked Performance Chart + #1 Champion Spotlight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top Ranked Model Performance Chart (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl border border-[#1F2A44] bg-[#131B2E]/90 p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1F2A44]">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-purple-400" />
              <h3 className="font-bold text-white text-sm">Top Models Performance</h3>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 bg-[#0D1323] p-0.5 rounded-lg border border-[#1F2A44] text-[11px]">
                <button
                  type="button"
                  onClick={() => setChartType('Classification')}
                  className={`px-2 py-1 rounded-md font-semibold transition-colors ${
                    activeChartType === 'Classification'
                      ? 'bg-purple-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Cls ({clsModels.length})
                </button>
                <button
                  type="button"
                  onClick={() => setChartType('Regression')}
                  className={`px-2 py-1 rounded-md font-semibold transition-colors ${
                    activeChartType === 'Regression'
                      ? 'bg-purple-600 text-white'
                      : 'text-slate-400 hover:text-white'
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

          <div className="pt-3">
            <AccuracyChart
              data={chartData}
              height={230}
              metricKey="value"
              metricLabel={activeChartType === 'Classification' ? 'Accuracy' : 'R² Score'}
              isPercentage={activeChartType === 'Classification'}
            />
          </div>
        </div>

        {/* #1 Champion Model & Feature Drivers Spotlight (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl border border-[#1F2A44] bg-gradient-to-br from-[#131B2E] via-[#10172A] to-[#0D1323] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#1F2A44]">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              <h3 className="font-bold text-white text-sm">Champion Model Spotlight</h3>
            </div>
            {championModel && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[10px] font-bold uppercase">
                #1 Best
              </span>
            )}
          </div>

          {championModel ? (
            <>
              <div className="rounded-xl bg-[#0D1323] border border-[#1F2A44] p-4">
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

                <div className="flex flex-wrap items-center gap-3 mt-3 pt-2.5 border-t border-[#1F2A44]/70 text-[11px] text-slate-300">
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
                        <div className="w-full h-1.5 rounded-full bg-[#090E1A] overflow-hidden">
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
                  onClick={() => navigate('/model-comparison')}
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

      {/* 4. Bottom Row: Recent Datasets (with quick actions) & Interactive Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Datasets Table (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl border border-[#1F2A44] bg-[#131B2E]/90 p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-[#1F2A44]">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-purple-400" />
              <h3 className="font-bold text-white text-sm">Recent Datasets</h3>
            </div>
            <Link
              to="/datasets"
              className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1 transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto py-2">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-[#1F2A44] text-[10px] uppercase">
                  <th className="py-2.5 font-semibold">Dataset</th>
                  <th className="py-2.5 font-semibold">Shape</th>
                  <th className="py-2.5 font-semibold">Target</th>
                  <th className="py-2.5 font-semibold">Uploaded</th>
                  <th className="py-2.5 font-semibold text-right">Quick Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2A44]/50 text-slate-200">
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
                            className="px-2 py-1 rounded-lg bg-[#0D1323] border border-[#1F2A44] hover:border-blue-500/40 text-blue-300 text-[10px] font-semibold transition-colors"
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
                            className="px-2 py-1 rounded-lg bg-purple-600/20 border border-purple-500/35 hover:bg-purple-600/35 text-purple-200 text-[10px] font-semibold transition-colors"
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
                      No datasets uploaded yet. Click &quot;Upload CSV&quot; to get started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Clickable Recent Activity Feed (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl border border-[#1F2A44] bg-[#131B2E]/90 p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-[#1F2A44]">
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
                    className="w-full text-left p-2.5 rounded-xl bg-[#0D1323]/70 hover:bg-[#18223B] border border-[#1F2A44]/70 hover:border-purple-500/35 flex items-center gap-3 transition-all group"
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

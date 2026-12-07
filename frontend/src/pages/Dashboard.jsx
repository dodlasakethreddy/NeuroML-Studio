import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Database,
  Cpu,
  Zap,
  Trophy,
  Upload,
  Play,
  ArrowRight,
  TrendingUp,
  ExternalLink,
  Plus,
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import StatCard from '../components/common/StatCard';
import AccuracyChart from '../components/charts/AccuracyChart';
import { formatDate } from '../utils/formatters';

export const Dashboard = () => {
  const navigate = useNavigate();
  const { stats, datasets, models, predictions, setSelectedDatasetId } = useDataset();

  // Pick top 3 recent datasets
  const recentDatasets = datasets.slice(0, 3);

  // Build real recent activity items from user's datasets, models, and predictions
  const recentActivities = [
    ...datasets.slice(0, 2).map((ds) => ({
      id: `ds-${ds.id}`,
      title: `Dataset "${ds.name}" uploaded`,
      time: formatDate(ds.uploadDate),
      color: '#8B5CF6',
    })),
    ...models.slice(0, 2).map((m) => ({
      id: `mod-${m.id}`,
      title: `${m.algorithm || m.name} trained`,
      time: formatDate(m.createdDate || m.trainingDate),
      color: '#22C55E',
    })),
    ...predictions.slice(0, 2).map((p, idx) => ({
      id: `pred-${p.id || idx}`,
      title: `Prediction (${p.predicted_result ?? p.prediction ?? 'Result'})`,
      time: formatDate(p.created_at || p.timestamp),
      color: '#3B82F6',
    })),
  ].slice(0, 4);

  // Top 4 classification models for performance chart
  const classificationModels = models
    .filter((m) => m.problemType === 'Classification')
    .slice(0, 4);

  const chartData = classificationModels.map((m, i) => {
    const colors = ['#8B5CF6', '#3B82F6', '#10B981', '#F59E0B'];
    return {
      name: (m.algorithm || m.name || 'Model').replace(' Classifier', '').replace(' Regression', ' Reg.'),
      value: m.accuracy || 0,
      color: colors[i % colors.length],
    };
  });

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Clean Hero Workspace Header */}
      <div className="relative rounded-2xl overflow-hidden border border-[#1F2A44] bg-gradient-to-br from-[#131B2E] via-[#10172A] to-[#0D1323] p-6 md:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-2xl relative z-10">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-purple-500/10 border border-purple-500/25 text-[11px] font-semibold text-purple-300 mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
            <span>End-to-End AutoML Pipeline</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight leading-tight">
            NeuroML Studio
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1.5 leading-relaxed">
            Upload tabular CSVs, inspect feature distributions, train Scikit-learn &amp; XGBoost pipelines, and run cloud-backed real-time predictions.
          </p>

          <div className="flex flex-wrap items-center gap-3 mt-5">
            <button
              onClick={() => navigate('/upload-dataset')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs transition-all shadow-lg shadow-purple-600/20 active:scale-[0.98]"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Dataset</span>
            </button>
            <button
              onClick={() => navigate('/model-training')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D1323] hover:bg-[#18223B] text-slate-200 border border-[#1F2A44] hover:border-[#2D3D63] font-semibold text-xs transition-all"
            >
              <Cpu className="w-4 h-4 text-purple-400" />
              <span>Train Model</span>
            </button>
          </div>
        </div>

        {/* Workflow Pipeline Summary */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 shrink-0">
          {[
            { step: '01', label: 'Upload CSV', sub: 'Supabase Storage', path: '/upload-dataset' },
            { step: '02', label: 'Explore & Clean', sub: 'EDA & Transforms', path: '/data-explorer' },
            { step: '03', label: 'Train & Compare', sub: '17 Algorithms', path: '/model-training' },
            { step: '04', label: 'Live Inference', sub: 'Real-time Scoring', path: '/predictions' },
          ].map((item) => (
            <button
              key={item.step}
              onClick={() => navigate(item.path)}
              className="text-left px-3.5 py-2.5 rounded-xl bg-[#0D1323]/90 hover:bg-[#18223B] border border-[#1F2A44] hover:border-purple-500/40 transition-all group"
            >
              <div className="text-[10px] font-mono font-semibold text-purple-400">{item.step}</div>
              <div className="text-xs font-semibold text-white mt-0.5 group-hover:text-purple-200">{item.label}</div>
              <div className="text-[10px] text-slate-500">{item.sub}</div>
            </button>
          ))}
        </div>
      </div>

      {/* 2. Four Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Database}
          iconBgColor="bg-purple-600/20 text-purple-400 border border-purple-500/40"
          title="Datasets"
          value={stats.totalDatasets ?? 0}
          onClick={() => navigate('/datasets')}
        />

        <StatCard
          icon={Cpu}
          iconBgColor="bg-blue-600/20 text-blue-400 border border-blue-500/40"
          title="Models Trained"
          value={stats.modelsTrained ?? 0}
          onClick={() => navigate('/saved-models')}
        />

        <StatCard
          icon={Zap}
          iconBgColor="bg-emerald-600/20 text-emerald-400 border border-emerald-500/40"
          title="Predictions"
          value={(stats.predictionsMade ?? 0).toLocaleString()}
          onClick={() => navigate('/predictions')}
        />

        <StatCard
          icon={Trophy}
          iconBgColor="bg-amber-600/20 text-amber-400 border border-amber-500/40"
          title="Best Accuracy"
          value={stats.bestAccuracy || '0.0%'}
          onClick={() => navigate('/model-comparison')}
        />
      </div>

      {/* 3. Middle Row: Model Performance Bar Chart & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Model Performance Card (2 cols) */}
        <div className="neu-card p-5 lg:col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-[#27334A]/80">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-purple-400" />
              <h3 className="font-bold text-white text-sm">Model Performance</h3>
            </div>
            <Link
              to="/model-comparison"
              className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1 transition-colors"
            >
              <span>View Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="py-2">
            <AccuracyChart
              data={chartData}
              height={220}
              metricKey="value"
              metricLabel="Accuracy"
            />
          </div>
        </div>

        {/* Recent Activity Feed Card (1 col) */}
        <div className="neu-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-[#27334A]/80">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <h3 className="font-bold text-white text-sm">Recent Activity</h3>
            </div>
            <Link
              to="/training-history"
              className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1 transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="py-2 space-y-3.5">
            {recentActivities.length > 0 ? (
              recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-start gap-3 text-xs">
                  <span
                    className="w-2 h-2 rounded-full mt-1.5 shrink-0 shadow-sm"
                    style={{ backgroundColor: activity.color, boxShadow: `0 0 6px ${activity.color}` }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-200 font-medium truncate leading-tight">
                      {activity.title}
                    </p>
                    <span className="text-[10px] text-slate-500 mt-0.5 block">
                      {activity.time}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-slate-500">
                No recent activity yet. Upload a dataset or train a model to get started.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. Bottom Row: Recent Datasets Table & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Datasets Table (2 cols) */}
        <div className="neu-card p-5 lg:col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-[#27334A]/80">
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
                <tr className="text-slate-400 border-b border-[#27334A]/60 pb-2">
                  <th className="py-2 font-medium">Name</th>
                  <th className="py-2 font-medium">Rows</th>
                  <th className="py-2 font-medium">Columns</th>
                  <th className="py-2 font-medium">Target</th>
                  <th className="py-2 font-medium">Upload Date</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27334A]/40 text-slate-200">
                {recentDatasets.length > 0 ? (
                  recentDatasets.map((ds) => (
                    <tr
                      key={ds.id}
                      onClick={() => {
                        setSelectedDatasetId(ds.id);
                        navigate('/data-explorer');
                      }}
                      className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3 font-semibold text-white flex items-center gap-2">
                        <Database className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        <span className="truncate max-w-[150px]">{ds.name}</span>
                      </td>
                      <td className="py-3 font-mono">{ds.rows?.toLocaleString()}</td>
                      <td className="py-3 font-mono">{ds.columns}</td>
                      <td className="py-3 text-purple-300 font-semibold truncate max-w-[80px]">
                        {ds.target || 'None'}
                      </td>
                      <td className="py-3 text-slate-400">{formatDate(ds.uploadDate)}</td>
                      <td className="py-3">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                          Ready
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No datasets uploaded yet. Click &quot;Upload Dataset&quot; to get started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Actions Card */}
        <div className="neu-card p-5 flex flex-col justify-between">
          <div className="flex items-center gap-2 pb-3 border-b border-[#1F2A44]">
            <Zap className="w-4 h-4 text-purple-400" />
            <h3 className="font-bold text-white text-sm">Quick Actions</h3>
          </div>

          <div className="flex flex-col gap-2.5 py-3">
            <button
              onClick={() => navigate('/upload-dataset')}
              className="p-3 rounded-xl bg-[#0D1323] hover:bg-[#18223B] border border-[#1F2A44] hover:border-purple-500/40 flex items-center gap-3 text-left transition-all group"
            >
              <div className="w-9 h-9 rounded-lg bg-purple-600/15 border border-purple-500/30 text-purple-400 flex items-center justify-center shrink-0">
                <Upload className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-white group-hover:text-purple-200">Upload Dataset</div>
                <div className="text-[11px] text-slate-400 truncate">Import CSV to Supabase Storage</div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-purple-400 transition-colors" />
            </button>

            <button
              onClick={() => navigate('/model-training')}
              className="p-3 rounded-xl bg-[#0D1323] hover:bg-[#18223B] border border-[#1F2A44] hover:border-blue-500/40 flex items-center gap-3 text-left transition-all group"
            >
              <div className="w-9 h-9 rounded-lg bg-blue-600/15 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0">
                <Cpu className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-white group-hover:text-blue-200">Train Models</div>
                <div className="text-[11px] text-slate-400 truncate">Benchmark 17 ML algorithms</div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-blue-400 transition-colors" />
            </button>

            <button
              onClick={() => navigate('/predictions')}
              className="p-3 rounded-xl bg-[#0D1323] hover:bg-[#18223B] border border-[#1F2A44] hover:border-emerald-500/40 flex items-center gap-3 text-left transition-all group"
            >
              <div className="w-9 h-9 rounded-lg bg-emerald-600/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-white group-hover:text-emerald-200">Make Prediction</div>
                <div className="text-[11px] text-slate-400 truncate">Run live inference on saved models</div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 transition-colors" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

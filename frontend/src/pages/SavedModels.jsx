
import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Cpu,
  Search,
  Filter,
  Eye,
  Zap,
  Download,
  Trash2,
  Award,
  Sparkles,
  BarChart3,
  RefreshCw,
  ArrowUpDown,
  X,
  LayoutGrid,
  Table as TableIcon,
  FileText,
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import modelService from '../services/modelService';
import PageHeader from '../components/layout/PageHeader';
import ModelCard from '../components/models/ModelCard';
import FeatureImportanceChart from '../components/charts/FeatureImportanceChart';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import SkeletonGrid from '../components/common/SkeletonGrid';
import { formatDate, sortModelsByRank } from '../utils/formatters';

export const SavedModels = () => {
  const navigate = useNavigate();
  const {
    models,
    selectedModelId,
    setSelectedModelId,
    deleteModel,
    addToast,
    isLoading,
    fetchError,
    refreshData,
  } = useDataset();

  const [viewMode, setViewMode] = useState('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [datasetFilter, setDatasetFilter] = useState('all');
  const [sortBy, setSortBy] = useState('rank');
  const [modelToView, setModelToView] = useState(null);
  const [modelToDelete, setModelToDelete] = useState(null);
  const [compareMode, setCompareMode] = useState(false);
  const [compareIds, setCompareIds] = useState([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

  const toggleCompareModel = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) {
        addToast({ type: 'warning', message: 'Select up to 3 models to compare side-by-side.' });
        return prev;
      }
      return [...prev, id];
    });
  };

  const comparedModels = useMemo(
    () => models.filter((m) => compareIds.includes(m.id)),
    [models, compareIds]
  );

  const availableDatasets = useMemo(() => {
    return Array.from(new Set(models.map((m) => m.datasetName || 'Dataset')));
  }, [models]);

  const filteredModels = models.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.algorithm.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.datasetName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (m.target || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType = typeFilter === 'all' || m.problemType === typeFilter;
    const matchesDataset =
      datasetFilter === 'all' || (m.datasetName || 'Dataset') === datasetFilter;

    return matchesSearch && matchesType && matchesDataset;
  });

  const sortedModels = useMemo(() => {
    if (sortBy === 'newest') {
      return [...filteredModels].sort(
        (a, b) =>
          (new Date(b.createdDate || b.trainingDate || 0).getTime() || 0) -
          (new Date(a.createdDate || a.trainingDate || 0).getTime() || 0)
      );
    }

    if (sortBy === 'name') {
      return [...filteredModels].sort((a, b) =>
        (a.name || '').localeCompare(b.name || '')
      );
    }

    return sortModelsByRank(filteredModels);
  }, [filteredModels, sortBy]);

  const bestModelsCount = models.filter((m) => m.isBest).length;
  const xaiReadyCount = models.filter(
    (m) => (m.featureImportance || []).length > 0
  ).length;
  const classificationCount = models.filter(
    (m) => m.problemType === 'Classification'
  ).length;
  const regressionCount = models.filter(
    (m) => m.problemType === 'Regression'
  ).length;

  const handleExportModelCard = (model) => {
    if (!model) return;
    const isCls = (model.problemType || '').toLowerCase() === 'classification';
    const metricLines = isCls
      ? [
          `- **Accuracy:** ${model.accuracy ?? '—'}%`,
          `- **Precision:** ${model.precision ?? '—'}%`,
          `- **Recall:** ${model.recall ?? '—'}%`,
          `- **F1 Score:** ${model.f1Score ?? '—'}%`,
          model.rocAuc != null ? `- **ROC-AUC:** ${model.rocAuc}%` : null,
        ].filter(Boolean)
      : [
          `- **R² Score:** ${model.r2Score ?? '—'}`,
          `- **MAE:** ${model.mae ?? '—'}`,
          `- **RMSE:** ${model.rmse ?? '—'}`,
        ];
    const fiLines = (model.featureImportance || [])
      .slice(0, 8)
      .map((f, i) => `${i + 1}. \`${f.feature}\` — ${(Number(f.importance || 0) * 100).toFixed(2)}%`);

    const md = [
      `# Model Card: ${model.name}`,
      ``,
      `- **Algorithm:** ${model.algorithm}`,
      `- **Problem Type:** ${model.problemType}`,
      `- **Target Column:** \`${model.target || 'Target'}\``,
      `- **Dataset:** ${model.datasetName || 'Dataset'}`,
      `- **Training Duration:** ${model.duration || '—'}`,
      `- **Created:** ${formatDate(model.createdDate || model.trainingDate)}`,
      ``,
      `## Evaluation Metrics`,
      ...metricLines,
      ``,
      `## Top Feature Drivers`,
      ...(fiLines.length > 0 ? fiLines : ['_No feature importance data recorded._']),
      ``,
      `## Input Features (${model.features?.length || 0})`,
      (model.features || []).map((f) => `\`${f}\``).join(', ') || '—',
      ``,
      `## Hyperparameters`,
      '```json',
      JSON.stringify(model.hyperparameters || {}, null, 2),
      '```',
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(model.algorithm || 'model').toLowerCase().replace(/[^a-z0-9]+/g, '_')}_model_card.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    addToast({ type: 'success', message: 'Exported Model Card (.md).' });
  };

  const handleUseForPrediction = (model) => {
    setSelectedModelId(model.id);
    navigate('/predictions');
  };

  const handleDownloadModel = async (model) => {
    try {
      await modelService.downloadModel(model.id, `${model.id}.joblib`);
      addToast({
        type: 'success',
        message: `Downloaded ${model.name}.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Download Failed',
        message: err.message,
      });
    }
  };

  const confirmDelete = () => {
    if (modelToDelete) {
      deleteModel(modelToDelete.id);
      setModelToDelete(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Saved Models Registry"
        subtitle="Cloud-persisted Scikit-learn & XGBoost pipelines stored privately in Supabase Storage with metrics in Neon."
        actions={
          <div className="flex items-center gap-2.5">
            {models.length > 0 && (
              <Button
                variant="secondary"
                onClick={() => navigate('/model-comparison')}
                leftIcon={BarChart3}
              >
                Compare All
              </Button>
            )}

            <Button
              variant="primary"
              onClick={() => navigate('/model-training')}
              leftIcon={Cpu}
            >
              Train New Model
            </Button>
          </div>
        }
      />

      {models.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="neu-card p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-600/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-400 font-medium">
                Total Saved Pipelines
              </div>
              <div className="text-xl font-extrabold text-white mt-0.5">
                {models.length}
              </div>
            </div>
          </div>

          <div className="neu-card p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-400 font-medium">
                Top Dataset Champions
              </div>
              <div className="text-xl font-extrabold text-white mt-0.5">
                {bestModelsCount}
              </div>
            </div>
          </div>

          <div className="neu-card p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-400 font-medium">
                Explainable AI Ready
              </div>
              <div className="text-xl font-extrabold text-white mt-0.5">
                {xaiReadyCount}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="neu-card flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-4 py-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />

          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search models by name, algorithm, or dataset..."
            className="neu-input w-full pl-9 pr-8 py-2 text-xs"
          />

          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 shrink-0">
          {availableDatasets.length > 1 && (
            <select
              value={datasetFilter}
              onChange={(e) => setDatasetFilter(e.target.value)}
              className="neu-input text-xs py-1.5 px-3 max-w-[180px]"
            >
              <option value="all">All Datasets</option>
              {availableDatasets.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center gap-1 bg-[#10172A] p-1 rounded-xl border border-[#334670]">
            <Filter className="w-3.5 h-3.5 text-slate-400 ml-2 mr-1 hidden sm:block" />

            {[
              { id: 'all', label: 'All', count: models.length },
              {
                id: 'Classification',
                label: 'Classification',
                count: classificationCount,
              },
              {
                id: 'Regression',
                label: 'Regression',
                count: regressionCount,
              },
            ].map((tab) => {
              const active = typeFilter === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-all ${
                    active
                      ? 'bg-purple-600 border-purple-400/50 text-white shadow-sm'
                      : 'border-transparent text-slate-400 hover:text-white hover:bg-[#18223B]/60'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 rounded-full text-[10px] font-mono ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[#151E32] text-slate-400 border border-[#2E3F66]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="neu-input text-xs py-1.5 px-3"
            >
              <option value="rank">Best Score First</option>
              <option value="newest">Newest First</option>
              <option value="name">Name (A–Z)</option>
            </select>
          </div>

          {models.length >= 2 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCompareMode((prev) => !prev);
                  if (compareMode) setCompareIds([]);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                  compareMode
                    ? 'bg-purple-600 border-purple-400/50 text-white'
                    : 'bg-[#10172A] border-[#334670] text-slate-300 hover:border-purple-500/50'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>{compareMode ? `Compare (${compareIds.length}/3)` : 'Compare'}</span>
              </button>
              {compareMode && compareIds.length >= 2 && (
                <Button
                  variant="primary"
                  size="xs"
                  onClick={() => setIsCompareModalOpen(true)}
                >
                  View Diff
                </Button>
              )}
            </div>
          )}

          {/* Grid / Table View Toggle */}
          <div className="flex items-center gap-1 bg-[#10172A] p-1 rounded-xl border border-[#334670]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg border transition-colors ${
                viewMode === 'grid'
                  ? 'bg-purple-600 border-purple-400/50 text-white shadow-sm'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg border transition-colors ${
                viewMode === 'table'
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

      {isLoading && models.length === 0 ? (
        <SkeletonGrid count={3} />
      ) : fetchError && models.length === 0 ? (
        <div className="text-center py-16 neu-card rounded-2xl border border-[#2E3F66] bg-[#131B2E]/90 p-8 max-w-md mx-auto">
          <Cpu className="w-12 h-12 text-amber-400 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white">
            Could Not Reach Backend
          </h3>
          <p className="text-xs text-slate-400 mt-1 mb-4">{fetchError}</p>
          <Button
            variant="primary"
            leftIcon={RefreshCw}
            onClick={() => refreshData({ silent: false })}
          >
            Retry Sync
          </Button>
        </div>
      ) : sortedModels.length === 0 ? (
        <div className="text-center py-16 neu-card rounded-2xl border border-[#2E3F66] bg-[#131B2E]/90 p-8 max-w-md mx-auto">
          <Cpu className="w-12 h-12 text-slate-500 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white">
            {models.length === 0
              ? 'No Trained Models Yet'
              : 'No Matching Models'}
          </h3>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            {models.length === 0
              ? 'Upload a dataset and run AutoML training to populate your model registry.'
              : 'Try adjusting your search term or problem type filter.'}
          </p>

          {models.length === 0 && (
            <Button
              variant="primary"
              leftIcon={Cpu}
              onClick={() => navigate('/model-training')}
            >
              Train New Model
            </Button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sortedModels.map((m) => (
            <ModelCard
              key={m.id}
              model={m}
              isSelected={compareMode ? compareIds.includes(m.id) : selectedModelId === m.id}
              onSelect={() => (compareMode ? toggleCompareModel(m.id) : setSelectedModelId(m.id))}
              onInspect={() => setModelToView(m)}
              onPredict={() => handleUseForPrediction(m)}
              onDownload={() => handleDownloadModel(m)}
              onDelete={() => setModelToDelete(m)}
            />
          ))}
        </div>
      ) : (
        <div className="neu-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#0D1323] border-b border-[#2E3F66] text-slate-400 font-semibold uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-3 w-12">Rank</th>
                  <th className="py-3 px-3">Model</th>
                  <th className="py-3 px-3">Dataset</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3">Performance</th>
                  <th className="py-3 px-3">Top Driver</th>
                  <th className="py-3 px-3 whitespace-nowrap">Trained On</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#283758] text-slate-200">
                {sortedModels.map((m, idx) => {
                  const topFeature = m.featureImportance?.[0];
                  const isTopRanked = sortBy === 'rank' && idx === 0;

                  return (
                    <tr
                      key={m.id}
                      className={`transition-colors ${
                        m.isBest || isTopRanked
                          ? 'bg-purple-950/20 hover:bg-purple-950/35'
                          : 'hover:bg-[#18223B]/60'
                      }`}
                    >
                      <td className="py-3 px-3 font-bold">
                        {idx === 0 && sortBy === 'rank' ? (
                          <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/35 flex items-center justify-center text-[11px]">
                            1
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono pl-1.5">
                            {idx + 1}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <Cpu className="w-4 h-4 text-purple-400 shrink-0" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-white whitespace-nowrap">
                                {m.name}
                              </span>
                              {m.isBest && (
                                <Badge variant="amber" size="xs">
                                  Best
                                </Badge>
                              )}
                            </div>

                            {m.target && (
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                Target:{' '}
                                <span className="text-slate-300">
                                  {m.target}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-slate-400">
                        <span
                          className="block truncate max-w-[170px]"
                          title={m.datasetName}
                        >
                          {m.datasetName}
                        </span>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <Badge
                          variant={
                            m.problemType === 'Classification'
                              ? 'purple'
                              : 'blue'
                          }
                          size="xs"
                        >
                          {m.problemType}
                        </Badge>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-mono font-bold text-purple-300">
                          {m.problemType === 'Classification'
                            ? `${m.accuracy}% Acc`
                            : `R² ${m.r2Score}`}
                        </div>

                        <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                          {m.problemType === 'Classification'
                            ? `F1 ${m.f1Score ?? '—'}% • Recall ${m.recall ?? '—'}%`
                            : `RMSE ${m.rmse ?? '—'}`}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        {topFeature ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[10px] font-semibold">
                            {topFeature.feature} ({topFeature.importance}%)
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[11px]">
                            —
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-slate-400 whitespace-nowrap">
                        {formatDate(m.createdDate || m.trainingDate)}
                      </td>

                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setModelToView(m)}
                            className="p-1.5 rounded-lg bg-[#0D1323] border border-[#334670] hover:border-purple-500/55 text-slate-300 hover:text-purple-300 transition-colors"
                            title="Inspect Model & Feature Importance"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleUseForPrediction(m)}
                            className="p-1.5 rounded-lg bg-[#0D1323] border border-[#334670] hover:border-emerald-500/55 text-slate-300 hover:text-emerald-300 transition-colors"
                            title="Use for Prediction"
                          >
                            <Zap className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDownloadModel(m)}
                            className="p-1.5 rounded-lg bg-[#0D1323] border border-[#334670] hover:border-blue-500/55 text-slate-300 hover:text-blue-300 transition-colors"
                            title="Download Pipeline (.joblib)"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => setModelToDelete(m)}
                            className="p-1.5 rounded-lg border border-[#2E3F66] hover:border-rose-500/45 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                            title="Delete Model"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modelToView && (
        <Modal
          isOpen={!!modelToView}
          onClose={() => setModelToView(null)}
          title={`Model Specs: ${modelToView.name}`}
          subtitle={`Trained on ${modelToView.datasetName} (${modelToView.problemType})`}
          footer={
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={FileText}
                onClick={() => handleExportModelCard(modelToView)}
              >
                Export Model Card
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setModelToView(null)}
                >
                  Close
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={Zap}
                  onClick={() => {
                    const m = modelToView;
                    setModelToView(null);
                    handleUseForPrediction(m);
                  }}
                >
                  Use for Prediction
                </Button>
              </div>
            </div>
          }
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {modelToView.problemType === 'Classification' ? (
                <>
                  <div className="bg-[#0D1323] p-3 rounded-lg border border-[#2E3F66]">
                    <div className="text-[10px] text-slate-400">Accuracy</div>
                    <div className="text-lg font-bold text-white mt-0.5">
                      {modelToView.accuracy}%
                    </div>
                  </div>

                  <div className="bg-[#0D1323] p-3 rounded-lg border border-[#2E3F66]">
                    <div className="text-[10px] text-slate-400">Precision</div>
                    <div className="text-lg font-bold text-blue-300 mt-0.5">
                      {modelToView.precision}%
                    </div>
                  </div>

                  <div className="bg-[#0D1323] p-3 rounded-lg border border-[#2E3F66]">
                    <div className="text-[10px] text-slate-400">F1 Score</div>
                    <div className="text-lg font-bold text-amber-300 mt-0.5">
                      {modelToView.f1Score}%
                    </div>
                  </div>

                  <div className="bg-[#0D1323] p-3 rounded-lg border border-[#2E3F66]">
                    <div className="text-[10px] text-slate-400">ROC-AUC</div>
                    <div className="text-lg font-bold text-emerald-300 mt-0.5">
                      {modelToView.rocAuc != null
                        ? `${modelToView.rocAuc}%`
                        : 'N/A'}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="bg-[#0D1323] p-3 rounded-lg border border-[#2E3F66]">
                    <div className="text-[10px] text-slate-400">R² Score</div>
                    <div className="text-lg font-bold text-white mt-0.5">
                      {modelToView.r2Score}
                    </div>
                  </div>

                  <div className="bg-[#0D1323] p-3 rounded-lg border border-[#2E3F66]">
                    <div className="text-[10px] text-slate-400">MAE</div>
                    <div className="text-lg font-bold text-blue-300 mt-0.5">
                      {modelToView.mae}
                    </div>
                  </div>

                  <div className="bg-[#0D1323] p-3 rounded-lg border border-[#2E3F66]">
                    <div className="text-[10px] text-slate-400">RMSE</div>
                    <div className="text-lg font-bold text-rose-300 mt-0.5">
                      {modelToView.rmse}
                    </div>
                  </div>

                  <div className="bg-[#0D1323] p-3 rounded-lg border border-[#2E3F66]">
                    <div className="text-[10px] text-slate-400">
                      Training Time
                    </div>
                    <div className="text-lg font-bold text-emerald-300 mt-0.5">
                      {modelToView.duration}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="rounded-xl border border-[#2E3F66] bg-[#0D1323] p-4">
              <FeatureImportanceChart
                data={modelToView.featureImportance}
                modelName={modelToView.algorithm}
                compact
              />
            </div>

            <div>
              <span className="font-bold text-slate-200 block mb-1">
                Hyperparameters Config:
              </span>
              <pre className="p-3 rounded-lg bg-[#0D1323] border border-[#2E3F66] text-purple-300 font-mono text-[11px] overflow-x-auto">
                {JSON.stringify(
                  modelToView.hyperparameters || {},
                  null,
                  2
                )}
              </pre>
            </div>

            <div>
              <span className="font-bold text-slate-200 block mb-1.5">
                Input Features ({modelToView.features?.length || 0}):
              </span>

              <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                {modelToView.features?.map((f) => (
                  <span
                    key={f}
                    className="px-2 py-0.5 rounded bg-[#0D1323] border border-[#334670] text-slate-300 text-[10px]"
                  >
                    {f}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Modal>
      )}

      <Modal
        isOpen={!!modelToDelete}
        onClose={() => setModelToDelete(null)}
        title="Delete Model"
        subtitle="This removes the database record and deletes the .joblib bundle from Supabase Storage."
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setModelToDelete(null)}
            >
              Cancel
            </Button>

            <Button
              variant="danger"
              size="sm"
              onClick={confirmDelete}
            >
              Confirm Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-300">
          Are you sure you want to delete{' '}
          <strong className="text-white">{modelToDelete?.name}</strong>? Inference
          APIs relying on this model identifier will no longer be available.
        </p>
      </Modal>

      {/* Side-by-Side Model Diff Modal */}
      {isCompareModalOpen && comparedModels.length >= 2 && (
        <Modal
          isOpen={isCompareModalOpen}
          onClose={() => setIsCompareModalOpen(false)}
          title="Side-by-Side Model Comparison"
          subtitle={`Comparing ${comparedModels.length} saved models`}
          size="lg"
          footer={
            <Button variant="secondary" size="sm" onClick={() => setIsCompareModalOpen(false)}>
              Close
            </Button>
          }
        >
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#0D1323] border-b border-[#2E3F66] text-slate-400 text-[10px] uppercase">
                <tr>
                  <th className="p-2.5">Attribute</th>
                  {comparedModels.map((cm) => (
                    <th key={cm.id} className="p-2.5 text-white font-bold">{cm.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263554] text-slate-300">
                <tr>
                  <td className="p-2.5 text-slate-400">Dataset</td>
                  {comparedModels.map((cm) => (
                    <td key={cm.id} className="p-2.5 truncate max-w-[160px]">{cm.datasetName}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-2.5 text-slate-400">Problem / Target</td>
                  {comparedModels.map((cm) => (
                    <td key={cm.id} className="p-2.5 font-mono">{cm.problemType} → {cm.target}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-2.5 text-slate-400">Primary Score</td>
                  {comparedModels.map((cm) => (
                    <td key={cm.id} className="p-2.5 font-mono font-bold text-purple-400">
                      {cm.problemType === 'Classification'
                        ? `Acc: ${cm.accuracy ?? '—'}% | F1: ${cm.f1Score ?? '—'}%`
                        : `R²: ${cm.r2Score ?? '—'} | RMSE: ${cm.rmse ?? '—'}`}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-2.5 text-slate-400">Duration</td>
                  {comparedModels.map((cm) => (
                    <td key={cm.id} className="p-2.5 font-mono">{cm.duration || '—'}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-2.5 text-slate-400">Top Driver</td>
                  {comparedModels.map((cm) => {
                    const top = cm.featureImportance?.[0];
                    return (
                      <td key={cm.id} className="p-2.5 font-mono text-emerald-400">
                        {top ? `${top.feature} (${top.importance}%)` : '—'}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default SavedModels;

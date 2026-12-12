import React, { useState } from 'react';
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
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import modelService from '../services/modelService';
import PageHeader from '../components/layout/PageHeader';
import FeatureImportanceChart from '../components/charts/FeatureImportanceChart';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import { formatDate } from '../utils/formatters';

export const SavedModels = () => {
  const navigate = useNavigate();
  const {
    models,
    setSelectedModelId,
    deleteModel,
    addToast,
    isLoading,
    fetchError,
    refreshData,
  } = useDataset();

  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [modelToView, setModelToView] = useState(null);
  const [modelToDelete, setModelToDelete] = useState(null);

  const filteredModels = models.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.algorithm.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.datasetName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === 'all' || m.problemType === typeFilter;
    return matchesSearch && matchesType;
  });

  const bestModelsCount = models.filter((m) => m.isBest).length;
  const xaiReadyCount = models.filter((m) => (m.featureImportance || []).length > 0).length;

  const handleUseForPrediction = (model) => {
    setSelectedModelId(model.id);
    navigate('/predictions');
  };

  const handleDownloadModel = async (model) => {
    try {
      await modelService.downloadModel(model.id, `${model.id}.joblib`);
      addToast({ type: 'success', message: `Downloaded ${model.name}.` });
    } catch (err) {
      addToast({ type: 'error', title: 'Download Failed', message: err.message });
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
            <Button variant="primary" onClick={() => navigate('/model-training')} leftIcon={Cpu}>
              Train New Model
            </Button>
          </div>
        }
      />

      {/* Quick Registry Summary Pills */}
      {models.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="rounded-xl border border-[#1F2A44] bg-[#131B2E]/90 p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Total Saved Pipelines</div>
              <div className="text-lg font-bold text-white">{models.length}</div>
            </div>
          </div>

          <div className="rounded-xl border border-[#1F2A44] bg-[#131B2E]/90 p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Top Dataset Champions</div>
              <div className="text-lg font-bold text-white">{bestModelsCount}</div>
            </div>
          </div>

          <div className="rounded-xl border border-[#1F2A44] bg-[#131B2E]/90 p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Explainable AI Ready</div>
              <div className="text-lg font-bold text-white">{xaiReadyCount}</div>
            </div>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#131B2E]/90 p-4 rounded-2xl border border-[#1F2A44]">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search models by name, algorithm, or dataset..."
            className="neu-input w-full pl-9 py-2 text-xs"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="neu-input text-xs py-1.5 px-3"
          >
            <option value="all">All Problem Types</option>
            <option value="Classification">Classification</option>
            <option value="Regression">Regression</option>
          </select>
        </div>
      </div>

      {/* Models Table */}
      {isLoading && models.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-[#1F2A44] bg-[#131B2E]/90 p-8 max-w-md mx-auto">
          <Cpu className="w-12 h-12 text-purple-400 mx-auto mb-3 animate-pulse" />
          <h3 className="text-lg font-bold text-white">Loading Models...</h3>
          <p className="text-xs text-slate-400 mt-1">
            Syncing your trained models from Neon &amp; Supabase Storage.
          </p>
        </div>
      ) : fetchError && models.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-[#1F2A44] bg-[#131B2E]/90 p-8 max-w-md mx-auto">
          <Cpu className="w-12 h-12 text-amber-400 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white">Could Not Reach Backend</h3>
          <p className="text-xs text-slate-400 mt-1 mb-4">{fetchError}</p>
          <Button variant="primary" leftIcon={RefreshCw} onClick={() => refreshData({ silent: false })}>
            Retry Sync
          </Button>
        </div>
      ) : filteredModels.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-[#1F2A44] bg-[#131B2E]/90 p-8 max-w-md mx-auto">
          <Cpu className="w-12 h-12 text-slate-500 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white">
            {models.length === 0 ? 'No Trained Models Yet' : 'No Matching Models'}
          </h3>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            {models.length === 0
              ? 'Upload a dataset and run AutoML training to populate your model registry.'
              : 'Try adjusting your search term or problem type filter.'}
          </p>
          {models.length === 0 && (
            <Button variant="primary" leftIcon={Cpu} onClick={() => navigate('/model-training')}>
              Train New Model
            </Button>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#1F2A44] bg-[#131B2E]/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#0D1323] border-b border-[#1F2A44] text-slate-400 font-semibold uppercase text-[10px]">
                <tr>
                  <th className="p-3.5">Model Name</th>
                  <th className="p-3.5">Algorithm</th>
                  <th className="p-3.5">Dataset</th>
                  <th className="p-3.5">Type</th>
                  <th className="p-3.5">Performance</th>
                  <th className="p-3.5">Top Driver</th>
                  <th className="p-3.5">Trained On</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2A44]/60 text-slate-200">
                {filteredModels.map((m) => {
                  const topFeature = m.featureImportance?.[0];
                  return (
                    <tr key={m.id} className="hover:bg-[#18223B]/60 transition-colors">
                      <td className="p-3.5 font-bold text-white">
                        <div className="flex items-center gap-2">
                          <Cpu className="w-4 h-4 text-purple-400 shrink-0" />
                          <span className="truncate max-w-[200px]">{m.name}</span>
                          {m.isBest && <Badge variant="amber" size="xs">Best</Badge>}
                        </div>
                      </td>
                      <td className="p-3.5 font-semibold text-slate-300">{m.algorithm}</td>
                      <td className="p-3.5 text-slate-400">{m.datasetName}</td>
                      <td className="p-3.5">
                        <Badge
                          variant={m.problemType === 'Classification' ? 'purple' : 'blue'}
                          size="xs"
                        >
                          {m.problemType}
                        </Badge>
                      </td>
                      <td className="p-3.5 font-mono font-bold text-purple-300">
                        {m.problemType === 'Classification'
                          ? `${m.accuracy}% Acc`
                          : `R² ${m.r2Score}`}
                      </td>
                      <td className="p-3.5">
                        {topFeature ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[10px] font-semibold">
                            {topFeature.feature} ({topFeature.importance}%)
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[11px]">—</span>
                        )}
                      </td>
                      <td className="p-3.5 text-slate-400">
                        {formatDate(m.createdDate || m.trainingDate)}
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setModelToView(m)}
                            className="p-1.5 rounded-lg bg-[#0D1323] border border-[#1F2A44] hover:border-purple-500/50 text-slate-300 hover:text-purple-300 transition-colors"
                            title="Inspect Model & Feature Importance"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleUseForPrediction(m)}
                            className="p-1.5 rounded-lg bg-[#0D1323] border border-[#1F2A44] hover:border-emerald-500/50 text-slate-300 hover:text-emerald-300 transition-colors"
                            title="Use for Prediction"
                          >
                            <Zap className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDownloadModel(m)}
                            className="p-1.5 rounded-lg bg-[#0D1323] border border-[#1F2A44] hover:border-blue-500/50 text-slate-300 hover:text-blue-300 transition-colors"
                            title="Download Pipeline (.joblib)"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setModelToDelete(m)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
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

      {/* Model Details + Feature Importance Modal */}
      {modelToView && (
        <Modal
          isOpen={!!modelToView}
          onClose={() => setModelToView(null)}
          title={`Model Specs: ${modelToView.name}`}
          subtitle={`Trained on ${modelToView.datasetName} (${modelToView.problemType})`}
          footer={
            <>
              <Button variant="secondary" size="sm" onClick={() => setModelToView(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  handleUseForPrediction(modelToView);
                  setModelToView(null);
                }}
                rightIcon={Zap}
              >
                Use for Prediction
              </Button>
            </>
          }
        >
          <div className="space-y-4 text-xs">
            {/* Metric Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {modelToView.problemType === 'Classification' ? (
                <>
                  <div className="bg-[#0D1323] p-3 rounded-lg border border-[#1F2A44]">
                    <div className="text-[10px] text-slate-400">Accuracy</div>
                    <div className="text-lg font-bold text-white mt-0.5">
                      {modelToView.accuracy}%
                    </div>
                  </div>
                  <div className="bg-[#0D1323] p-3 rounded-lg border border-[#1F2A44]">
                    <div className="text-[10px] text-slate-400">Precision</div>
                    <div className="text-lg font-bold text-blue-300 mt-0.5">
                      {modelToView.precision}%
                    </div>
                  </div>
                  <div className="bg-[#0D1323] p-3 rounded-lg border border-[#1F2A44]">
                    <div className="text-[10px] text-slate-400">F1 Score</div>
                    <div className="text-lg font-bold text-amber-300 mt-0.5">
                      {modelToView.f1Score}%
                    </div>
                  </div>
                  <div className="bg-[#0D1323] p-3 rounded-lg border border-[#1F2A44]">
                    <div className="text-[10px] text-slate-400">ROC-AUC</div>
                    <div className="text-lg font-bold text-emerald-300 mt-0.5">
                      {modelToView.rocAuc != null ? `${modelToView.rocAuc}%` : 'N/A'}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="bg-[#0D1323] p-3 rounded-lg border border-[#1F2A44]">
                    <div className="text-[10px] text-slate-400">R² Score</div>
                    <div className="text-lg font-bold text-white mt-0.5">
                      {modelToView.r2Score}
                    </div>
                  </div>
                  <div className="bg-[#0D1323] p-3 rounded-lg border border-[#1F2A44]">
                    <div className="text-[10px] text-slate-400">MAE</div>
                    <div className="text-lg font-bold text-blue-300 mt-0.5">{modelToView.mae}</div>
                  </div>
                  <div className="bg-[#0D1323] p-3 rounded-lg border border-[#1F2A44]">
                    <div className="text-[10px] text-slate-400">RMSE</div>
                    <div className="text-lg font-bold text-rose-300 mt-0.5">
                      {modelToView.rmse}
                    </div>
                  </div>
                  <div className="bg-[#0D1323] p-3 rounded-lg border border-[#1F2A44]">
                    <div className="text-[10px] text-slate-400">Training Time</div>
                    <div className="text-lg font-bold text-emerald-300 mt-0.5">
                      {modelToView.duration}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Feature Importance Chart inside Model Modal */}
            <div className="rounded-xl border border-[#1F2A44] bg-[#0D1323] p-4">
              <FeatureImportanceChart
                data={modelToView.featureImportance}
                modelName={modelToView.algorithm}
                compact
              />
            </div>

            {/* Hyperparameters JSON preview */}
            <div>
              <span className="font-bold text-slate-200 block mb-1">Hyperparameters Config:</span>
              <pre className="p-3 rounded-lg bg-[#0D1323] border border-[#1F2A44] text-purple-300 font-mono text-[11px] overflow-x-auto">
                {JSON.stringify(modelToView.hyperparameters || {}, null, 2)}
              </pre>
            </div>

            {/* Features List */}
            <div>
              <span className="font-bold text-slate-200 block mb-1.5">
                Input Features ({modelToView.features?.length || 0}):
              </span>
              <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                {modelToView.features?.map((f) => (
                  <span
                    key={f}
                    className="px-2 py-0.5 rounded bg-[#0D1323] border border-[#1F2A44] text-slate-300 text-[10px]"
                  >
                    {f}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!modelToDelete}
        onClose={() => setModelToDelete(null)}
        title="Delete Model"
        subtitle="This removes the database record and deletes the .joblib bundle from Supabase Storage."
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setModelToDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={confirmDelete}>
              Confirm Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-300">
          Are you sure you want to delete{' '}
          <strong className="text-white">{modelToDelete?.name}</strong>? Inference APIs relying on
          this model identifier will no longer be available.
        </p>
      </Modal>
    </div>
  );
};

export default SavedModels;

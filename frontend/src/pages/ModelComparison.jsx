import React, { useState, useMemo } from 'react';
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
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import PageHeader from '../components/layout/PageHeader';
import PerformanceChart from '../components/charts/PerformanceChart';
import ConfusionMatrix from '../components/charts/ConfusionMatrix';
import FeatureImportanceChart from '../components/charts/FeatureImportanceChart';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';

export const ModelComparison = () => {
  const navigate = useNavigate();
  const { models, setSelectedModelId } = useDataset();

  const [activeType, setActiveType] = useState('Classification');
  const [datasetFilter, setDatasetFilter] = useState('all');
  const [selectedModelForInspection, setSelectedModelForInspection] = useState(null);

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

  const sortedModels = [...relevantModels].sort((a, b) => {
    if (activeType === 'Classification') {
      return (b.accuracy || 0) - (a.accuracy || 0);
    }
    return (b.r2Score || 0) - (a.r2Score || 0);
  });

  const bestModel = sortedModels[0] || null;
  const currentInspectedModel =
    sortedModels.find((m) => m.id === selectedModelForInspection?.id) || bestModel;

  const handleUseForPrediction = (model) => {
    setSelectedModelId(model.id);
    navigate('/predictions');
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
              <div className="flex items-center gap-1.5 bg-[#0D1323] px-2.5 py-1.5 rounded-xl border border-[#1F2A44]">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={datasetFilter}
                  onChange={(e) => {
                    setDatasetFilter(e.target.value);
                    setSelectedModelForInspection(null);
                  }}
                  className="bg-transparent text-xs text-slate-200 font-medium focus:outline-none cursor-pointer"
                >
                  <option value="all" className="bg-[#10172A]">All Datasets</option>
                  {availableDatasets.map((name) => (
                    <option key={name} value={name} className="bg-[#10172A]">
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-1 bg-[#0D1323] p-1 rounded-xl border border-[#1F2A44]">
              <button
                onClick={() => {
                  setActiveType('Classification');
                  setDatasetFilter('all');
                  setSelectedModelForInspection(null);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  activeType === 'Classification'
                    ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/25'
                    : 'text-slate-400 hover:text-white'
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
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  activeType === 'Regression'
                    ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/25'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Regression
              </button>
            </div>
          </div>
        }
      />

      {sortedModels.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-[#1F2A44] bg-[#131B2E]/90 p-8 max-w-md mx-auto">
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
            <div className="relative overflow-hidden rounded-2xl border border-purple-500/35 bg-gradient-to-r from-purple-950/35 via-[#131B2E] to-[#0D1323] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-xl">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-400 border border-amber-500/35 flex items-center justify-center shrink-0">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/30">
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
          <div className="rounded-2xl border border-[#1F2A44] bg-[#131B2E]/90 p-5">
            <div className="pb-3 border-b border-[#1F2A44] mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-purple-400" />
                <h3 className="font-bold text-white text-sm">Algorithm Performance Benchmark</h3>
              </div>
              <Badge variant="purple" size="xs">
                {sortedModels.length} Models
              </Badge>
            </div>

            <PerformanceChart models={sortedModels} problemType={activeType} height={280} />
          </div>

          {/* Metrics Leaderboard */}
          <div className="rounded-2xl border border-[#1F2A44] bg-[#131B2E]/90 overflow-hidden">
            <div className="p-4 border-b border-[#1F2A44] flex flex-wrap items-center justify-between gap-2 bg-[#0D1323]/60">
              <div>
                <h3 className="text-sm font-bold text-white">Metrics Leaderboard</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Click any row to inspect its confusion matrix, residuals, and feature importance below.
                </p>
              </div>
              <Badge variant="blue" size="xs">
                Click row to inspect
              </Badge>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-[#0D1323] border-b border-[#1F2A44] text-slate-400 font-semibold uppercase text-[10px]">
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
                <tbody className="divide-y divide-[#1F2A44]/60 text-slate-200">
                  {sortedModels.map((m, idx) => {
                    const isSelected = currentInspectedModel?.id === m.id;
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

          {/* Deep-Dive Inspection Section: Evaluation Matrix/Residuals + Feature Importance */}
          {currentInspectedModel && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Confusion Matrix or Residuals Table */}
              <div className="lg:col-span-6 rounded-2xl border border-[#1F2A44] bg-[#131B2E]/90 p-5 flex flex-col gap-4">
                <div className="pb-3 border-b border-[#1F2A44] flex items-center justify-between gap-2">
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
                  <ConfusionMatrix
                    data={currentInspectedModel.confusionMatrix?.matrix}
                    labels={currentInspectedModel.confusionMatrix?.labels}
                  />
                ) : (
                  <div className="flex flex-col gap-3">
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="bg-[#0D1323] border border-[#1F2A44] p-3 rounded-xl text-center">
                        <div className="text-[10px] text-slate-400">R² Score</div>
                        <div className="text-base font-bold text-purple-400 mt-0.5">
                          {currentInspectedModel.r2Score}
                        </div>
                      </div>
                      <div className="bg-[#0D1323] border border-[#1F2A44] p-3 rounded-xl text-center">
                        <div className="text-[10px] text-slate-400">MAE</div>
                        <div className="text-base font-bold text-blue-300 mt-0.5">
                          {currentInspectedModel.mae}
                        </div>
                      </div>
                      <div className="bg-[#0D1323] border border-[#1F2A44] p-3 rounded-xl text-center">
                        <div className="text-[10px] text-slate-400">RMSE</div>
                        <div className="text-base font-bold text-rose-300 mt-0.5">
                          {currentInspectedModel.rmse}
                        </div>
                      </div>
                    </div>

                    {Array.isArray(currentInspectedModel.metrics?.residuals) &&
                    currentInspectedModel.metrics.residuals.length > 0 ? (
                      <div className="rounded-xl border border-[#1F2A44] bg-[#0D1323] overflow-hidden">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#090E1A] border-b border-[#1F2A44] text-[10px] uppercase text-slate-400">
                            <tr>
                              <th className="p-2.5">Actual</th>
                              <th className="p-2.5">Predicted</th>
                              <th className="p-2.5 text-right">Residual</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#1F2A44]/50 font-mono">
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
              <div className="lg:col-span-6 rounded-2xl border border-[#1F2A44] bg-[#131B2E]/90 p-5 flex flex-col gap-4">
                <div className="pb-3 border-b border-[#1F2A44] flex items-center justify-between">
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
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ModelComparison;

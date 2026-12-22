import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  History,
  Search,
  Filter,
  Cpu,
  BarChart2,
  Eye,
  X,
  TrendingUp,
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import PageHeader from '../components/layout/PageHeader';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import { formatAlgorithmName } from '../utils/formatters';

export const TrainingHistory = () => {
  const navigate = useNavigate();
  const { trainingHistory, setSelectedModelId } = useDataset();

  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedRun, setSelectedRun] = useState(null);

  const clsCount = trainingHistory.filter((h) => h.problemType === 'Classification').length;
  const regCount = trainingHistory.filter((h) => h.problemType === 'Regression').length;

  const filteredHistory = trainingHistory.filter((h) => {
    const matchesSearch =
      h.modelName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      h.algorithm?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      h.datasetName?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === 'all' || h.problemType === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <PageHeader
        title="Training History & Audit Log"
        subtitle="Historical log of executed model training sessions, durations, and saved preprocessing checkpoints."
        actions={
          <Button variant="primary" size="sm" leftIcon={Cpu} onClick={() => navigate('/model-training')}>
            Train New Model
          </Button>
        }
      />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="neu-card p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-purple-600/10 border border-purple-500/30 text-purple-400">
            <History className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">Total Training Runs</div>
            <div className="text-xl font-extrabold text-white mt-0.5">{trainingHistory.length}</div>
          </div>
        </div>
        <div className="neu-card p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-600/10 border border-blue-500/30 text-blue-400">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">Classification Runs</div>
            <div className="text-xl font-extrabold text-white mt-0.5">{clsCount}</div>
          </div>
        </div>
        <div className="neu-card p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-600/10 border border-emerald-500/30 text-emerald-400">
            <BarChart2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">Regression Runs</div>
            <div className="text-xl font-extrabold text-white mt-0.5">{regCount}</div>
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="neu-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search runs by dataset or algorithm..."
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

        <div className="flex items-center gap-1 bg-[#10172A] p-1 rounded-xl border border-[#334670] shrink-0">
          <Filter className="w-3.5 h-3.5 text-slate-400 ml-2 mr-1 hidden sm:block" />
          {[
            { id: 'all', label: 'All', count: trainingHistory.length },
            { id: 'Classification', label: 'Classification', count: clsCount },
            { id: 'Regression', label: 'Regression', count: regCount },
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
                    active ? 'bg-white/20 text-white' : 'bg-[#151E32] text-slate-400 border border-[#2E3F66]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* History Table */}
      <div className="neu-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#10172A] border-b border-[#2E3F66] text-slate-400 font-semibold uppercase text-[10px]">
              <tr>
                <th className="p-3.5">Run ID</th>
                <th className="p-3.5">Dataset Name</th>
                <th className="p-3.5">Algorithm</th>
                <th className="p-3.5">Problem Type</th>
                <th className="p-3.5">Training Date</th>
                <th className="p-3.5">Duration</th>
                <th className="p-3.5">Metrics</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#283758] text-slate-200">
              {filteredHistory.length > 0 ? (
                filteredHistory.map((run) => {
                  const displayAlgo = formatAlgorithmName(run.algorithm || run.modelName);
                  const summaryMetric =
                    run.problemType === 'Classification'
                      ? `Accuracy: ${run.metrics?.accuracy ?? '—'}% | F1: ${run.metrics?.f1Score ?? '—'}%`
                      : `R²: ${run.metrics?.r2Score ?? '—'} | RMSE: ${run.metrics?.rmse ?? '—'}`;
                  return (
                    <tr key={run.id} className="hover:bg-[#18223B]/60 transition-colors">
                      <td className="p-3.5 font-mono text-purple-400 font-bold" title={run.id}>
                        {String(run.id).slice(0, 8)}
                      </td>
                      <td className="p-3.5 font-medium text-white">
                        <span className="block truncate max-w-[200px]" title={run.datasetName}>
                          {run.datasetName}
                        </span>
                      </td>
                      <td className="p-3.5 font-semibold text-slate-200">{displayAlgo}</td>
                      <td className="p-3.5">
                        <Badge variant={run.problemType === 'Classification' ? 'purple' : 'blue'} size="xs">
                          {run.problemType}
                        </Badge>
                      </td>
                      <td className="p-3.5 text-slate-400">{run.trainingDate}</td>
                      <td className="p-3.5 text-slate-400 font-mono">{run.duration || '3.2s'}</td>
                      <td className="p-3.5 font-mono text-emerald-400 font-semibold">
                        {summaryMetric}
                      </td>
                      <td className="p-3.5">
                        <Badge variant="green" size="xs">Completed</Badge>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedModelId(run.id);
                              navigate('/model-comparison');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#10172A] border border-[#334670] hover:border-blue-500/55 hover:bg-blue-600/20 text-slate-300 hover:text-blue-300 text-[11px] font-semibold transition-colors"
                            title="Open in Model Comparison"
                          >
                            <BarChart2 className="w-3.5 h-3.5" />
                            <span>Compare</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedRun({ ...run, displayAlgo })}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#10172A] border border-[#334670] hover:border-purple-500/55 hover:bg-purple-600/20 text-slate-300 hover:text-purple-300 text-[11px] font-semibold transition-colors"
                            title="Inspect Training Run"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Inspect</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    No training runs match your current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Run Inspection Modal */}
      {selectedRun && (
        <Modal
          isOpen={!!selectedRun}
          onClose={() => setSelectedRun(null)}
          title={`Training Run Details: ${String(selectedRun.id).slice(0, 8)}`}
          subtitle={`${selectedRun.displayAlgo || formatAlgorithmName(selectedRun.algorithm)} on ${selectedRun.datasetName}`}
          footer={
            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setSelectedModelId(selectedRun.id);
                  navigate('/model-comparison');
                }}
              >
                Open Comparison
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setSelectedRun(null)}>
                Close
              </Button>
            </div>
          }
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#10172A] p-3 rounded-lg border border-[#2E3F66]">
                <span className="text-slate-400 block text-[10px]">Algorithm:</span>
                <span className="font-bold text-white text-sm">
                  {selectedRun.displayAlgo || formatAlgorithmName(selectedRun.algorithm)}
                </span>
              </div>
              <div className="bg-[#10172A] p-3 rounded-lg border border-[#2E3F66]">
                <span className="text-slate-400 block text-[10px]">Elapsed Time:</span>
                <span className="font-bold text-emerald-400 text-sm">{selectedRun.duration}</span>
              </div>
            </div>

            {selectedRun.metrics?.preprocessing && (
              <div>
                <span className="font-bold text-slate-200 block mb-1">Preprocessing Recipe Used:</span>
                <pre className="p-3 rounded-lg bg-[#10172A] border border-[#2E3F66] text-blue-300 font-mono text-[11px] overflow-x-auto">
                  {JSON.stringify(selectedRun.metrics.preprocessing, null, 2)}
                </pre>
              </div>
            )}

            <div>
              <span className="font-bold text-slate-200 block mb-1">Hyperparameter Snapshot:</span>
              <pre className="p-3 rounded-lg bg-[#10172A] border border-[#2E3F66] text-purple-300 font-mono text-[11px] overflow-x-auto">
                {JSON.stringify(selectedRun.hyperparameters || {}, null, 2)}
              </pre>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default TrainingHistory;

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Database,
  Plus,
  LayoutGrid,
  Table as TableIcon,
  Search,
  Filter,
  Sparkles,
  Sliders,
  Cpu,
  Trash2,
  RefreshCw,
  X,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import PageHeader from '../components/layout/PageHeader';
import DatasetCard from '../components/datasets/DatasetCard';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import Badge from '../components/common/Badge';
import { formatDate } from '../utils/formatters';

export const Datasets = () => {
  const navigate = useNavigate();
  const {
    datasets,
    selectedDatasetId,
    setSelectedDatasetId,
    deleteDataset,
    isLoading,
    fetchError,
    refreshData,
  } = useDataset();

  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'table'
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all', 'Classification', 'Regression'
  const [datasetToDelete, setDatasetToDelete] = useState(null);

  const classificationCount = datasets.filter((d) => d.type === 'Classification').length;
  const regressionCount = datasets.filter((d) => d.type === 'Regression').length;

  // Filter datasets
  const filteredDatasets = datasets.filter((ds) => {
    const matchesSearch =
      ds.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (ds.description && ds.description.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesType = typeFilter === 'all' || ds.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const handleSelectDataset = (ds) => {
    setSelectedDatasetId(ds.id);
  };

  const handleExplore = (ds) => {
    setSelectedDatasetId(ds.id);
    navigate('/data-explorer');
  };

  const handlePreprocess = (ds) => {
    setSelectedDatasetId(ds.id);
    navigate('/preprocessing');
  };

  const handleTrain = (ds) => {
    setSelectedDatasetId(ds.id);
    navigate('/model-training');
  };

  const confirmDelete = () => {
    if (datasetToDelete) {
      deleteDataset(datasetToDelete.id);
      setDatasetToDelete(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <PageHeader
        title="Datasets Management"
        subtitle="Manage, inspect, and prepare tabular datasets for machine learning workflows."
        actions={
          <Button
            variant="primary"
            leftIcon={Plus}
            onClick={() => navigate('/upload-dataset')}
          >
            Upload New Dataset
          </Button>
        }
      />

      {/* Filter and View Controls Bar */}
      <div className="neu-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search datasets by name..."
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

        {/* Filter Pills & View Mode */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 shrink-0">
          <div className="flex items-center gap-1 bg-[#10172A] p-1 rounded-xl border border-[#334670]">
            <Filter className="w-3.5 h-3.5 text-slate-400 ml-2 mr-1 hidden sm:block" />
            {[
              { id: 'all', label: 'All', count: datasets.length },
              { id: 'Classification', label: 'Classification', count: classificationCount },
              { id: 'Regression', label: 'Regression', count: regressionCount },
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
                      : 'border-transparent text-slate-400 hover:text-white hover:bg-[#18223B]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                      active ? 'bg-white/20 text-white' : 'bg-[#151E32] text-slate-400 border border-[#2E3F66]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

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

      {/* Datasets View */}
      {isLoading && datasets.length === 0 ? (
        <div className="text-center py-16 neu-card p-8 max-w-md mx-auto">
          <Database className="w-12 h-12 text-purple-400 mx-auto mb-3 animate-pulse" />
          <h3 className="text-lg font-bold text-white">Loading Datasets...</h3>
          <p className="text-xs text-slate-400 mt-1">
            Syncing your datasets from Neon &amp; Supabase Storage. If Render just woke up, this takes a few seconds.
          </p>
        </div>
      ) : fetchError && datasets.length === 0 ? (
        <div className="text-center py-16 neu-card p-8 max-w-md mx-auto">
          <Database className="w-12 h-12 text-amber-400 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white">Could Not Reach Backend</h3>
          <p className="text-xs text-slate-400 mt-1 mb-4">{fetchError}</p>
          <Button variant="primary" leftIcon={RefreshCw} onClick={() => refreshData({ silent: false })}>
            Retry Sync
          </Button>
        </div>
      ) : filteredDatasets.length === 0 ? (
        <div className="text-center py-16 neu-card p-8 max-w-md mx-auto">
          <Database className="w-12 h-12 text-slate-500 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white">
            {datasets.length === 0 ? 'No Datasets Uploaded' : 'No Matching Datasets'}
          </h3>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            {datasets.length === 0
              ? 'Upload your first CSV dataset to begin exploring, preprocessing, and training models.'
              : 'Try adjusting your search query or problem type filter.'}
          </p>
          {datasets.length === 0 && (
            <Button variant="primary" leftIcon={Plus} onClick={() => navigate('/upload-dataset')}>
              Upload New Dataset
            </Button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredDatasets.map((ds) => (
            <DatasetCard
              key={ds.id}
              dataset={ds}
              isSelected={selectedDatasetId === ds.id}
              onSelect={() => handleSelectDataset(ds)}
              onExplore={() => handleExplore(ds)}
              onPreprocess={() => handlePreprocess(ds)}
              onTrain={() => handleTrain(ds)}
              onDelete={() => setDatasetToDelete(ds)}
            />
          ))}
        </div>
      ) : (
        <div className="neu-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#10172A] border-b border-[#2E3F66] text-slate-400 font-semibold uppercase text-[10px]">
                <tr>
                  <th className="p-3.5">Dataset Name</th>
                  <th className="p-3.5">Type</th>
                  <th className="p-3.5">Rows</th>
                  <th className="p-3.5">Columns</th>
                  <th className="p-3.5">Target</th>
                  <th className="p-3.5">Uploaded</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#283758] text-slate-200">
                {filteredDatasets.map((ds) => (
                  <tr key={ds.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="p-3.5 font-bold text-white">
                      <div className="flex items-center gap-2.5 max-w-xs">
                        <Database className="w-4 h-4 text-purple-400 shrink-0" />
                        <span className="truncate" title={ds.name}>{ds.name}</span>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <Badge variant={ds.type === 'Classification' ? 'purple' : 'blue'} size="xs">
                        {ds.type}
                      </Badge>
                    </td>
                    <td className="p-3.5 font-mono">{ds.rows?.toLocaleString()}</td>
                    <td className="p-3.5 font-mono">{ds.columns}</td>
                    <td className="p-3.5 text-purple-300 font-semibold">{ds.target || 'None'}</td>
                    <td className="p-3.5 text-slate-400">{formatDate(ds.uploadDate)}</td>
                    <td className="p-3.5">
                      <Badge variant="green" size="xs">Ready</Badge>
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleExplore(ds)}
                          className="p-1.5 rounded-lg bg-slate-800 border border-[#334670] hover:border-purple-500/55 hover:bg-purple-600/30 text-slate-300 hover:text-purple-300 transition-colors"
                          title="Data Explorer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handlePreprocess(ds)}
                          className="p-1.5 rounded-lg bg-slate-800 border border-[#334670] hover:border-blue-500/55 hover:bg-blue-600/30 text-slate-300 hover:text-blue-300 transition-colors"
                          title="Preprocessing"
                        >
                          <Sliders className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleTrain(ds)}
                          className="p-1.5 rounded-lg bg-slate-800 border border-[#334670] hover:border-emerald-500/55 hover:bg-emerald-600/30 text-slate-300 hover:text-emerald-300 transition-colors"
                          title="Train Model"
                        >
                          <Cpu className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDatasetToDelete(ds)}
                          className="p-1.5 rounded-lg border border-[#2E3F66] hover:border-rose-500/45 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                          title="Delete Dataset"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      <Modal
        isOpen={!!datasetToDelete}
        onClose={() => setDatasetToDelete(null)}
        title="Delete Dataset"
        subtitle="Remove the CSV dataset from your workspace."
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setDatasetToDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" leftIcon={Trash2} onClick={confirmDelete}>
              Confirm Delete
            </Button>
          </>
        }
      >
        <div className="space-y-3.5 text-xs">
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] text-slate-400">Selected dataset</div>
              <div className="font-bold text-white truncate">{datasetToDelete?.name}</div>
            </div>
          </div>

          <div className="rounded-xl border border-[#2E3F66] bg-[#0D1323]/60 divide-y divide-[#2E3F66]">
            <div className="p-3 flex items-start gap-2.5">
              <Trash2 className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-rose-300">Permanently Removed</div>
                <p className="text-slate-400 mt-0.5">
                  The raw CSV file in cloud storage and its saved preprocessing recipe.
                </p>
              </div>
            </div>
            <div className="p-3 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-emerald-400">Safely Preserved</div>
                <p className="text-slate-400 mt-0.5">
                  All saved models trained on this dataset and their prediction history will be kept.
                </p>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Datasets;

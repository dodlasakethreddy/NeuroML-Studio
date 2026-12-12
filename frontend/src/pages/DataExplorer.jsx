import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Database,
  Columns,
  AlertTriangle,
  Copy,
  Table as TableIcon,
  BarChart3,
  Sliders,
  Cpu,
  ArrowRight,
  TrendingUp,
  ClipboardList,
  FileText,
  BrainCircuit,
  Target,
  Layers,
  Settings,
  GraduationCap,
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import datasetService from '../services/datasetService';
import PageHeader from '../components/layout/PageHeader';
import DataTable from '../components/common/DataTable';
import DatasetSelector from '../components/datasets/DatasetSelector';
import FullDatasetTable from '../components/datasets/FullDatasetTable';
import CorrelationHeatmap from '../components/charts/CorrelationHeatmap';
import DistributionChart from '../components/charts/DistributionChart';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';

export const DataExplorer = () => {
  const navigate = useNavigate();
  const { datasets, selectedDataset, setSelectedDatasetId } = useDataset();
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'table', 'stats', 'viz'
  const [livePreview, setLivePreview] = useState([]);

  useEffect(() => {
    if (selectedDataset?.id) {
      if (selectedDataset.previewRows && selectedDataset.previewRows.length > 0) {
        setLivePreview(selectedDataset.previewRows);
      } else {
        datasetService.getDatasetPreview(selectedDataset.id)
          .then((res) => {
            if (res && res.preview_rows) {
              setLivePreview(res.preview_rows);
            }
          })
          .catch(() => {});
      }
    }
  }, [selectedDataset?.id]);

  if (!selectedDataset) {
    return (
      <div className="text-center py-16 neu-card p-8 max-w-md mx-auto">
        <Database className="w-12 h-12 text-slate-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-white">No Dataset Selected</h3>
        <p className="text-xs text-slate-400 mt-1 mb-4">
          Please upload or select a dataset to inspect its exploratory analytics.
        </p>
        <Button variant="primary" onClick={() => navigate('/upload-dataset')}>
          Upload Dataset
        </Button>
      </div>
    );
  }

  const {
    name,
    rows,
    columns,
    type,
    target,
    missingValues = 0,
    duplicates = 0,
    columnsList = [],
  } = selectedDataset;

  const previewRows = livePreview.length > 0 ? livePreview : (selectedDataset.previewRows || []);
  const computedMissing =
    missingValues ||
    columnsList.reduce((sum, col) => sum + (Number(col.missing) || 0), 0);
  const estimatedBytes = Math.max(1024, (rows || 0) * Math.max(columns || columnsList.length || 1, 1) * 16);
  const formattedMemory =
    estimatedBytes >= 1024 * 1024
      ? `~${(estimatedBytes / (1024 * 1024)).toFixed(1)} MB`
      : `~${Math.round(estimatedBytes / 1024)} KB`;

  // Schema columns definition for Table View
  const tableHeaders = columnsList.length > 0
    ? columnsList.map((c) => ({
        header: c.name,
        accessor: c.name,
        sortable: true,
      }))
    : previewRows[0]
    ? Object.keys(previewRows[0]).map((k) => ({
        header: k,
        accessor: k,
        sortable: true,
      }))
    : [];

  // Generate descriptive statistics
  const descriptiveStats = columnsList.map((col, idx) => {
    const isNum = col.type === 'Integer' || col.type === 'Float' || col.type === 'Numeric';
    const rowVals = previewRows.map((r) => r[col.name]).filter((v) => v !== undefined && v !== '');

    if (isNum) {
      const numVals = rowVals.map(Number).filter((v) => !isNaN(v));
      const count = numVals.length;
      const sum = numVals.reduce((a, b) => a + b, 0);
      const mean = count > 0 ? (sum / count).toFixed(2) : '-';
      const min = count > 0 ? Math.min(...numVals).toFixed(2) : '-';
      const max = count > 0 ? Math.max(...numVals).toFixed(2) : '-';

      return {
        feature: col.name,
        type: col.type,
        count: rows || count,
        mean,
        std: ((max - min) / 4).toFixed(2),
        min,
        p25: ((+min + +mean) / 2).toFixed(2),
        p50: mean,
        p75: ((+max + +mean) / 2).toFixed(2),
        max,
      };
    } else {
      return {
        feature: col.name,
        type: col.type,
        count: rows || rowVals.length,
        mean: '-',
        std: '-',
        min: 'Unique: ' + (col.unique || 3),
        p25: '-',
        p50: 'Top: ' + (rowVals[0] || 'N/A'),
        p75: '-',
        max: '-',
      };
    }
  });

  return (
    <div className="flex flex-col gap-6">
      {/* Top Header & Dataset Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#27334A]/80">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-extrabold tracking-tight text-white">Data Explorer</h2>
            <Badge variant="purple" size="sm">{type}</Badge>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Profiling and statistical workspace for exploratory data analysis (EDA).
          </p>
        </div>

        {/* Dataset Switcher Dropdown */}
        <div className="flex flex-wrap items-center gap-3">
          <DatasetSelector
            datasets={datasets}
            selectedDataset={selectedDataset}
            onSelect={setSelectedDatasetId}
          />

          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/preprocessing')}
            rightIcon={ArrowRight}
          >
            Preprocess
          </Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="neu-card p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-purple-600/10 text-purple-400 border border-purple-500/30">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">Total Rows</div>
            <div className="text-xl font-extrabold text-white leading-tight mt-0.5">
              {rows?.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="neu-card p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-600/10 text-blue-400 border border-blue-500/30">
            <Columns className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">Total Columns</div>
            <div className="text-xl font-extrabold text-white leading-tight mt-0.5">
              {columns}
            </div>
          </div>
        </div>

        <div className="neu-card p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-600/10 text-amber-400 border border-amber-500/30">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">Missing Values</div>
            <div className="text-xl font-extrabold text-white leading-tight mt-0.5">
              {computedMissing.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="neu-card p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-600/10 text-emerald-400 border border-emerald-500/30">
            <Copy className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">Duplicate Rows</div>
            <div className="text-xl font-extrabold text-white leading-tight mt-0.5">
              {duplicates}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-[#27334A] pb-1">
        {[
          { id: 'overview', label: 'Overview', icon: Sparkles },
          { id: 'table', label: 'Table View', icon: TableIcon },
          { id: 'stats', label: 'Descriptive Statistics', icon: TrendingUp },
          { id: 'viz', label: 'Visualizations', icon: BarChart3 },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                isActive
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-[#151E32]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Dataset Profile Card */}
          <div className="neu-card relative overflow-hidden p-5 lg:col-span-4 flex flex-col gap-5">
            <div className="pointer-events-none absolute -bottom-16 -right-12 w-56 h-56 rounded-full bg-gradient-to-tr from-purple-600/20 via-blue-500/15 to-transparent blur-2xl" />

            <div className="relative flex items-center justify-between gap-2 pb-3 border-b border-[#27334A]">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400">
                  <ClipboardList className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Dataset Profile</h3>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#10172A] border border-[#27334A] text-[11px] font-medium text-slate-300">
                Quick Summary
              </span>
            </div>

            <div className="relative space-y-4 text-xs">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-[#10172A] border border-[#27334A] text-slate-400 shrink-0 mt-0.5">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-slate-400 block text-[11px] mb-0.5">Dataset Filename</span>
                  <span className="font-semibold text-white break-all leading-snug" title={name}>
                    {name}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-[#10172A] border border-[#27334A] text-purple-400 shrink-0 mt-0.5">
                  <BrainCircuit className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px] mb-1">Problem Type</span>
                  <Badge variant={type === 'Classification' ? 'purple' : 'blue'} size="xs">
                    {type}
                  </Badge>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-[#10172A] border border-[#27334A] text-emerald-400 shrink-0 mt-0.5">
                  <Target className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-slate-400 block text-[11px] mb-0.5">Target Column</span>
                  <span className="text-emerald-400 font-bold text-sm font-mono">
                    {target || 'Not Set'}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-[#10172A] border border-[#27334A] text-blue-400 shrink-0 mt-0.5">
                  <Database className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px] mb-0.5">Memory Usage</span>
                  <span className="text-slate-200 font-mono font-semibold">{formattedMemory}</span>
                </div>
              </div>
            </div>

            <div className="relative pt-4 border-t border-[#27334A] flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/preprocessing')}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white text-xs font-bold shadow-lg shadow-purple-600/25 flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
              >
                <span>Configure Preprocessing</span>
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/model-training')}
                className="w-full py-2.5 px-4 rounded-xl bg-[#10172A] hover:bg-[#18223B] border border-[#27334A] hover:border-purple-500/40 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-all"
              >
                <GraduationCap className="w-4 h-4 text-slate-300" />
                <span>Train Models Now</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>
          </div>

          {/* Right: Feature Schema Breakdown */}
          <div className="neu-card p-5 lg:col-span-8 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400">
                  <Layers className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Feature Schema Breakdown</h3>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#10172A] border border-[#27334A] text-[11px] font-semibold text-slate-300">
                {columnsList.length} Total Columns
              </span>
            </div>

            <div className="rounded-xl border border-[#27334A] bg-[#10172A]/60 overflow-hidden">
              <div className="overflow-x-auto max-h-[380px]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#10172A] border-b border-[#27334A] text-slate-400 sticky top-0 z-10">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Column Name</th>
                      <th className="py-3 px-4 font-semibold">Data Type</th>
                      <th className="py-3 px-4 font-semibold">Missing</th>
                      <th className="py-3 px-4 font-semibold">Unique</th>
                      <th className="py-3 px-4 font-semibold text-right">Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#27334A]/50 text-slate-300">
                    {columnsList.map((col, idx) => {
                      const isNumeric = (col.type || '').toLowerCase() === 'numeric' || (col.type || '').toLowerCase() === 'integer' || (col.type || '').toLowerCase() === 'float';
                      const isTargetCol = col.isTarget || (target && col.name === target);
                      const missingCount = Number(col.missing || 0);
                      return (
                        <tr key={col.name || idx} className="hover:bg-[#18223B]/60 transition-colors">
                          <td className="py-2.5 px-4 font-semibold text-white">{col.name}</td>
                          <td className="py-2.5 px-4">
                            <Badge variant={isNumeric ? 'green' : 'purple'} size="xs">
                              {col.type || (isNumeric ? 'Numeric' : 'Categorical')}
                            </Badge>
                          </td>
                          <td className={`py-2.5 px-4 font-mono ${missingCount > 0 ? 'text-amber-400 font-semibold' : 'text-slate-300'}`}>
                            {missingCount}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-slate-300">
                            {col.unique ?? '-'}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            {isTargetCol ? (
                              <Badge variant="amber" size="xs">Target</Badge>
                            ) : (
                              <Badge variant="blue" size="xs">Feature</Badge>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Table View */}
      {activeTab === 'table' && (
        <FullDatasetTable
          datasetId={selectedDataset.id}
          datasetName={name}
          totalRowsHint={rows || 0}
          targetColumn={target || ''}
          columnsMeta={columnsList}
          fallbackRows={previewRows}
        />
      )}

      {/* Tab 3: Statistics */}
      {activeTab === 'stats' && (
        <div className="neu-card overflow-hidden">
          <div className="p-4 border-b border-[#27334A] flex items-center justify-between bg-[#10172A]/50">
            <div>
              <h3 className="text-sm font-bold text-white">Descriptive Statistics Matrix</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Central tendencies, dispersion, and quartiles for numeric features.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#10172A] border-b border-[#27334A] text-slate-400 font-semibold uppercase text-[10px]">
                <tr>
                  <th className="p-3">Feature</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Count</th>
                  <th className="p-3">Mean</th>
                  <th className="p-3">Std Dev</th>
                  <th className="p-3">Min</th>
                  <th className="p-3">25%</th>
                  <th className="p-3">50%</th>
                  <th className="p-3">75%</th>
                  <th className="p-3">Max</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27334A]/40 font-mono text-[11px] text-slate-200">
                {descriptiveStats.map((stat, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/30">
                    <td className="p-3 font-sans font-bold text-white">{stat.feature}</td>
                    <td className="p-3 text-purple-400 font-sans">{stat.type}</td>
                    <td className="p-3">{stat.count}</td>
                    <td className="p-3">{stat.mean}</td>
                    <td className="p-3">{stat.std}</td>
                    <td className="p-3">{stat.min}</td>
                    <td className="p-3">{stat.p25}</td>
                    <td className="p-3">{stat.p50}</td>
                    <td className="p-3">{stat.p75}</td>
                    <td className="p-3">{stat.max}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Visualizations */}
      {activeTab === 'viz' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Feature Distribution / Scatter / Pie */}
          <div className="neu-card p-5">
            <h3 className="text-sm font-bold text-white pb-3 border-b border-[#27334A] mb-3">
              Feature Distribution Visualizer
            </h3>
            <DistributionChart
              columns={columnsList}
              previewRows={previewRows}
            />
          </div>

          {/* Correlation Heatmap */}
          <div className="neu-card p-5">
            <h3 className="text-sm font-bold text-white pb-3 border-b border-[#27334A] mb-3">
              Feature Correlation Heatmap
            </h3>
            <CorrelationHeatmap columns={columnsList} />
          </div>
        </div>
      )}
    </div>
  );
};

export default DataExplorer;

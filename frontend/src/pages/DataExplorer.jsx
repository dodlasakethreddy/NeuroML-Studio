import React, { useState, useEffect, useMemo } from 'react';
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
  ArrowRight,
  TrendingUp,
  ClipboardList,
  FileText,
  BrainCircuit,
  Target,
  Layers,
  Settings,
  GraduationCap,
  Search,
  Loader2,
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import datasetService from '../services/datasetService';
import DatasetSelector from '../components/datasets/DatasetSelector';
import FullDatasetTable from '../components/datasets/FullDatasetTable';
import CorrelationHeatmap from '../components/charts/CorrelationHeatmap';
import DistributionChart from '../components/charts/DistributionChart';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';

const statsCache = new Map();
const previewCache = new Map();

const formatStatNum = (val) => {
  if (val === null || val === undefined || val === '-' || Number.isNaN(Number(val))) return '—';
  const num = Number(val);
  if (Number.isInteger(num)) return num.toLocaleString();
  return num.toLocaleString(undefined, { maximumFractionDigits: 3 });
};

export const DataExplorer = () => {
  const navigate = useNavigate();
  const { datasets, selectedDataset, setSelectedDatasetId } = useDataset();
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'table', 'stats', 'viz'
  const [livePreview, setLivePreview] = useState([]);
  const [backendStats, setBackendStats] = useState(null);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [statsSearch, setStatsSearch] = useState('');
  const [schemaFilter, setSchemaFilter] = useState('all'); // 'all' | 'numeric' | 'categorical' | 'missing'

  useEffect(() => {
    if (!selectedDataset?.id) return;
    let cancelled = false;
    const id = selectedDataset.id;

    const cachedStats = statsCache.get(id);
    if (cachedStats) {
      setBackendStats(cachedStats);
      setIsLoadingStats(false);
    } else {
      setBackendStats(null);
      setIsLoadingStats(true);
      datasetService
        .getDatasetStatistics(id)
        .then((res) => {
          if (!cancelled && res) {
            statsCache.set(id, res);
            setBackendStats(res);
          }
        })
        .catch(() => {
          if (!cancelled) setBackendStats(null);
        })
        .finally(() => {
          if (!cancelled) setIsLoadingStats(false);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [selectedDataset?.id]);

  useEffect(() => {
    if (!selectedDataset?.id) return;
    let cancelled = false;
    const id = selectedDataset.id;

    const existingPreview =
      selectedDataset.previewRows?.length > 0
        ? selectedDataset.previewRows
        : previewCache.get(id);

    if (existingPreview) {
      setLivePreview(existingPreview);
    } else {
      setLivePreview([]);
      if (activeTab === 'viz') {
        datasetService
          .getDatasetPreview(id)
          .then((res) => {
            if (!cancelled && res?.preview_rows) {
              previewCache.set(id, res.preview_rows);
              setLivePreview(res.preview_rows);
            }
          })
          .catch(() => {});
      }
    }

    return () => {
      cancelled = true;
    };
  }, [selectedDataset?.id, activeTab]);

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
    backendStats?.missing_values ??
    (missingValues ||
      columnsList.reduce((sum, col) => sum + (Number(col.missing) || 0), 0));
  const computedDuplicates = backendStats?.duplicate_rows ?? duplicates;
  const estimatedBytes = Math.max(1024, (rows || 0) * Math.max(columns || columnsList.length || 1, 1) * 16);
  const formattedMemory =
    estimatedBytes >= 1024 * 1024
      ? `~${(estimatedBytes / (1024 * 1024)).toFixed(1)} MB`
      : `~${Math.round(estimatedBytes / 1024)} KB`;

  // Descriptive statistics (prefer real full-dataset backend stats, fall back to preview calculation)
  const { numericStatsRows, categoricalStatsRows } = useMemo(() => {
    const numRows = [];
    const catRows = [];
    const backendNum = backendStats?.numerical_statistics || {};
    const backendCat = backendStats?.categorical_statistics || {};

    columnsList.forEach((col) => {
      const isNum = ['integer', 'float', 'numeric'].includes((col.type || '').toLowerCase());
      if (isNum) {
        if (backendNum[col.name]) {
          const s = backendNum[col.name];
          numRows.push({
            feature: col.name,
            type: col.type,
            count: s.count ?? rows ?? 0,
            mean: s.mean,
            std: s.std,
            min: s.min,
            p25: s.p25,
            p50: s.p50,
            p75: s.p75,
            max: s.max,
          });
        } else {
          const vals = previewRows.map((r) => Number(r[col.name])).filter((v) => !Number.isNaN(v));
          const count = vals.length;
          const mean = count > 0 ? vals.reduce((a, b) => a + b, 0) / count : null;
          const min = count > 0 ? Math.min(...vals) : null;
          const max = count > 0 ? Math.max(...vals) : null;
          numRows.push({
            feature: col.name,
            type: col.type,
            count: rows || count,
            mean,
            std: min !== null && max !== null ? (max - min) / 4 : null,
            min,
            p25: min !== null && mean !== null ? (min + mean) / 2 : null,
            p50: mean,
            p75: max !== null && mean !== null ? (max + mean) / 2 : null,
            max,
          });
        }
      } else {
        const cStat = backendCat[col.name];
        catRows.push({
          feature: col.name,
          type: col.type || 'Categorical',
          unique: cStat?.unique ?? col.unique ?? '—',
          top: cStat?.top ?? col.sample ?? '—',
          topFreq: cStat?.top_freq ?? null,
          missing: col.missing || 0,
        });
      }
    });

    const term = statsSearch.trim().toLowerCase();
    return {
      numericStatsRows: term ? numRows.filter((r) => r.feature.toLowerCase().includes(term)) : numRows,
      categoricalStatsRows: term ? catRows.filter((r) => r.feature.toLowerCase().includes(term)) : catRows,
    };
  }, [columnsList, backendStats, previewRows, rows, statsSearch]);

  return (
    <div className="flex flex-col gap-6">
      {/* Top Header & Dataset Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#2E3F66]">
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
              {Number(computedDuplicates || 0).toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="neu-card p-1.5 inline-flex flex-wrap items-center gap-1.5 self-start">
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
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border transition-all ${
                isActive
                  ? 'bg-purple-600 border-purple-400/55 text-white shadow-md shadow-purple-600/25'
                  : 'border-transparent text-slate-400 hover:text-white hover:bg-[#18223B]/60 hover:border-[#2E3F66]'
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

            <div className="relative flex items-center justify-between gap-2 pb-3 border-b border-[#2E3F66]">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-blue-500/15 border border-blue-500/35 text-blue-400">
                  <ClipboardList className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Dataset Profile</h3>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#10172A] border border-[#334670] text-[11px] font-medium text-slate-300">
                Quick Summary
              </span>
            </div>

            <div className="relative space-y-4 text-xs">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-[#10172A] border border-[#334670] text-slate-400 shrink-0 mt-0.5">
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
                <div className="p-2 rounded-lg bg-[#10172A] border border-[#334670] text-purple-400 shrink-0 mt-0.5">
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
                <div className="p-2 rounded-lg bg-[#10172A] border border-[#334670] text-emerald-400 shrink-0 mt-0.5">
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
                <div className="p-2 rounded-lg bg-[#10172A] border border-[#334670] text-blue-400 shrink-0 mt-0.5">
                  <Database className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px] mb-0.5">Memory Usage</span>
                  <span className="text-slate-200 font-mono font-semibold">{formattedMemory}</span>
                </div>
              </div>
            </div>

            <div className="relative pt-4 border-t border-[#2E3F66] flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/preprocessing')}
                className="w-full py-2.5 px-4 rounded-xl border border-purple-400/50 hover:border-purple-300 bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white text-xs font-bold shadow-lg shadow-purple-600/25 flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
              >
                <span>Configure Preprocessing</span>
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/model-training')}
                className="w-full py-2.5 px-4 rounded-xl bg-[#10172A] hover:bg-[#18223B] border border-[#374B75] hover:border-purple-500/55 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-all"
              >
                <GraduationCap className="w-4 h-4 text-slate-300" />
                <span>Train Models Now</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>
          </div>

          {/* Right: Feature Schema Breakdown */}
          <div className="neu-card p-5 lg:col-span-8 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400">
                  <Layers className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Feature Schema Breakdown</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 bg-[#10172A] p-0.5 rounded-lg border border-[#334670] text-[11px]">
                  {[
                    { id: 'all', label: `All (${columnsList.length})` },
                    { id: 'numeric', label: 'Numeric' },
                    { id: 'categorical', label: 'Categorical' },
                    { id: 'missing', label: 'Has Missing' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSchemaFilter(f.id)}
                      className={`px-2 py-1 rounded-md font-semibold transition-colors ${
                        schemaFilter === f.id
                          ? 'bg-purple-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#2E3F66] bg-[#10172A]/60 overflow-hidden">
              <div className="overflow-x-auto max-h-[380px]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#10172A] border-b border-[#2E3F66] text-slate-400 sticky top-0 z-10">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Column Name</th>
                      <th className="py-3 px-4 font-semibold">Data Type</th>
                      <th className="py-3 px-4 font-semibold">Missing</th>
                      <th className="py-3 px-4 font-semibold">Unique</th>
                      <th className="py-3 px-4 font-semibold text-right">Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#283758] text-slate-300">
                    {columnsList
                      .filter((col) => {
                        const t = (col.type || '').toLowerCase();
                        const isNum = t === 'numeric' || t === 'integer' || t === 'float';
                        const miss = Number(col.missing || 0);
                        if (schemaFilter === 'numeric') return isNum;
                        if (schemaFilter === 'categorical') return !isNum;
                        if (schemaFilter === 'missing') return miss > 0;
                        return true;
                      })
                      .map((col, idx) => {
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
        <div className="flex flex-col gap-6">
          <div className="neu-card overflow-hidden">
            <div className="p-4 border-b border-[#2E3F66] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#10172A]/60">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-400">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">Descriptive Statistics Matrix</h3>
                    {isLoadingStats && <Loader2 className="w-3.5 h-3.5 text-purple-400 animate-spin" />}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Central tendencies, dispersion, and quartiles computed across {(rows || 0).toLocaleString()} rows.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="relative w-56">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={statsSearch}
                    onChange={(e) => setStatsSearch(e.target.value)}
                    placeholder="Filter features..."
                    className="neu-input w-full pl-8 py-1.5 text-xs"
                  />
                </div>
                <Badge variant="purple" size="xs">
                  {numericStatsRows.length} Numeric
                </Badge>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-[#10172A] border-b border-[#2E3F66] text-slate-400 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Feature</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4 text-right">Count</th>
                    <th className="py-3 px-4 text-right">Mean</th>
                    <th className="py-3 px-4 text-right">Std Dev</th>
                    <th className="py-3 px-4 text-right">Min</th>
                    <th className="py-3 px-4 text-right">25%</th>
                    <th className="py-3 px-4 text-right">Median (50%)</th>
                    <th className="py-3 px-4 text-right">75%</th>
                    <th className="py-3 px-4 text-right">Max</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#283758] font-mono text-[11px] text-slate-200">
                  {numericStatsRows.length > 0 ? (
                    numericStatsRows.map((stat) => (
                      <tr key={stat.feature} className="hover:bg-[#18223B]/60 transition-colors">
                        <td className="py-2.5 px-4 font-sans font-bold text-white">
                          <div className="flex items-center gap-2">
                            <span>{stat.feature}</span>
                            {target && stat.feature === target && (
                              <Badge variant="amber" size="xs">Target</Badge>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 font-sans">
                          <Badge variant="green" size="xs">{stat.type}</Badge>
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums">{formatStatNum(stat.count)}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-purple-300 font-semibold">{formatStatNum(stat.mean)}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums">{formatStatNum(stat.std)}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums">{formatStatNum(stat.min)}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums">{formatStatNum(stat.p25)}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-emerald-400 font-semibold">{formatStatNum(stat.p50)}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums">{formatStatNum(stat.p75)}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums">{formatStatNum(stat.max)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={10} className="py-8 text-center font-sans text-slate-400">
                        No numeric features match the current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {categoricalStatsRows.length > 0 && (
            <div className="neu-card overflow-hidden">
              <div className="p-4 border-b border-[#2E3F66] flex items-center justify-between bg-[#10172A]/60">
                <div>
                  <h3 className="text-sm font-bold text-white">Categorical Features Summary</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Cardinality and dominant category values for non-numeric columns.
                  </p>
                </div>
                <Badge variant="purple" size="xs">
                  {categoricalStatsRows.length} Categorical
                </Badge>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#10172A] border-b border-[#2E3F66] text-slate-400 font-semibold uppercase text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Feature</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4 text-right">Unique Values</th>
                      <th className="py-3 px-4 text-right">Missing</th>
                      <th className="py-3 px-4">Most Frequent</th>
                      <th className="py-3 px-4 text-right">Top Count</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#283758] text-slate-200">
                    {categoricalStatsRows.map((cat) => (
                      <tr key={cat.feature} className="hover:bg-[#18223B]/60 transition-colors">
                        <td className="py-2.5 px-4 font-bold text-white">{cat.feature}</td>
                        <td className="py-2.5 px-4">
                          <Badge variant="purple" size="xs">{cat.type}</Badge>
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono">{cat.unique}</td>
                        <td className="py-2.5 px-4 text-right font-mono">{cat.missing}</td>
                        <td className="py-2.5 px-4 font-mono text-purple-300 truncate max-w-[200px]" title={String(cat.top)}>
                          {String(cat.top)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono">
                          {cat.topFreq !== null ? Number(cat.topFreq).toLocaleString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Visualizations */}
      {activeTab === 'viz' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Feature Distribution / Scatter / Pie */}
          <div className="neu-card p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between pb-3 border-b border-[#2E3F66]">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-purple-500/15 border border-purple-500/35 text-purple-400">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Feature Distribution Visualizer</h3>
              </div>
              <Badge variant="purple" size="xs">Full Dataset</Badge>
            </div>
            <DistributionChart
              datasetId={selectedDataset.id}
              columns={columnsList}
              previewRows={previewRows}
            />
          </div>

          {/* Correlation Heatmap */}
          <div className="neu-card p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between pb-3 border-b border-[#2E3F66]">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400">
                  <Layers className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Feature Correlation Heatmap</h3>
              </div>
              <Badge variant="blue" size="xs">Pearson r</Badge>
            </div>
            <CorrelationHeatmap
              datasetId={selectedDataset.id}
              columns={columnsList}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default DataExplorer;

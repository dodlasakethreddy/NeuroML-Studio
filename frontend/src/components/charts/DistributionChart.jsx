import React, { useState, useEffect, useMemo } from 'react';
import {
  BarChart,
  Bar,
  ScatterChart,
  Scatter,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { BarChart3, Loader2 } from 'lucide-react';
import datasetService from '../../services/datasetService';

const distCache = new Map();
const scatterCache = new Map();

export const DistributionChart = ({
  datasetId = null,
  columns = [],
  previewRows = [],
}) => {
  const [selectedColumn, setSelectedColumn] = useState(columns[0]?.name || '');
  const [chartMode, setChartMode] = useState('histogram'); // 'histogram', 'scatter', 'pie'
  const [secondaryCol, setSecondaryCol] = useState(columns[1]?.name || columns[0]?.name || '');
  const [backendDist, setBackendDist] = useState(null);
  const [isLoadingDist, setIsLoadingDist] = useState(false);
  const [backendScatter, setBackendScatter] = useState(null);
  const [scatterMeta, setScatterMeta] = useState(null);
  const [isLoadingScatter, setIsLoadingScatter] = useState(false);

  // Sync selected columns when dataset changes
  useEffect(() => {
    if (columns.length > 0) {
      if (!columns.some((c) => c.name === selectedColumn)) {
        setSelectedColumn(columns[0].name);
      }
      if (!columns.some((c) => c.name === secondaryCol)) {
        setSecondaryCol(columns[1]?.name || columns[0].name);
      }
    }
  }, [datasetId, columns]);

  // Fetch full-dataset distribution from backend when available (with client cache)
  useEffect(() => {
    if (!datasetId || !selectedColumn || chartMode === 'scatter') return;
    const cacheKey = `${datasetId}|${selectedColumn}`;
    const cached = distCache.get(cacheKey);
    if (cached) {
      setBackendDist(cached);
      setIsLoadingDist(false);
      return;
    }
    let cancelled = false;
    setIsLoadingDist(true);
    datasetService
      .getDatasetDistribution(datasetId, selectedColumn)
      .then((res) => {
        if (!cancelled && Array.isArray(res?.distribution)) {
          distCache.set(cacheKey, res.distribution);
          setBackendDist(res.distribution);
        }
      })
      .catch(() => {
        if (!cancelled) setBackendDist(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingDist(false);
      });
    return () => {
      cancelled = true;
    };
  }, [datasetId, selectedColumn, chartMode]);

  // Fetch full-dataset sampled scatter points when in scatter mode
  useEffect(() => {
    if (!datasetId || !selectedColumn || !secondaryCol || chartMode !== 'scatter') return;
    const cacheKey = `${datasetId}|${selectedColumn}|${secondaryCol}|500`;
    const cached = scatterCache.get(cacheKey);
    if (cached) {
      setBackendScatter(cached.points);
      setScatterMeta({ total: cached.total_valid_points, sampled: cached.sampled_points });
      setIsLoadingScatter(false);
      return;
    }
    let cancelled = false;
    setIsLoadingScatter(true);
    datasetService
      .getDatasetScatter(datasetId, selectedColumn, secondaryCol, 500)
      .then((res) => {
        if (!cancelled && Array.isArray(res?.points)) {
          scatterCache.set(cacheKey, res);
          setBackendScatter(res.points);
          setScatterMeta({
            total: res.total_valid_points ?? res.points.length,
            sampled: res.sampled_points ?? res.points.length,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBackendScatter(null);
          setScatterMeta(null);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingScatter(false);
      });
    return () => {
      cancelled = true;
    };
  }, [datasetId, selectedColumn, secondaryCol, chartMode]);

  const COLORS = ['#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', '#EC4899', '#06B6D4', '#84CC16'];

  // Histogram / Frequency Data (prefer full-dataset backend distribution, fall back to preview rows)
  const distData = useMemo(() => {
    if (Array.isArray(backendDist) && backendDist.length > 0) {
      return backendDist.slice(0, 15);
    }
    if (!previewRows || previewRows.length === 0 || !selectedColumn) return [];
    const counts = {};
    previewRows.forEach((r) => {
      const val = r[selectedColumn];
      const key = val !== undefined && val !== null && val !== '' ? String(val) : 'Missing';
      counts[key] = (counts[key] || 0) + 1;
    });

    return Object.entries(counts)
      .slice(0, 15)
      .map(([name, count]) => ({
        name,
        count,
      }));
  }, [backendDist, previewRows, selectedColumn]);

  // Scatter plot data (prefer full-dataset backend sample, fall back to preview rows)
  const scatterData = useMemo(() => {
    if (Array.isArray(backendScatter) && backendScatter.length > 0) {
      return backendScatter;
    }
    if (!previewRows || previewRows.length === 0) return [];
    return previewRows
      .map((r, i) => ({
        x: Number(r[selectedColumn]),
        y: Number(r[secondaryCol]),
        id: i,
      }))
      .filter((pt) => !Number.isNaN(pt.x) && !Number.isNaN(pt.y));
  }, [backendScatter, previewRows, selectedColumn, secondaryCol]);

  return (
    <div className="flex flex-col gap-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#10172A]/60 p-3 rounded-xl border border-[#2E3F66]">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-semibold">Feature:</span>
            <select
              value={selectedColumn}
              onChange={(e) => setSelectedColumn(e.target.value)}
              className="neu-input text-xs py-1.5 px-2.5"
            >
              {columns.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} ({c.type})
                </option>
              ))}
            </select>
          </div>

          {chartMode === 'scatter' && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-semibold">Y-Axis:</span>
              <select
                value={secondaryCol}
                onChange={(e) => setSecondaryCol(e.target.value)}
                className="neu-input text-xs py-1.5 px-2.5"
              >
                {columns.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {(isLoadingDist || isLoadingScatter) && (
            <Loader2 className="w-3.5 h-3.5 text-purple-400 animate-spin" />
          )}

          {chartMode === 'scatter' && scatterMeta && !isLoadingScatter && (
            <span className="px-2 py-0.5 rounded-full bg-[#0D1323] border border-[#334670] text-[10px] font-mono text-slate-300">
              {scatterMeta.sampled.toLocaleString()} of {scatterMeta.total.toLocaleString()} pts
            </span>
          )}
        </div>

        {/* Chart Mode Toggle */}
        <div className="flex items-center gap-1 bg-[#10172A] p-1 rounded-xl border border-[#334670] text-xs">
          {[
            { id: 'histogram', label: 'Bar / Histogram' },
            { id: 'scatter', label: 'Scatter 2D' },
            { id: 'pie', label: 'Pie Chart' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setChartMode(m.id)}
              className={`px-3 py-1.5 rounded-lg border font-semibold transition-all ${
                chartMode === m.id
                  ? 'bg-purple-600 border-purple-400/50 text-white shadow-sm'
                  : 'border-transparent text-slate-400 hover:text-white hover:bg-[#18223B]/60'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chart Output */}
      <div className="rounded-xl border border-[#2E3F66] bg-[#10172A]/40 p-3" style={{ width: '100%', height: 330 }}>
        {chartMode === 'scatter' && scatterData.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-xs text-slate-400 gap-2">
            <BarChart3 className="w-7 h-7 text-slate-500" />
            <span>Select two numeric features to plot a 2D scatter relationship.</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {chartMode === 'histogram' ? (
              <BarChart data={distData} margin={{ top: 16, right: 16, left: -12, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27334A" vertical={false} opacity={0.45} />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} angle={-20} textAnchor="end" height={48} />
                <YAxis stroke="#94A3B8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#151E32',
                    borderColor: '#27334A',
                    borderRadius: '0.75rem',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: '#F8FAFC' }}
                />
                <Bar dataKey="count" fill="#8B5CF6" radius={[6, 6, 0, 0]}>
                  {distData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            ) : chartMode === 'scatter' ? (
              <ScatterChart margin={{ top: 16, right: 16, left: -8, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27334A" opacity={0.45} />
                <XAxis dataKey="x" name={selectedColumn} stroke="#94A3B8" fontSize={11} />
                <YAxis dataKey="y" name={secondaryCol} stroke="#94A3B8" fontSize={11} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={{
                    backgroundColor: '#151E32',
                    borderColor: '#27334A',
                    borderRadius: '0.75rem',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Scatter name="Samples" data={scatterData} fill="#3B82F6" />
              </ScatterChart>
            ) : (
              <PieChart>
                <Pie
                  data={distData.slice(0, 8)}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="48%"
                  outerRadius={95}
                  innerRadius={48}
                  paddingAngle={4}
                  label={({ name, percent }) => `${String(name).slice(0, 12)} (${(percent * 100).toFixed(0)}%)`}
                >
                  {distData.slice(0, 8).map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#151E32',
                    borderColor: '#27334A',
                    borderRadius: '0.75rem',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#94A3B8' }} />
              </PieChart>
            )}
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default DistributionChart;

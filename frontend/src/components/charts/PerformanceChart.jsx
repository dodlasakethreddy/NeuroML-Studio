import React, { useState, useMemo } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LabelList,
  Cell,
  ResponsiveContainer,
} from 'recharts';
import { ZoomIn } from 'lucide-react';

const shortenName = (raw = 'Model') =>
  String(raw)
    .replace('Support Vector Machine (SVM)', 'SVM')
    .replace('Support Vector Regressor (SVR)', 'SVR')
    .replace('K-Nearest Neighbors', 'KNN')
    .replace('Logistic Regression', 'Logistic Reg.')
    .replace('Gradient Boosting', 'Grad. Boost')
    .replace('Polynomial Regression', 'Poly Reg.')
    .replace('Linear Regression', 'Linear Reg.')
    .replace(' Regressor', ' Reg.');

const parseDurationSeconds = (val) => {
  if (typeof val === 'number' && !Number.isNaN(val)) return val;
  if (!val) return 0;
  const num = parseFloat(String(val).replace(/[^0-9.]/g, ''));
  return Number.isNaN(num) ? 0 : num;
};

const SERIES_COLORS = [
  '#8B5CF6',
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#06B6D4',
  '#EC4899',
  '#6366F1',
  '#14B8A6',
];

export const PerformanceChart = ({
  models = [],
  problemType = 'Classification',
  height = 300,
}) => {
  const [chartType, setChartType] = useState('bar'); // 'bar' | 'line' | 'speed'
  const [metricFocus, setMetricFocus] = useState('all'); // 'all' | 'rocAuc' | 'accuracy' | 'f1' | 'r2' | 'rmse' | 'runtime'
  const [zoomScale, setZoomScale] = useState(false);

  const isClassification = problemType === 'Classification';

  const effectiveFocus = useMemo(() => {
    if (isClassification && (metricFocus === 'r2' || metricFocus === 'rmse')) return 'all';
    if (!isClassification && (metricFocus === 'rocAuc' || metricFocus === 'accuracy' || metricFocus === 'f1')) {
      return 'all';
    }
    return metricFocus;
  }, [isClassification, metricFocus]);

  const data = useMemo(
    () =>
      models.map((m, idx) => {
        const fullName = m.algorithm || m.name || 'Model';
        const runtimeSec = Number(parseDurationSeconds(m.duration).toFixed(2));
        if (isClassification) {
          return {
            name: shortenName(fullName),
            fullName,
            duration: m.duration || `${runtimeSec}s`,
            Runtime: runtimeSec,
            Accuracy: Number(m.accuracy || 0),
            Precision: Number(m.precision || 0),
            Recall: Number(m.recall || 0),
            F1Score: Number(m.f1Score || 0),
            ROC_AUC: m.rocAuc != null ? Number(m.rocAuc) : Number(m.accuracy || 0),
            color: SERIES_COLORS[idx % SERIES_COLORS.length],
          };
        }
        return {
          name: shortenName(fullName),
          fullName,
          duration: m.duration || `${runtimeSec}s`,
          Runtime: runtimeSec,
          R2Score: m.r2Score != null ? Number((Number(m.r2Score) * 100).toFixed(1)) : 0,
          MAE: m.mae != null ? Number(Number(m.mae).toFixed(3)) : 0,
          RMSE: m.rmse != null ? Number(Number(m.rmse).toFixed(3)) : 0,
          color: SERIES_COLORS[idx % SERIES_COLORS.length],
        };
      }),
    [models, isClassification]
  );

  // Compute zoomed Y-axis domain when zoomScale is enabled
  const yDomain = useMemo(() => {
    if (!zoomScale || data.length === 0) {
      if (effectiveFocus === 'runtime' || effectiveFocus === 'rmse') return [0, 'auto'];
      return isClassification ? [0, 100] : [0, 'auto'];
    }

    let keys = [];
    if (isClassification) {
      if (effectiveFocus === 'rocAuc') keys = ['ROC_AUC'];
      else if (effectiveFocus === 'accuracy') keys = ['Accuracy'];
      else if (effectiveFocus === 'f1') keys = ['F1Score'];
      else if (effectiveFocus === 'runtime') keys = ['Runtime'];
      else keys = ['Accuracy', 'Precision', 'Recall', 'F1Score', 'ROC_AUC'];
    } else {
      if (effectiveFocus === 'rmse') keys = ['RMSE'];
      else if (effectiveFocus === 'runtime') keys = ['Runtime'];
      else keys = ['R2Score'];
    }

    const vals = [];
    data.forEach((row) => {
      keys.forEach((k) => {
        const v = Number(row[k]);
        if (!Number.isNaN(v)) vals.push(v);
      });
    });

    if (vals.length === 0) return [0, 100];
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const span = Math.max(maxV - minV, 1);
    const pad = Math.max(span * 0.25, 1.5);

    if (effectiveFocus === 'runtime' || effectiveFocus === 'rmse') {
      return [Math.max(0, Number((minV - pad).toFixed(2))), Number((maxV + pad).toFixed(2))];
    }
    return [
      Math.max(0, Math.floor(minV - pad)),
      Math.min(100, Math.ceil(maxV + Math.max(pad * 0.4, 0.5))),
    ];
  }, [zoomScale, data, isClassification, effectiveFocus]);

  const speedData = useMemo(
    () =>
      data.map((d) => ({
        name: d.name,
        fullName: d.fullName,
        x: d.Runtime,
        y: isClassification ? d.ROC_AUC : d.R2Score,
        accuracy: d.Accuracy,
        f1: d.F1Score,
        duration: d.duration,
        color: d.color,
      })),
    [data, isClassification]
  );

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload || payload.length === 0) return null;
    const row = payload[0]?.payload || {};
    const title = row.fullName || label;

    return (
      <div className="bg-[#151E32] border border-[#374B75] p-3 rounded-xl shadow-xl text-xs space-y-1.5 min-w-[180px]">
        <div className="flex items-center justify-between gap-3 pb-1 border-b border-[#2E3F66]">
          <p className="font-bold text-white">{title}</p>
          {row.duration && (
            <span className="text-[10px] font-mono text-slate-400">{row.duration}</span>
          )}
        </div>
        {chartType === 'speed' ? (
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-300">Runtime:</span>
              <span className="font-mono font-semibold text-cyan-300">{row.x}s</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-300">
                {isClassification ? 'ROC-AUC:' : 'R² Score:'}
              </span>
              <span className="font-mono font-semibold text-emerald-400">{row.y}%</span>
            </div>
            {isClassification && (
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-300">Accuracy / F1:</span>
                <span className="font-mono font-semibold text-purple-300">
                  {row.accuracy}% / {row.f1}%
                </span>
              </div>
            )}
          </div>
        ) : (
          payload.map((item, idx) => {
            const isSec = item.dataKey === 'Runtime';
            const isRawErr = !isClassification && (item.dataKey === 'MAE' || item.dataKey === 'RMSE');
            const suffix = isSec ? 's' : isRawErr ? '' : '%';
            return (
              <div key={idx} className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                  {item.name}:
                </span>
                <span className="font-mono font-semibold text-white">
                  {item.value}
                  {suffix}
                </span>
              </div>
            );
          })
        )}
      </div>
    );
  };

  const metricPills = isClassification
    ? [
        { id: 'all', label: 'All Metrics' },
        { id: 'rocAuc', label: 'ROC-AUC' },
        { id: 'accuracy', label: 'Accuracy' },
        { id: 'f1', label: 'F1 Score' },
        { id: 'runtime', label: 'Runtime (s)' },
      ]
    : [
        { id: 'all', label: 'R² Score' },
        { id: 'rmse', label: 'RMSE' },
        { id: 'runtime', label: 'Runtime (s)' },
      ];

  const singleMetricConfig = useMemo(() => {
    if (effectiveFocus === 'rocAuc') return { key: 'ROC_AUC', label: 'ROC-AUC (%)', color: '#06B6D4', unit: '%' };
    if (effectiveFocus === 'accuracy') return { key: 'Accuracy', label: 'Accuracy (%)', color: '#8B5CF6', unit: '%' };
    if (effectiveFocus === 'f1') return { key: 'F1Score', label: 'F1 Score (%)', color: '#F59E0B', unit: '%' };
    if (effectiveFocus === 'rmse') return { key: 'RMSE', label: 'RMSE', color: '#EF4444', unit: '' };
    if (effectiveFocus === 'runtime') return { key: 'Runtime', label: 'Runtime (s)', color: '#3B82F6', unit: 's' };
    if (!isClassification && effectiveFocus === 'all') return { key: 'R2Score', label: 'R² Score (%)', color: '#8B5CF6', unit: '%' };
    return null;
  }, [effectiveFocus, isClassification]);

  return (
    <div className="flex flex-col gap-3 w-full">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Metric Focus Pills (for Bar view) */}
        {chartType === 'bar' ? (
          <div className="flex flex-wrap items-center gap-1 bg-[#10172A] p-1 rounded-lg border border-[#334670] text-[11px]">
            {metricPills.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setMetricFocus(p.id)}
                className={`px-2.5 py-1 rounded-md border font-semibold transition-colors ${
                  effectiveFocus === p.id
                    ? 'bg-purple-600 border-purple-400/50 text-white'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        ) : (
          <span className="text-xs text-slate-400 font-medium">
            {chartType === 'speed'
              ? `Training Runtime (s) vs ${isClassification ? 'ROC-AUC (%)' : 'R² Score (%)'}`
              : isClassification
              ? 'Accuracy, F1 Score & ROC-AUC Profile'
              : 'R² Score & RMSE Trend Profile'}
          </span>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {chartType !== 'speed' && (
            <button
              type="button"
              onClick={() => setZoomScale((prev) => !prev)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                zoomScale
                  ? 'bg-cyan-500/15 border-cyan-500/45 text-cyan-300'
                  : 'bg-[#10172A] border-[#334670] text-slate-300 hover:border-purple-500/50'
              }`}
              title="Zoom Y-axis to highlight small score differences"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              <span>{zoomScale ? 'Zoomed Axis' : 'Zoom Scale'}</span>
            </button>
          )}

          <div className="flex items-center gap-1 bg-[#10172A] p-1 rounded-lg border border-[#334670] text-xs">
            <button
              type="button"
              onClick={() => setChartType('bar')}
              className={`px-2.5 py-1 rounded-md border font-medium transition-colors ${
                chartType === 'bar'
                  ? 'bg-purple-600 border-purple-400/50 text-white'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              Metrics Bar
            </button>
            <button
              type="button"
              onClick={() => setChartType('line')}
              className={`px-2.5 py-1 rounded-md border font-medium transition-colors ${
                chartType === 'line'
                  ? 'bg-purple-600 border-purple-400/50 text-white'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              Trend Profile
            </button>
            <button
              type="button"
              onClick={() => setChartType('speed')}
              className={`px-2.5 py-1 rounded-md border font-medium transition-colors ${
                chartType === 'speed'
                  ? 'bg-purple-600 border-purple-400/50 text-white'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              Speed vs Score
            </button>
          </div>
        </div>
      </div>

      <div style={{ width: '100%', height }}>
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'bar' ? (
            <BarChart data={data} margin={{ top: 20, right: 14, left: -16, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27334A" vertical={false} opacity={0.5} />
              <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} domain={yDomain} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }} />
              {!singleMetricConfig && (
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              )}
              {singleMetricConfig ? (
                <Bar
                  dataKey={singleMetricConfig.key}
                  name={singleMetricConfig.label}
                  fill={singleMetricConfig.color}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={56}
                >
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                  <LabelList
                    dataKey={singleMetricConfig.key}
                    position="top"
                    formatter={(v) => `${v}${singleMetricConfig.unit}`}
                    style={{ fill: '#94A3B8', fontSize: 10, fontWeight: 600 }}
                  />
                </Bar>
              ) : (
                <>
                  <Bar dataKey="Accuracy" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Precision" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Recall" fill="#10B981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="F1Score" name="F1 Score" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="ROC_AUC" name="ROC-AUC" fill="#06B6D4" radius={[4, 4, 0, 0]} />
                </>
              )}
            </BarChart>
          ) : chartType === 'line' ? (
            <LineChart data={data} margin={{ top: 14, right: 14, left: -16, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27334A" vertical={false} opacity={0.5} />
              <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} domain={yDomain} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              {isClassification ? (
                <>
                  <Line type="monotone" dataKey="Accuracy" name="Accuracy (%)" stroke="#8B5CF6" strokeWidth={2.5} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="F1Score" name="F1 Score (%)" stroke="#F59E0B" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="ROC_AUC" name="ROC-AUC (%)" stroke="#06B6D4" strokeWidth={2.5} dot={{ r: 4 }} />
                </>
              ) : (
                <>
                  <Line type="monotone" dataKey="R2Score" name="R² Score (%)" stroke="#8B5CF6" strokeWidth={2.5} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="RMSE" name="RMSE" stroke="#EF4444" strokeWidth={2} dot={{ r: 3 }} />
                </>
              )}
            </LineChart>
          ) : (
            <ScatterChart margin={{ top: 16, right: 24, left: -10, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27334A" opacity={0.5} />
              <XAxis
                type="number"
                dataKey="x"
                name="Runtime"
                unit="s"
                stroke="#94A3B8"
                fontSize={11}
                tickLine={false}
              />
              <YAxis
                type="number"
                dataKey="y"
                name={isClassification ? 'ROC-AUC' : 'R² Score'}
                unit="%"
                stroke="#94A3B8"
                fontSize={11}
                tickLine={false}
                domain={['auto', 'auto']}
              />
              <ZAxis range={[120, 120]} />
              <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3' }} />
              <Scatter name="Models" data={speedData} fill="#8B5CF6">
                {speedData.map((entry, index) => (
                  <Cell key={`sc-${index}`} fill={entry.color} />
                ))}
                <LabelList dataKey="name" position="top" style={{ fill: '#94A3B8', fontSize: 10, fontWeight: 600 }} />
              </Scatter>
            </ScatterChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default PerformanceChart;

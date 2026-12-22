import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
  LabelList,
} from 'recharts';

export const AccuracyChart = ({
  data,
  height = 240,
  metricKey = 'value',
  metricLabel = 'Accuracy',
  isPercentage = true,
  onBarClick,
}) => {
  const chartData = data && data.length > 0 ? data : [];

  if (chartData.length === 0) {
    return (
      <div
        style={{ width: '100%', height }}
        className="flex flex-col items-center justify-center text-center text-xs text-slate-500 border border-dashed border-[#374B75] rounded-xl"
      >
        <p className="font-semibold text-slate-400">No trained models yet</p>
        <p className="text-[11px] mt-1">
          Train a {isPercentage ? 'classification' : 'regression'} model to visualize performance metrics here.
        </p>
      </div>
    );
  }

  const palette = ['#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', '#EC4899', '#06B6D4'];

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const entry = payload[0]?.payload || {};
      return (
        <div className="bg-[#151E32] border border-[#374B75] px-3.5 py-2.5 rounded-xl shadow-xl text-xs min-w-[180px]">
          <p className="font-bold text-white leading-tight">{entry.fullName || label}</p>
          {entry.datasetName && (
            <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[220px]">
              {entry.datasetName}
            </p>
          )}
          <div className="mt-2 pt-2 border-t border-[#2E3F66] space-y-1">
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-400">{metricLabel}</span>
              <span className="text-purple-400 font-bold font-mono">
                {payload[0].value}
                {isPercentage ? '%' : ''}
              </span>
            </div>
            {isPercentage && entry.f1Score != null && (
              <div className="flex items-center justify-between gap-4 text-[11px]">
                <span className="text-slate-400">F1 Score</span>
                <span className="text-amber-300 font-semibold font-mono">{entry.f1Score}%</span>
              </div>
            )}
            {isPercentage && entry.rocAuc != null && (
              <div className="flex items-center justify-between gap-4 text-[11px]">
                <span className="text-slate-400">ROC-AUC</span>
                <span className="text-emerald-300 font-semibold font-mono">{entry.rocAuc}%</span>
              </div>
            )}
            {!isPercentage && entry.rmse != null && (
              <div className="flex items-center justify-between gap-4 text-[11px]">
                <span className="text-slate-400">RMSE</span>
                <span className="text-rose-300 font-semibold font-mono">{entry.rmse}</span>
              </div>
            )}
            {entry.duration && (
              <div className="flex items-center justify-between gap-4 text-[11px]">
                <span className="text-slate-400">Runtime</span>
                <span className="text-slate-300 font-mono">{entry.duration}</span>
              </div>
            )}
          </div>
          {onBarClick && (
            <p className="text-[10px] text-purple-300/90 mt-2 pt-1.5 border-t border-[#2E3F66] font-medium">
              Click bar to inspect model →
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  const values = chartData
    .map((d) => Number(d[metricKey]))
    .filter((v) => Number.isFinite(v));
  const minVal = values.length > 0 ? Math.min(...values) : 0;
  const maxVal = values.length > 0 ? Math.max(...values) : 100;

  let yDomain = isPercentage ? [0, 100] : [0, 'auto'];
  if (isPercentage && values.length > 0) {
    if (minVal >= 40) {
      const floorTick = Math.max(0, Math.floor((minVal - 5) / 5) * 5);
      const ceilTick = Math.min(100, Math.ceil((maxVal + 1) / 2) * 2);
      yDomain = [floorTick, Math.max(ceilTick, floorTick + 5)];
    }
  } else if (!isPercentage && values.length > 0) {
    const pad = Math.max(0.05, (maxVal - minVal) * 0.2);
    yDomain = [Math.max(0, Number((minVal - pad).toFixed(2))), Number(Math.min(1.05, maxVal + pad * 0.5).toFixed(2))];
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 24, right: 10, left: -12, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#27334A" vertical={false} opacity={0.5} />
          <XAxis
            dataKey="name"
            stroke="#94A3B8"
            fontSize={11}
            tickLine={false}
            axisLine={{ stroke: '#27334A' }}
          />
          <YAxis
            stroke="#94A3B8"
            fontSize={11}
            domain={yDomain}
            tickFormatter={(v) => (isPercentage ? `${v}%` : v)}
            tickLine={false}
            axisLine={{ stroke: '#27334A' }}
          />
          <Tooltip
            content={<CustomTooltip />}
            cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }}
          />
          <Bar
            dataKey={metricKey}
            radius={[6, 6, 0, 0]}
            maxBarSize={55}
            cursor={onBarClick ? 'pointer' : 'default'}
            onClick={onBarClick ? (barData) => onBarClick(barData?.payload || barData) : undefined}
          >
            <LabelList
              dataKey={metricKey}
              position="top"
              formatter={(v) => (isPercentage ? `${Number(v).toFixed(1)}%` : Number(v).toFixed(3))}
              style={{ fill: '#94A3B8', fontSize: 11, fontWeight: 700 }}
            />
            {chartData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.color || palette[index % palette.length]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default AccuracyChart;

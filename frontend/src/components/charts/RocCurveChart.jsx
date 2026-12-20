import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';

export const RocCurveChart = ({ data = [], rocAuc = null, modelName = 'Classifier' }) => {
  if (!Array.isArray(data) || data.length < 2) {
    return (
      <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-[#27334A] rounded-xl bg-[#0D1323]/40">
        ROC Curve is available for newly trained binary classifiers with probability estimates.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>True Positive Rate vs. False Positive Rate ({modelName})</span>
        {rocAuc != null && (
          <span className="font-mono font-bold text-emerald-400">AUC: {rocAuc}%</span>
        )}
      </div>

      <div className="w-full h-56">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
            <defs>
              <linearGradient id="rocFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.04} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1F2A44" />
            <XAxis
              dataKey="fpr"
              type="number"
              domain={[0, 1]}
              tick={{ fill: '#94A3B8', fontSize: 10 }}
              tickFormatter={(v) => Number(v).toFixed(1)}
            />
            <YAxis
              dataKey="tpr"
              type="number"
              domain={[0, 1]}
              tick={{ fill: '#94A3B8', fontSize: 10 }}
              tickFormatter={(v) => Number(v).toFixed(1)}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0D1323',
                borderColor: '#27334A',
                borderRadius: '10px',
                fontSize: '11px',
                color: '#F8FAFC',
              }}
              formatter={(value, name) => [
                Number(value).toFixed(3),
                name === 'tpr' ? 'True Positive Rate' : 'False Positive Rate',
              ]}
              labelFormatter={(label) => `FPR: ${Number(label).toFixed(3)}`}
            />
            <ReferenceLine
              segment={[
                { x: 0, y: 0 },
                { x: 1, y: 1 },
              ]}
              stroke="#64748B"
              strokeDasharray="4 4"
            />
            <Area
              type="monotone"
              dataKey="tpr"
              stroke="#8B5CF6"
              strokeWidth={2.4}
              fillOpacity={1}
              fill="url(#rocFill)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default RocCurveChart;

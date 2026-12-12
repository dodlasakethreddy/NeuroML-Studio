import React from 'react';
import { Sparkles, BarChart2, Info } from 'lucide-react';

const METHOD_LABELS = {
  tree_importance: 'Tree Split Weights',
  linear_coef: 'Linear Coefficient Weights',
  permutation: 'Permutation Importance',
};

export const FeatureImportanceChart = ({
  data = [],
  modelName = '',
  compact = false,
}) => {
  if (!Array.isArray(data) || data.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#27334A] bg-[#0D1323]/60 p-6 text-center">
        <Info className="w-7 h-7 text-slate-500 mx-auto mb-2" />
        <p className="text-xs font-semibold text-slate-300">
          Feature Importance Not Available for This Model
        </p>
        <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
          Train a new model on your dataset to generate Explainable AI (XAI) feature contribution weights.
        </p>
      </div>
    );
  }

  const maxImportance = Math.max(...data.map((d) => Number(d.importance) || 0), 1);
  const methodKey = data[0]?.method || 'tree_importance';
  const methodLabel = METHOD_LABELS[methodKey] || 'Feature Impact Score';
  const displayItems = compact ? data.slice(0, 6) : data.slice(0, 12);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white">
              Feature Importance {modelName ? `• ${modelName}` : ''}
            </h4>
            <p className="text-[10px] text-slate-400">
              Relative influence of each input feature on model predictions
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0D1323] border border-[#27334A] text-[10px] font-semibold text-purple-300">
          <BarChart2 className="w-3 h-3" />
          {methodLabel}
        </span>
      </div>

      <div className="space-y-2.5 mt-1">
        {displayItems.map((item, idx) => {
          const pct = Number(item.importance) || 0;
          const barWidth = Math.max((pct / maxImportance) * 100, pct > 0 ? 4 : 0);
          const barGradient =
            idx === 0
              ? 'from-purple-500 via-fuchsia-500 to-pink-500'
              : idx === 1
              ? 'from-blue-500 to-cyan-400'
              : idx === 2
              ? 'from-emerald-500 to-teal-400'
              : 'from-slate-500 to-slate-400';

          return (
            <div key={item.feature} className="group">
              <div className="flex items-center justify-between text-xs mb-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-5 h-5 rounded-md text-[10px] font-bold flex items-center justify-center shrink-0 ${
                      idx === 0
                        ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                        : idx === 1
                        ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                        : idx === 2
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-[#10172A] text-slate-400 border border-[#27334A]'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <span className="font-semibold text-slate-200 truncate" title={item.feature}>
                    {item.feature}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-2">
                  <span className="font-mono font-bold text-white text-[11px]">
                    {pct.toFixed(1)}%
                  </span>
                </div>
              </div>

              <div className="w-full h-2 rounded-full bg-[#090E1A] border border-[#1F2A44] overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${barGradient} transition-all duration-500`}
                  style={{ width: `${barWidth}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FeatureImportanceChart;

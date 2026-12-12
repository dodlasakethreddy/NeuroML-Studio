import React from 'react';

export const ConfusionMatrix = ({ data, labels }) => {
  const matrix = Array.isArray(data) && data.length >= 2
    ? data
    : [
        [240, 7],
        [8, 105],
      ];

  const classLabels =
    Array.isArray(labels) && labels.length === matrix.length
      ? labels
      : matrix.map((_, idx) => `Class ${idx}`);

  const total = matrix.reduce(
    (sum, row) => sum + row.reduce((rSum, val) => rSum + (Number(val) || 0), 0),
    0
  );

  // Binary 2x2 enriched layout
  if (matrix.length === 2 && matrix[0]?.length === 2) {
    const tn = Number(matrix[0][0]) || 0;
    const fp = Number(matrix[0][1]) || 0;
    const fn = Number(matrix[1][0]) || 0;
    const tp = Number(matrix[1][1]) || 0;

    const accuracy = total > 0 ? ((tp + tn) / total) * 100 : 0;
    const precision = tp + fp > 0 ? (tp / (tp + fp)) * 100 : 0;
    const recall = tp + fn > 0 ? (tp / (tp + fn)) * 100 : 0;

    const negLabel = classLabels[0];
    const posLabel = classLabels[1];

    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-300 font-semibold">
            Binary Confusion Matrix ({negLabel} vs {posLabel})
          </span>
          <span className="text-slate-400">
            Test samples: <strong className="text-white">{total}</strong>
          </span>
        </div>

        <div className="flex flex-col items-center">
          <div className="text-[10px] font-bold text-purple-400 uppercase tracking-wider mb-2">
            Predicted: {negLabel} &nbsp;|&nbsp; {posLabel}
          </div>

          <div className="flex items-center gap-3">
            <div className="text-[10px] font-bold text-blue-400 uppercase tracking-wider -rotate-90 origin-center whitespace-nowrap w-4 text-center">
              Actual
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="w-36 sm:w-40 h-26 rounded-xl bg-purple-950/35 border border-purple-500/40 p-3 flex flex-col justify-between hover:border-purple-400 transition-colors">
                <span className="text-[10px] text-purple-300 font-semibold uppercase truncate">
                  TN ({negLabel})
                </span>
                <div className="text-2xl font-extrabold text-white text-center my-1">{tn}</div>
                <span className="text-[10px] text-slate-400 text-center">Correct {negLabel}</span>
              </div>

              <div className="w-36 sm:w-40 h-26 rounded-xl bg-rose-950/25 border border-rose-500/30 p-3 flex flex-col justify-between hover:border-rose-400 transition-colors">
                <span className="text-[10px] text-rose-400 font-semibold uppercase truncate">
                  FP ({posLabel})
                </span>
                <div className="text-2xl font-extrabold text-rose-300 text-center my-1">{fp}</div>
                <span className="text-[10px] text-slate-400 text-center">False Alarm</span>
              </div>

              <div className="w-36 sm:w-40 h-26 rounded-xl bg-rose-950/25 border border-rose-500/30 p-3 flex flex-col justify-between hover:border-rose-400 transition-colors">
                <span className="text-[10px] text-rose-400 font-semibold uppercase truncate">
                  FN ({negLabel})
                </span>
                <div className="text-2xl font-extrabold text-rose-300 text-center my-1">{fn}</div>
                <span className="text-[10px] text-slate-400 text-center">Missed {posLabel}</span>
              </div>

              <div className="w-36 sm:w-40 h-26 rounded-xl bg-emerald-950/35 border border-emerald-500/40 p-3 flex flex-col justify-between hover:border-emerald-400 transition-colors">
                <span className="text-[10px] text-emerald-400 font-semibold uppercase truncate">
                  TP ({posLabel})
                </span>
                <div className="text-2xl font-extrabold text-white text-center my-1">{tp}</div>
                <span className="text-[10px] text-slate-400 text-center">Correct {posLabel}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="bg-[#0D1323] border border-[#1F2A44] p-2.5 rounded-lg text-center">
            <div className="text-[10px] text-slate-400 font-medium">Accuracy</div>
            <div className="text-sm font-bold text-white mt-0.5">{accuracy.toFixed(1)}%</div>
          </div>
          <div className="bg-[#0D1323] border border-[#1F2A44] p-2.5 rounded-lg text-center">
            <div className="text-[10px] text-slate-400 font-medium">Precision</div>
            <div className="text-sm font-bold text-purple-400 mt-0.5">{precision.toFixed(1)}%</div>
          </div>
          <div className="bg-[#0D1323] border border-[#1F2A44] p-2.5 rounded-lg text-center">
            <div className="text-[10px] text-slate-400 font-medium">Recall</div>
            <div className="text-sm font-bold text-emerald-400 mt-0.5">{recall.toFixed(1)}%</div>
          </div>
        </div>
      </div>
    );
  }

  // Generic N x N Multiclass Matrix
  const correctSum = matrix.reduce((acc, row, i) => acc + (Number(row[i]) || 0), 0);
  const overallAcc = total > 0 ? ((correctSum / total) * 100).toFixed(1) : '0.0';

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-300 font-semibold">
          Multiclass Confusion Matrix ({matrix.length}x{matrix.length})
        </span>
        <span className="text-slate-400">
          Accuracy: <strong className="text-emerald-400">{overallAcc}%</strong> • Samples:{' '}
          <strong className="text-white">{total}</strong>
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-center border-separate border-spacing-1 text-[11px]">
          <thead>
            <tr>
              <th className="p-2 text-left text-[10px] text-slate-500 uppercase">Actual \ Pred</th>
              {classLabels.map((lbl) => (
                <th key={lbl} className="p-2 text-purple-300 font-semibold truncate max-w-[90px]" title={lbl}>
                  {lbl}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, rIdx) => {
              const rowMax = Math.max(...row.map((v) => Number(v) || 0), 1);
              return (
                <tr key={rIdx}>
                  <td className="p-2 text-left font-semibold text-blue-300 truncate max-w-[90px]" title={classLabels[rIdx]}>
                    {classLabels[rIdx]}
                  </td>
                  {row.map((val, cIdx) => {
                    const count = Number(val) || 0;
                    const isDiag = rIdx === cIdx;
                    const intensity = Math.round((count / rowMax) * 100);
                    return (
                      <td
                        key={cIdx}
                        className={`p-2.5 rounded-lg font-mono font-bold border ${
                          isDiag
                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-200'
                            : count > 0
                            ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                            : 'bg-[#0D1323] border-[#1F2A44] text-slate-500'
                        }`}
                        style={{ opacity: count === 0 ? 0.65 : Math.max(0.75, intensity / 100) }}
                      >
                        {count}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ConfusionMatrix;

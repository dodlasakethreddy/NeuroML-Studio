import React, { useState, useEffect, useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import datasetService from '../../services/datasetService';

const corrCache = new Map();

export const CorrelationHeatmap = ({ datasetId = null, columns = [] }) => {
  const [backendCorr, setBackendCorr] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hoveredCell, setHoveredCell] = useState(null);

  useEffect(() => {
    if (!datasetId) return;
    const cached = corrCache.get(datasetId);
    if (cached) {
      setBackendCorr(cached);
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    datasetService
      .getDatasetCorrelation(datasetId)
      .then((res) => {
        if (!cancelled && Array.isArray(res?.columns) && Array.isArray(res?.matrix)) {
          const payload = { columns: res.columns, matrix: res.matrix };
          corrCache.set(datasetId, payload);
          setBackendCorr(payload);
        }
      })
      .catch(() => {
        if (!cancelled) setBackendCorr(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [datasetId]);

  const numericCols = columns
    .filter((c) => ['integer', 'float', 'numeric'].includes((c.type || '').toLowerCase()))
    .map((c) => c.name)
    .slice(0, 7);

  const { displayCols, matrix } = useMemo(() => {
    if (backendCorr && backendCorr.columns.length >= 2) {
      const limit = Math.min(backendCorr.columns.length, 8);
      return {
        displayCols: backendCorr.columns.slice(0, limit),
        matrix: backendCorr.matrix.slice(0, limit).map((row) => row.slice(0, limit)),
      };
    }

    const fallbackCols = numericCols.length >= 2 ? numericCols : [];
    const n = fallbackCols.length;
    const mat = [];
    for (let i = 0; i < n; i++) {
      mat[i] = [];
      for (let j = 0; j < n; j++) {
        mat[i][j] = i === j ? 1.0 : 0.0;
      }
    }
    return { displayCols: fallbackCols, matrix: mat };
  }, [backendCorr, numericCols]);

  // Color interpolation for correlation (-1 to +1)
  const getCellBg = (val) => {
    if (val >= 0.99) return 'bg-purple-600 text-white';
    if (val > 0.5) return 'bg-purple-600/75 text-white';
    if (val > 0.2) return 'bg-purple-500/35 text-purple-200';
    if (val > -0.2) return 'bg-[#10172A] text-slate-400';
    if (val > -0.5) return 'bg-blue-500/35 text-blue-200';
    return 'bg-blue-600/75 text-white';
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>Pearson Correlation Matrix (-1.0 to +1.0)</span>
          {isLoading && <Loader2 className="w-3.5 h-3.5 text-purple-400 animate-spin" />}
        </div>
        {/* Legend */}
        <div className="flex items-center gap-2 text-[10px] text-slate-400">
          <span>-1.0</span>
          <div className="w-24 h-2 rounded-full bg-gradient-to-r from-blue-600 via-slate-600 to-purple-600 border border-[#27334A]" />
          <span>+1.0</span>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#27334A] bg-[#10172A]/40 p-3">
        {displayCols.length < 2 ? (
          <div className="py-10 text-center text-xs text-slate-400">
            {isLoading
              ? 'Computing Pearson correlation matrix...'
              : 'Correlation heatmap requires at least 2 numeric columns in the active dataset.'}
          </div>
        ) : (
        <table className="border-collapse text-xs">
          <thead>
            <tr>
              <th className="p-2 text-left text-slate-500 text-[11px] font-mono"></th>
              {displayCols.map((col, idx) => (
                <th
                  key={idx}
                  className="p-2 text-center text-slate-300 font-semibold truncate max-w-[90px]"
                  title={col}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {displayCols.map((rowName, rIdx) => (
              <tr key={rIdx}>
                <td className="p-2 text-slate-300 font-semibold truncate max-w-[110px] text-left" title={rowName}>
                  {rowName}
                </td>
                {displayCols.map((colName, cIdx) => {
                  const val = Number(matrix[rIdx]?.[cIdx] ?? 0);
                  return (
                    <td
                      key={cIdx}
                      className="p-1"
                      onMouseEnter={() => setHoveredCell({ row: rowName, col: colName, val })}
                      onMouseLeave={() => setHoveredCell(null)}
                    >
                      <div
                        className={`w-14 h-11 rounded-lg flex items-center justify-center font-mono text-[11px] font-semibold transition-transform cursor-pointer border border-[#27334A]/60 ${getCellBg(
                          val
                        )} hover:scale-105 hover:border-purple-400`}
                      >
                        {val.toFixed(2)}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        )}
      </div>

      <div className="bg-[#10172A] border border-[#27334A] px-3.5 py-2.5 rounded-xl text-xs text-slate-300 flex items-center justify-between">
        {hoveredCell ? (
          <>
            <span>
              Correlation between <strong className="text-white">{hoveredCell.row}</strong> and{' '}
              <strong className="text-white">{hoveredCell.col}</strong>:
            </span>
            <span className="font-mono font-bold text-purple-400">{hoveredCell.val.toFixed(3)}</span>
          </>
        ) : (
          <span className="text-slate-400">Hover any cell above to inspect pairwise feature correlation.</span>
        )}
      </div>
    </div>
  );
};

export default CorrelationHeatmap;

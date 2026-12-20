import React, { useEffect, useRef, useState } from 'react';
import {
  Loader2,
  CheckCircle2,
  Terminal,
  Sparkles,
  Trophy,
  Zap,
  Clock,
  RotateCcw,
  LayoutGrid,
  List,
} from 'lucide-react';
import Button from '../common/Button';
import Badge from '../common/Badge';
import FeatureImportanceChart from '../charts/FeatureImportanceChart';
import { formatAlgorithmName } from '../../utils/formatters';

export const TrainingProgress = ({
  progress,
  isFinished = false,
  algorithms = [],
  logs = [],
  trainedModels = [],
  leaderboard = [],
  problemType = 'Classification',
  onViewComparison,
  onUseModel,
  onReset,
}) => {
  const [resultsViewMode, setResultsViewMode] = useState('grid'); // 'grid' | 'list'
  const terminalEndRef = useRef(null);

  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  const isClassification = problemType.toLowerCase() === 'classification';

  const rankedModels = [...trainedModels].sort((a, b) =>
    isClassification
      ? (b.accuracy || 0) - (a.accuracy || 0)
      : (b.r2Score || 0) - (a.r2Score || 0)
  );
  const winner = rankedModels[0] || null;
  const fullLeaderboard = leaderboard.length > 0
    ? leaderboard
    : rankedModels.map((m) => ({
        ...m,
        displayAlgorithm: m.algorithm,
        saved: true,
      }));
  const evaluatedCount = Math.max(algorithms.length, fullLeaderboard.length);

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300">
      {/* Main Progress Card */}
      <div className="neu-card rounded-2xl border border-[#2E3F66] bg-[#131B2E]/90 p-6 flex flex-col gap-6 shadow-xl">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#2E3F66]">
          <div>
            <div className="flex items-center gap-2.5">
              {isFinished ? (
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center">
                  <Loader2 className="w-5 h-5 text-purple-400 animate-spin" />
                </div>
              )}
              <div>
                <h3 className="text-lg font-bold text-white">
                  {isFinished
                    ? evaluatedCount > rankedModels.length
                      ? `AutoML Complete (Evaluated ${evaluatedCount} • Saved Best #${rankedModels.length})`
                      : `Benchmark Completed (${rankedModels.length} ${rankedModels.length === 1 ? 'Model' : 'Models'})`
                    : 'AutoML Pipeline Running...'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isFinished
                    ? evaluatedCount > rankedModels.length
                      ? `Evaluated all ${evaluatedCount} algorithms below and persisted only the #1 best model to PostgreSQL & Supabase Storage.`
                      : 'All pipelines finished training, uploaded to Supabase Storage, and logged to Neon PostgreSQL.'
                    : `Fitting preprocessing & evaluating ${algorithms.length} ${problemType.toLowerCase()} algorithms.`}
                </p>
              </div>
            </div>
          </div>

          {isFinished && (
            <div className="flex flex-wrap items-center gap-2.5">
              <Button variant="secondary" size="sm" leftIcon={RotateCcw} onClick={onReset}>
                New Run
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={onViewComparison}
                rightIcon={Sparkles}
              >
                Full Comparison
              </Button>
            </div>
          )}
        </div>

        {/* Progress Bar */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-300">
              {isFinished
                ? '100% Completed'
                : progress?.stage || `Training ${algorithms.length} algorithms...`}
            </span>
            <span className="text-purple-400 font-mono text-sm">
              {isFinished ? 100 : progress?.percent || 0}%
            </span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-[#090E1A] overflow-hidden border border-[#2E3F66]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-purple-600 via-blue-500 to-emerald-400 transition-all duration-300"
              style={{ width: `${isFinished ? 100 : progress?.percent || 0}%` }}
            />
          </div>
        </div>

        {/* Algorithms Status Pills */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {algorithms.map((algo, idx) => {
            const pct = progress?.percent || 0;
            const threshold = Math.round(((idx + 1) / Math.max(algorithms.length, 1)) * 90);
            const isDone = isFinished || pct >= threshold + 5;
            const isCurrent = !isFinished && !isDone && pct >= Math.max(10, threshold - 25);

            return (
              <div
                key={algo.id}
                className={`p-3 rounded-xl border text-xs flex items-center justify-between transition-all ${
                  isDone
                    ? 'bg-emerald-950/20 border-emerald-500/45 text-emerald-300'
                    : isCurrent
                    ? 'bg-purple-950/35 border-purple-500/65 text-purple-200'
                    : 'bg-[#0D1323] border-[#2E3F66] text-slate-400'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : isCurrent ? (
                    <Loader2 className="w-4 h-4 text-purple-400 animate-spin shrink-0" />
                  ) : (
                    <div className="w-3.5 h-3.5 rounded-full border border-slate-600 shrink-0" />
                  )}
                  <span className="font-semibold truncate">{algo.name}</span>
                </div>
                <span className="text-[10px] uppercase font-mono font-bold ml-1 shrink-0">
                  {isDone ? 'DONE' : isCurrent ? 'FIT' : 'WAIT'}
                </span>
              </div>
            );
          })}
        </div>

        {/* Instant Winner + Leaderboard + Feature Importance (Shown after completion) */}
        {isFinished && winner && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
            {/* Winner & Run Leaderboard */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="rounded-xl border border-amber-500/45 bg-gradient-to-r from-amber-500/10 via-[#131B2E] to-[#0D1323] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                      #1 AutoML Winner
                    </span>
                    <h4 className="text-sm font-bold text-white mt-0.5">{winner.name}</h4>
                    <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] text-slate-300">
                      {isClassification ? (
                        <>
                          <span>
                            Accuracy: <strong className="text-emerald-400">{winner.accuracy}%</strong>
                          </span>
                          <span>
                            F1: <strong className="text-purple-300">{winner.f1Score}%</strong>
                          </span>
                          {winner.rocAuc != null && (
                            <span>
                              ROC-AUC: <strong className="text-blue-300">{winner.rocAuc}%</strong>
                            </span>
                          )}
                        </>
                      ) : (
                        <>
                          <span>
                            R² Score: <strong className="text-emerald-400">{winner.r2Score}</strong>
                          </span>
                          <span>
                            RMSE: <strong className="text-rose-300">{winner.rmse}</strong>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {onUseModel && (
                  <Button
                    variant="primary"
                    size="xs"
                    leftIcon={Zap}
                    onClick={() => onUseModel(winner)}
                    className="shrink-0"
                  >
                    Predict Now
                  </Button>
                )}
              </div>

              {/* Run Leaderboard (Grid default + List toggle for All Evaluated Models) */}
              <div className="rounded-xl border border-[#2E3F66] bg-[#10172A]/60 overflow-hidden">
                <div className="px-4 py-3 border-b border-[#2E3F66] bg-[#10172A] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-white block">
                      All Evaluated Models ({fullLeaderboard.length})
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Ranked by best composite validation metrics
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="purple" size="xs">
                      {rankedModels.length} Saved in DB
                    </Badge>
                    <div className="flex items-center gap-1 bg-[#0D1323] p-0.5 rounded-lg border border-[#334670]">
                      <button
                        type="button"
                        onClick={() => setResultsViewMode('grid')}
                        className={`p-1 rounded-md border transition-colors ${
                          resultsViewMode === 'grid'
                            ? 'bg-purple-600 border-purple-400/50 text-white'
                            : 'border-transparent text-slate-400 hover:text-white'
                        }`}
                        title="Grid View"
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setResultsViewMode('list')}
                        className={`p-1 rounded-md border transition-colors ${
                          resultsViewMode === 'list'
                            ? 'bg-purple-600 border-purple-400/50 text-white'
                            : 'border-transparent text-slate-400 hover:text-white'
                        }`}
                        title="List View"
                      >
                        <List className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {resultsViewMode === 'grid' ? (
                  <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                    {fullLeaderboard.map((m, idx) => {
                      const algoName = m.displayAlgorithm || formatAlgorithmName(m.algorithm || m.name);
                      const isSaved = m.saved !== false;
                      return (
                        <div
                          key={`${algoName}-${idx}`}
                          className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-all ${
                            idx === 0
                              ? 'border-purple-500/55 bg-purple-600/10 shadow-sm'
                              : 'border-[#2E3F66] bg-[#0D1323]/75 hover:border-purple-500/45'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                                  idx === 0
                                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/45'
                                    : 'bg-[#10172A] text-slate-400 border border-[#334670]'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <span className="text-xs font-bold text-white truncate" title={algoName}>
                                {algoName}
                              </span>
                            </div>
                            {isSaved ? (
                              <Badge variant="green" size="xs">Saved</Badge>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-[#10172A] border border-[#334670] text-[10px] font-medium text-slate-400 shrink-0">
                                Evaluated
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#2E3F66] text-[11px] font-mono">
                            {isClassification ? (
                              <>
                                <div>
                                  <span className="text-[10px] text-slate-400 block font-sans">Acc</span>
                                  <strong className="text-purple-300">{m.accuracy ?? '—'}%</strong>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 block font-sans">F1</span>
                                  <strong className="text-blue-300">{m.f1Score ?? '—'}%</strong>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 block font-sans">Time</span>
                                  <strong className="text-slate-300">{m.duration || '—'}</strong>
                                </div>
                              </>
                            ) : (
                              <>
                                <div>
                                  <span className="text-[10px] text-slate-400 block font-sans">R²</span>
                                  <strong className="text-purple-300">{m.r2Score ?? '—'}</strong>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 block font-sans">RMSE</span>
                                  <strong className="text-rose-300">{m.rmse ?? '—'}</strong>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 block font-sans">Time</span>
                                  <strong className="text-slate-300">{m.duration || '—'}</strong>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="divide-y divide-[#283758] max-h-80 overflow-y-auto">
                    {fullLeaderboard.map((m, idx) => {
                      const algoName = m.displayAlgorithm || formatAlgorithmName(m.algorithm || m.name);
                      const isSaved = m.saved !== false;
                      return (
                        <div
                          key={`${algoName}-${idx}`}
                          className={`px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs transition-colors ${
                            idx === 0
                              ? 'bg-purple-600/10 hover:bg-purple-600/15'
                              : 'hover:bg-[#18223B]/60'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                                idx === 0
                                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/45'
                                  : 'bg-[#10172A] text-slate-400 border border-[#334670]'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <span className="font-semibold text-white truncate">{algoName}</span>
                            {isSaved ? (
                              <Badge variant="green" size="xs">Saved</Badge>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-[#10172A] border border-[#334670] text-[10px] font-medium text-slate-400">
                                Evaluated
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 shrink-0 font-mono text-[11px]">
                            <span className="text-slate-400 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {m.duration || '—'}
                            </span>
                            {isClassification ? (
                              <div className="flex items-center gap-2">
                                <span className="text-slate-300">
                                  Acc <strong className="text-purple-300">{m.accuracy ?? '—'}%</strong>
                                </span>
                                <span className="text-slate-300 hidden sm:inline">
                                  F1 <strong className="text-blue-300">{m.f1Score ?? '—'}%</strong>
                                </span>
                                {(m.roc_auc ?? m.rocAuc) != null && (
                                  <span className="text-slate-300">
                                    AUC <strong className="text-emerald-400">{m.roc_auc ?? m.rocAuc}%</strong>
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span className="text-slate-300">
                                  R² <strong className="text-purple-300">{m.r2Score ?? '—'}</strong>
                                </span>
                                <span className="text-slate-300">
                                  RMSE <strong className="text-rose-300">{m.rmse ?? '—'}</strong>
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Feature Importance Preview for Winner */}
            <div className="lg:col-span-5 rounded-xl border border-[#2E3F66] bg-[#0D1323] p-4">
              <FeatureImportanceChart
                data={winner.featureImportance}
                modelName={winner.algorithm}
                compact
              />
            </div>
          </div>
        )}

        {/* Console Log Terminal Window */}
        <div className="hero-dark-banner rounded-xl bg-[#090E1A] border border-[#2E3F66] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2 bg-[#0D1323] border-b border-[#2E3F66] text-xs">
            <div className="flex items-center gap-2 text-slate-300 font-mono">
              <Terminal className="w-3.5 h-3.5 text-purple-400" />
              <span className="text-[11px]">Pipeline Execution Logs</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-rose-500/80" />
              <div className="w-2 h-2 rounded-full bg-amber-500/80" />
              <div className="w-2 h-2 rounded-full bg-emerald-500/80" />
            </div>
          </div>

          <div className="p-3.5 font-mono text-[11px] text-slate-300 max-h-40 overflow-y-auto space-y-1">
            {logs.map((log, index) => (
              <div
                key={index}
                className={`leading-relaxed ${
                  log.includes('SUCCESS') || log.includes('FINISH')
                    ? 'text-emerald-400 font-semibold'
                    : log.includes('ERROR')
                    ? 'text-rose-400'
                    : 'text-slate-400'
                }`}
              >
                {log}
              </div>
            ))}
            <div ref={terminalEndRef} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrainingProgress;

import React from 'react';
import { AlertCircle, Lightbulb, CheckCircle2, ArrowRight } from 'lucide-react';
import { getErrorSolutionDetails } from '../../utils/errorHelpers';

const ErrorSolutionBanner = ({
  error,
  context = 'training',
  problemType = 'Classification',
  onDismiss,
  onQuickAction,
  className = '',
}) => {
  if (!error) return null;
  const errInfo = getErrorSolutionDetails(error, { context, problemType });

  return (
    <div
      className={`p-5 rounded-2xl bg-rose-500/10 border border-rose-500/35 shadow-sm space-y-3.5 text-xs ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0 mt-0.5">
            <AlertCircle className="w-4 h-4 text-rose-400" />
          </div>
          <div>
            <div className="text-sm font-bold text-rose-300">{errInfo.title}</div>
            <p className="text-slate-300 mt-1 leading-relaxed">{errInfo.summary}</p>
          </div>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="text-slate-400 hover:text-white text-xs font-semibold shrink-0 px-2 py-1 rounded-lg hover:bg-white/5 transition-colors"
          >
            Dismiss
          </button>
        )}
      </div>

      <div className="rounded-xl bg-emerald-500/[0.07] border border-emerald-500/25 p-3.5 space-y-2">
        <div className="flex items-center gap-1.5 font-semibold text-emerald-500">
          <Lightbulb className="w-3.5 h-3.5" />
          <span>Recommended Solutions</span>
        </div>
        <ul className="space-y-1.5 text-slate-300 pl-1">
          {errInfo.solutions.map((sol, idx) => (
            <li key={idx} className="flex items-start gap-2 leading-relaxed">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
              <span>{sol}</span>
            </li>
          ))}
        </ul>
        {errInfo.quickAction && onQuickAction && (
          <div className="pt-1.5">
            <button
              type="button"
              onClick={() => onQuickAction(errInfo.quickAction)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold text-xs transition-colors shadow-sm"
            >
              <span>{errInfo.quickAction.label}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {errInfo.raw && (
        <details className="text-[11px] text-slate-400">
          <summary className="cursor-pointer hover:text-slate-200 font-medium">
            Technical error details
          </summary>
          <pre className="mt-1.5 p-2.5 rounded-lg bg-rose-500/5 border border-rose-500/20 overflow-x-auto whitespace-pre-wrap font-mono text-[11px] text-rose-400">
            {errInfo.raw}
          </pre>
        </details>
      )}
    </div>
  );
};

export default ErrorSolutionBanner;

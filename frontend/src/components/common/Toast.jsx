import React from 'react';
import { useDataset } from '../../context/DatasetContext';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

export const ToastContainer = () => {
  const { toasts, removeToast } = useDataset();

  if (!toasts || toasts.length === 0) return null;

  const variants = {
    success: {
      accent: 'border-l-4 border-l-emerald-500',
      bar: 'bg-emerald-500/70',
      iconBox: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
      icon: <CheckCircle2 className="w-4 h-4" />,
    },
    error: {
      accent: 'border-l-4 border-l-rose-500',
      bar: 'bg-rose-500/70',
      iconBox: 'bg-rose-500/15 border-rose-500/30 text-rose-400',
      icon: <AlertCircle className="w-4 h-4" />,
    },
    warning: {
      accent: 'border-l-4 border-l-amber-500',
      bar: 'bg-amber-500/70',
      iconBox: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
      icon: <AlertTriangle className="w-4 h-4" />,
    },
    info: {
      accent: 'border-l-4 border-l-purple-500',
      bar: 'bg-purple-500/70',
      iconBox: 'bg-purple-500/15 border-purple-500/30 text-purple-400',
      icon: <Info className="w-4 h-4" />,
    },
  };

  return (
    <div className="fixed top-20 right-5 z-50 flex flex-col gap-2.5 w-[calc(100vw-2.5rem)] max-w-sm pointer-events-none">
      {toasts.map((toast) => {
        const style = variants[toast.type] || variants.info;
        return (
          <div
            key={toast.id}
            role="status"
            className={`neu-card relative overflow-hidden pointer-events-auto flex items-start gap-3 p-3.5 shadow-2xl backdrop-blur-md transition-all duration-200 animate-in slide-in-from-right-5 ${style.accent}`}
          >
            <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${style.iconBox}`}>
              {style.icon}
            </div>
            <div className="flex-1 min-w-0">
              {toast.title && (
                <h5 className="font-bold text-white text-xs leading-snug mb-0.5">
                  {toast.title}
                </h5>
              )}
              <p className="text-slate-300 text-[11px] leading-relaxed break-words">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="p-1 rounded-lg border border-transparent hover:border-[#2E3F66] text-slate-400 hover:text-white hover:bg-[#18223B]/60 transition-colors shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <div className={`absolute bottom-0 left-0 right-0 h-0.5 ${style.bar} opacity-75`} />
          </div>
        );
      })}
    </div>
  );
};

export default ToastContainer;

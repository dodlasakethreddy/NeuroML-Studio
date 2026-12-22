import React from 'react';
import {
  Cpu,
  Calendar,
  Database,
  Eye,
  Zap,
  Download,
  Trash2,
  Award,
  Sparkles,
} from 'lucide-react';
import Badge from '../common/Badge';
import { formatDate } from '../../utils/formatters';

export const ModelCard = ({
  model,
  isSelected = false,
  onSelect,
  onInspect,
  onPredict,
  onDownload,
  onDelete,
}) => {
  const isClassification = (model.problemType || '').toLowerCase() === 'classification';
  const topFeature =
    model.featureImportance?.find((f) => Number(f.importance) > 0) || null;

  return (
    <div
      onClick={() => (onSelect ? onSelect(model) : onInspect?.(model))}
      className={`neu-card p-5 flex flex-col justify-between overflow-hidden transition-all duration-200 cursor-pointer ${
        isSelected
          ? 'border-purple-500 ring-2 ring-purple-500/35 shadow-glow-purple bg-[#18233D]'
          : 'hover:border-purple-400/60 hover:translate-y-[-2px]'
      }`}
    >
      <div className="min-w-0">
        {/* Header */}
        <div className="flex items-start justify-between gap-2.5 mb-3.5">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-purple-600/10 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
              <Cpu className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <h3
                  className="font-bold text-white text-sm truncate hover:text-purple-300"
                  title={model.name}
                >
                  {model.name}
                </h3>
                {model.isBest && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-amber-500/15 border border-amber-500/35 text-[9px] font-bold text-amber-400 shrink-0">
                    <Award className="w-2.5 h-2.5" />
                    Best
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1 shrink-0">
                  <Calendar className="w-3 h-3" />
                  {formatDate(model.createdDate || model.trainingDate)}
                </span>
                {model.duration && (
                  <>
                    <span>•</span>
                    <span className="font-mono">{model.duration}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <Badge
            variant={isClassification ? 'purple' : 'blue'}
            size="xs"
            className="shrink-0"
          >
            {model.problemType}
          </Badge>
        </div>

        {/* Dedicated Dataset Row */}
        {(() => {
          const rawDs = model.datasetName || 'Dataset';
          const isRemoved = !model.datasetId || rawDs.includes('(Removed)');
          const cleanDs = rawDs.replace(/\s*\(Removed\)\s*$/i, '').trim() || 'Dataset';
          return (
            <div
              className="mb-3 px-3 py-2 rounded-xl bg-[#10172A] border border-[#2E3F66] flex items-center justify-between gap-2 text-xs min-w-0"
              title={rawDs}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Database className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span className="text-[11px] text-slate-400 shrink-0">Dataset:</span>
                <span className="font-semibold text-white truncate">{cleanDs}</span>
              </div>
              {isRemoved && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-[9px] font-bold text-amber-400 shrink-0">
                  Removed
                </span>
              )}
            </div>
          );
        })()}

        {/* 3-Cell Metrics Strip (Matching DatasetCard) */}
        <div className="grid grid-cols-3 gap-2 bg-[#10172A] p-2.5 rounded-xl border border-[#2E3F66] text-center mb-3.5">
          <div className="min-w-0 px-1">
            <div className="text-[10px] text-slate-400 font-medium">
              {isClassification ? 'Accuracy' : 'R² Score'}
            </div>
            <div className="text-xs font-bold text-purple-300 mt-0.5 font-mono truncate">
              {isClassification ? `${model.accuracy ?? '—'}%` : (model.r2Score ?? '—')}
            </div>
          </div>
          <div className="min-w-0 px-1 border-x border-[#2E3F66]">
            <div className="text-[10px] text-slate-400 font-medium">
              {isClassification ? 'F1 Score' : 'RMSE'}
            </div>
            <div className="text-xs font-bold text-white mt-0.5 font-mono truncate">
              {isClassification ? `${model.f1Score ?? '—'}%` : (model.rmse ?? '—')}
            </div>
          </div>
          <div className="min-w-0 px-1">
            <div className="text-[10px] text-slate-400 font-medium">Target</div>
            <div
              className="text-xs font-bold text-emerald-400 mt-0.5 truncate"
              title={model.target || '—'}
            >
              {model.target || '—'}
            </div>
          </div>
        </div>

        {/* Top Feature Driver Strip */}
        <div className="mb-4 flex items-center justify-between gap-2 text-[11px]">
          {topFeature ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 font-semibold truncate max-w-full">
              <Sparkles className="w-3 h-3 shrink-0" />
              <span className="truncate">
                Top Driver: {topFeature.feature} ({topFeature.importance}%)
              </span>
            </span>
          ) : (
            <span className="text-slate-400 font-mono">
              Duration: {model.duration || '—'}
            </span>
          )}
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#2E3F66]">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onInspect?.(model);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#10172A] hover:bg-purple-600/25 text-slate-300 hover:text-purple-200 border border-[#334670] hover:border-purple-500/55 text-[11px] font-semibold transition-colors"
            title="Inspect Model & Feature Importance"
          >
            <Eye className="w-3 h-3 text-purple-400" />
            <span>Inspect</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPredict?.(model);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#10172A] hover:bg-emerald-600/25 text-slate-300 hover:text-emerald-200 border border-[#334670] hover:border-emerald-500/55 text-[11px] font-semibold transition-colors"
            title="Use for Prediction"
          >
            <Zap className="w-3 h-3 text-emerald-400" />
            <span>Predict</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDownload?.(model);
            }}
            className="p-1.5 rounded-lg bg-[#10172A] hover:bg-blue-600/25 text-slate-300 hover:text-blue-200 border border-[#334670] hover:border-blue-500/55 transition-colors"
            title="Download Pipeline (.joblib)"
          >
            <Download className="w-3.5 h-3.5 text-blue-400" />
          </button>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete?.(model);
          }}
          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 border border-[#2E3F66] hover:border-rose-500/45 transition-colors shrink-0"
          title="Delete Model"
          aria-label={`Delete ${model.name}`}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export default ModelCard;

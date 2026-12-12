import React from 'react';
import { Database, Calendar, Layers, Sparkles, Sliders, Cpu, Trash2 } from 'lucide-react';
import Badge from '../common/Badge';
import { formatDate } from '../../utils/formatters';

export const DatasetCard = ({
  dataset,
  onSelect,
  onExplore,
  onPreprocess,
  onTrain,
  onDelete,
  isSelected = false,
}) => {
  const {
    name,
    type,
    rows,
    columns,
    target,
    uploadDate,
    status = 'Ready',
    fileSize,
    description,
  } = dataset;

  return (
    <div
      onClick={onSelect}
      className={`neu-card p-5 flex flex-col justify-between overflow-hidden transition-all duration-200 cursor-pointer ${
        isSelected
          ? 'border-purple-500 ring-1 ring-purple-500/40 shadow-glow-purple bg-[#18233D]'
          : 'hover:border-[#3B4A6B] hover:translate-y-[-2px]'
      }`}
    >
      <div className="min-w-0">
        {/* Header */}
        <div className="flex items-start justify-between gap-2.5 mb-3.5">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-purple-600/10 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h3
                className="font-bold text-white text-sm truncate hover:text-purple-300"
                title={name}
              >
                {name}
              </h3>
              <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-400 truncate">
                <span className="inline-flex items-center gap-1 shrink-0">
                  <Calendar className="w-3 h-3" />
                  {formatDate(uploadDate)}
                </span>
                <span>•</span>
                <span className="truncate">{fileSize || type || 'CSV'}</span>
              </div>
            </div>
          </div>
          <Badge variant={status === 'Ready' ? 'green' : 'amber'} size="xs" className="shrink-0">
            {status}
          </Badge>
        </div>

        {/* Description */}
        {description && (
          <p className="text-xs text-slate-400 line-clamp-2 mb-4 leading-relaxed">
            {description}
          </p>
        )}

        {/* Metric Badges */}
        <div className="grid grid-cols-3 gap-2 bg-[#10172A] p-2.5 rounded-xl border border-[#27334A] text-center mb-4">
          <div className="min-w-0 px-1">
            <div className="text-[10px] text-slate-400 font-medium">Rows</div>
            <div className="text-xs font-bold text-white mt-0.5 truncate">
              {rows?.toLocaleString()}
            </div>
          </div>
          <div className="min-w-0 px-1 border-x border-[#27334A]/60">
            <div className="text-[10px] text-slate-400 font-medium">Columns</div>
            <div className="text-xs font-bold text-white mt-0.5 truncate">{columns}</div>
          </div>
          <div className="min-w-0 px-1">
            <div className="text-[10px] text-slate-400 font-medium">Target</div>
            <div className="text-xs font-bold text-purple-400 mt-0.5 truncate" title={target}>
              {target || 'None'}
            </div>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#27334A]/60">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onExplore && onExplore(dataset);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#10172A] hover:bg-purple-600/25 text-slate-300 hover:text-purple-200 border border-[#27334A] hover:border-purple-500/40 text-[11px] font-semibold transition-colors"
            title="Explore Dataset"
          >
            <Sparkles className="w-3 h-3 text-purple-400" />
            <span>Explore</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPreprocess && onPreprocess(dataset);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#10172A] hover:bg-blue-600/25 text-slate-300 hover:text-blue-200 border border-[#27334A] hover:border-blue-500/40 text-[11px] font-semibold transition-colors"
            title="Preprocess Dataset"
          >
            <Sliders className="w-3 h-3 text-blue-400" />
            <span>Prep</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTrain && onTrain(dataset);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#10172A] hover:bg-emerald-600/25 text-slate-300 hover:text-emerald-200 border border-[#27334A] hover:border-emerald-500/40 text-[11px] font-semibold transition-colors"
            title="Train Models"
          >
            <Cpu className="w-3 h-3 text-emerald-400" />
            <span>Train</span>
          </button>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete && onDelete(dataset.id);
          }}
          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/30 transition-colors shrink-0"
          title="Delete Dataset"
          aria-label={`Delete ${name}`}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export default DatasetCard;

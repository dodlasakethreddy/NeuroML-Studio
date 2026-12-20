import React from 'react';
import {
  Trees,
  Zap,
  TrendingUp,
  Layers,
  Activity,
  Users,
  GitFork,
  Cpu,
  Shield,
  Sliders,
  SlidersHorizontal,
  Maximize2,
  Check,
} from 'lucide-react';
import Badge from '../common/Badge';

export const AlgorithmCard = ({
  algorithm,
  isSelected = false,
  onToggle,
  onConfigure,
}) => {
  const { id, name, category, description, speed, accuracyRating, icon, recommendedFor } = algorithm;

  // Icon mapping
  const iconMap = {
    Trees,
    Zap,
    TrendingUp,
    Layers,
    Activity,
    Users,
    GitFork,
    Cpu,
    Shield,
    Sliders,
    Maximize2,
  };
  const IconComponent = iconMap[icon] || Cpu;

  return (
    <div
      onClick={onToggle}
      className={`neu-card p-4 flex flex-col justify-between transition-all duration-200 cursor-pointer relative select-none ${
        isSelected
          ? 'border-purple-500 ring-2 ring-purple-500/35 bg-purple-600/10 shadow-glow-purple'
          : 'hover:border-purple-400/60 hover:translate-y-[-1px]'
      }`}
    >
      <div>
        {/* Top Header */}
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                isSelected
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/35'
                  : 'bg-purple-500/10 text-purple-400 border border-purple-500/30'
              }`}
            >
              <IconComponent className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="font-bold text-sm text-white leading-tight truncate" title={name}>
                {name}
              </h4>
              <span className="text-[10px] text-purple-400 font-semibold tracking-wide uppercase">
                {category}
              </span>
            </div>
          </div>

          <div
            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-all ${
              isSelected
                ? 'bg-purple-600 border border-purple-400/60 text-white'
                : 'border border-[#4B6194] hover:border-purple-400'
            }`}
          >
            {isSelected && <Check className="w-3.5 h-3.5" />}
          </div>
        </div>

        {/* Description */}
        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-3">
          {description}
        </p>
      </div>

      {/* Meta tags & Configure Action */}
      <div className="pt-2.5 border-t border-[#2E3F66] flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="px-2 py-0.5 rounded-md bg-[#10172A] border border-[#334670] text-slate-300 font-medium">
            {speed}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/35 text-emerald-400 font-semibold">
            {accuracyRating}
          </span>
        </div>

        {onConfigure && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onConfigure(algorithm);
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#10172A] hover:bg-purple-600/20 border border-[#334670] hover:border-purple-500/55 text-purple-300 text-[11px] font-semibold transition-colors shrink-0"
            title={`Configure ${name} hyperparameters`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>Tune</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default AlgorithmCard;

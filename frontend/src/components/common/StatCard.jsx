import React from 'react';
import { ArrowUpRight } from 'lucide-react';

export const StatCard = ({
  icon: Icon,
  iconBgColor = 'bg-purple-600/15 text-purple-400 border border-purple-500/30',
  title,
  value,
  subtitle,
  trend,
  className = '',
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={`neu-card p-5 flex items-center justify-between transition-all duration-200 ${onClick ? 'cursor-pointer hover:border-purple-500/40 hover:-translate-y-0.5' : ''} ${className}`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        {Icon && (
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconBgColor}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
        <div className="min-w-0">
          <div className="text-2xl font-bold text-white tracking-tight leading-none tabular-nums">
            {value}
          </div>
          <div className="text-xs font-medium text-slate-400 mt-1.5 truncate">
            {title}
          </div>
          {subtitle && (
            <div className="text-[10px] text-slate-500 mt-0.5 truncate">{subtitle}</div>
          )}
        </div>
      </div>

      {trend && (
        <div className="flex items-center gap-0.5 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md shrink-0">
          <ArrowUpRight className="w-3.5 h-3.5" />
          <span>{trend}</span>
        </div>
      )}
    </div>
  );
};

export default StatCard;

import React from 'react';

export const SkeletonGrid = ({ count = 3 }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="neu-card p-5 space-y-4 animate-pulse"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 flex-1">
              <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/20 shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-3.5 w-3/4 rounded bg-slate-500/20" />
                <div className="h-2.5 w-1/2 rounded bg-slate-500/15" />
              </div>
            </div>
            <div className="h-5 w-20 rounded-full bg-purple-500/15 shrink-0" />
          </div>

          <div className="h-9 rounded-xl bg-slate-500/10 border border-[#2E3F66]/40" />

          <div className="grid grid-cols-3 gap-2">
            <div className="h-12 rounded-xl bg-slate-500/10" />
            <div className="h-12 rounded-xl bg-slate-500/10" />
            <div className="h-12 rounded-xl bg-slate-500/10" />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <div className="h-8 flex-1 rounded-lg bg-slate-500/15" />
            <div className="h-8 flex-1 rounded-lg bg-slate-500/15" />
          </div>
        </div>
      ))}
    </div>
  );
};

export default SkeletonGrid;

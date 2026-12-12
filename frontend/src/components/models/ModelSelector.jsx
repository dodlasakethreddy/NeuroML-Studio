import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Cpu,
  ChevronDown,
  Search,
  Check,
  Plus,
  Sparkles,
  Award,
} from 'lucide-react';

export const ModelSelector = ({
  models = [],
  selectedModel,
  onSelect,
  className = '',
}) => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const filtered = models.filter((m) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      (m.name || '').toLowerCase().includes(q) ||
      (m.datasetName || '').toLowerCase().includes(q) ||
      (m.target || '').toLowerCase().includes(q)
    );
  });

  const handleChoose = (modelId) => {
    setIsOpen(false);
    setQuery('');
    if (onSelect) onSelect(modelId);
  };

  const formatScoreBadge = (m) => {
    if (!m) return null;
    if ((m.problemType || '').toLowerCase() === 'classification') {
      return m.accuracy != null ? `${m.accuracy}% Acc` : null;
    }
    return m.r2Score != null ? `R² ${m.r2Score}` : null;
  };

  const activeScore = formatScoreBadge(selectedModel);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`group flex items-center justify-between gap-3 w-full sm:w-auto min-w-[260px] max-w-[360px] px-3 py-2 rounded-xl border transition-all text-left shadow-lg ${
          isOpen
            ? 'bg-[#131B2E] border-purple-500/60 ring-2 ring-purple-500/20'
            : 'bg-[#0D1323]/95 border-[#1F2A44] hover:border-purple-500/45 hover:bg-[#131B2E]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600/25 to-blue-600/20 border border-purple-500/35 flex items-center justify-center text-purple-300 shrink-0 group-hover:scale-105 transition-transform">
            <Cpu className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Active Model
              </span>
              {selectedModel?.isBest && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-amber-500/15 border border-amber-500/30 text-[9px] font-bold text-amber-400">
                  <Award className="w-2.5 h-2.5" />
                  Best
                </span>
              )}
            </div>
            <div className="text-xs font-bold text-white truncate">
              {selectedModel?.name || 'Select a model'}
            </div>
            {selectedModel?.datasetName && (
              <div className="text-[10px] text-slate-400 truncate">
                {selectedModel.datasetName}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeScore && (
            <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-md bg-[#131B2E] border border-[#27334A] text-[10px] font-mono font-semibold text-purple-300">
              {activeScore}
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-purple-400' : 'group-hover:text-slate-200'
            }`}
          />
        </div>
      </button>

      {/* Rich Floating Popover Menu */}
      {isOpen && (
        <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-[min(calc(100vw-2rem),24rem)] rounded-2xl border border-[#27334A] bg-[#0D1323] shadow-2xl shadow-black/80 z-50 overflow-hidden animate-in fade-in duration-150">
          {/* Header + Quick Search */}
          <div className="p-3 border-b border-[#1F2A44] bg-[#131B2E]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                Switch Inference Model
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {models.length} trained
              </span>
            </div>

            {models.length > 3 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search model, dataset, or target..."
                  autoFocus
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#090E1A] border border-[#1F2A44] focus:border-purple-500/60 focus:outline-none text-xs text-slate-200 placeholder:text-slate-500"
                />
              </div>
            )}
          </div>

          {/* Model Items */}
          <div className="max-h-72 overflow-y-auto p-2 space-y-1.5">
            {filtered.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No models match "{query}".
              </div>
            ) : (
              filtered.map((m) => {
                const isSelected = m.id === selectedModel?.id;
                const isClassification =
                  (m.problemType || 'Classification').toLowerCase() === 'classification';
                const scoreLabel = formatScoreBadge(m);

                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleChoose(m.id)}
                    className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-all ${
                      isSelected
                        ? 'bg-purple-600/15 border-purple-500/50 shadow-sm'
                        : 'bg-[#131B2E]/50 border-transparent hover:border-[#27334A] hover:bg-[#131B2E]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          isSelected
                            ? 'bg-purple-600 text-white'
                            : 'bg-[#090E1A] border border-[#1F2A44] text-slate-400'
                        }`}
                      >
                        <Cpu className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-white truncate">
                            {m.name}
                          </span>
                          {m.isBest && (
                            <span className="px-1.5 py-0.2 rounded bg-amber-500/15 border border-amber-500/30 text-[9px] font-bold text-amber-400 shrink-0">
                              Best
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate mt-0.5" title={m.datasetName}>
                          {m.datasetName}
                          {m.target ? ` • ${m.target}` : ''}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                              isClassification
                                ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                                : 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                            }`}
                          >
                            {m.problemType || 'Classification'}
                          </span>
                          {scoreLabel && (
                            <span className="text-[10px] font-mono font-semibold text-emerald-400">
                              {scoreLabel}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {isSelected && (
                      <div className="w-5 h-5 rounded-full bg-purple-600/25 border border-purple-500/50 flex items-center justify-center text-purple-300 shrink-0">
                        <Check className="w-3 h-3" />
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Footer Train CTA */}
          <div className="p-2.5 border-t border-[#1F2A44] bg-[#090E1A]/80">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/model-training');
              }}
              className="w-full py-2 px-3 rounded-xl bg-[#131B2E] hover:bg-purple-600/20 border border-[#1F2A44] hover:border-purple-500/40 text-xs font-semibold text-purple-300 flex items-center justify-center gap-1.5 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Train New Model</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModelSelector;

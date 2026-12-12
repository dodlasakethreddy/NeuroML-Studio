import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Database,
  ChevronDown,
  Search,
  Check,
  Plus,
  Table2,
  Sparkles,
} from 'lucide-react';

export const DatasetSelector = ({
  datasets = [],
  selectedDataset,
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

  const filtered = datasets.filter((d) =>
    (d.name || '').toLowerCase().includes(query.trim().toLowerCase())
  );

  const handleChoose = (datasetId) => {
    setIsOpen(false);
    setQuery('');
    if (onSelect) onSelect(datasetId);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`group flex items-center justify-between gap-3 w-full sm:w-auto min-w-[250px] max-w-[340px] px-3 py-2 rounded-xl border transition-all text-left shadow-lg ${
          isOpen
            ? 'bg-[#131B2E] border-purple-500/60 ring-2 ring-purple-500/20'
            : 'bg-[#0D1323]/95 border-[#1F2A44] hover:border-purple-500/45 hover:bg-[#131B2E]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600/25 to-blue-600/20 border border-purple-500/35 flex items-center justify-center text-purple-300 shrink-0 group-hover:scale-105 transition-transform">
            <Database className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Active Dataset
              </span>
            </div>
            <div className="text-xs font-bold text-white truncate">
              {selectedDataset?.name || 'Select a dataset'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {selectedDataset?.rows != null && (
            <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-md bg-[#131B2E] border border-[#27334A] text-[10px] font-mono text-slate-300">
              {Number(selectedDataset.rows).toLocaleString()} × {selectedDataset.columns || '—'}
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
                Switch Workspace Dataset
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {datasets.length} available
              </span>
            </div>

            {datasets.length > 3 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search datasets..."
                  autoFocus
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#090E1A] border border-[#1F2A44] focus:border-purple-500/60 focus:outline-none text-xs text-slate-200 placeholder:text-slate-500"
                />
              </div>
            )}
          </div>

          {/* Dataset Items */}
          <div className="max-h-72 overflow-y-auto p-2 space-y-1.5">
            {filtered.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No datasets match "{query}".
              </div>
            ) : (
              filtered.map((ds) => {
                const isSelected = ds.id === selectedDataset?.id;
                const isClassification =
                  (ds.type || 'Classification').toLowerCase() === 'classification';

                return (
                  <button
                    key={ds.id}
                    type="button"
                    onClick={() => handleChoose(ds.id)}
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
                        <Table2 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {ds.name}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span className="text-[10px] font-mono text-slate-400">
                            {Number(ds.rows || 0).toLocaleString()} rows • {ds.columns || 0} cols
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                              isClassification
                                ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                                : 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                            }`}
                          >
                            {ds.type || 'Tabular'}
                          </span>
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

          {/* Footer Upload CTA */}
          <div className="p-2.5 border-t border-[#1F2A44] bg-[#090E1A]/80">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/upload-dataset');
              }}
              className="w-full py-2 px-3 rounded-xl bg-[#131B2E] hover:bg-purple-600/20 border border-[#1F2A44] hover:border-purple-500/40 text-xs font-semibold text-purple-300 flex items-center justify-center gap-1.5 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Upload New CSV Dataset</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DatasetSelector;

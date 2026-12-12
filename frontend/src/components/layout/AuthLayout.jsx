import React from 'react';
import { BrainCircuit, ShieldCheck, Layers, Database, Zap, Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const HIGHLIGHTS = [
  {
    icon: Layers,
    title: 'Unified Preprocessing & ML Pipelines',
    desc: 'Automatic imputation, scaling, encoding, and training across 17 Scikit-learn & XGBoost algorithms.',
  },
  {
    icon: Database,
    title: 'Isolated Cloud Persistence',
    desc: 'Per-user CSV datasets and .joblib model bundles stored privately in Supabase Storage & Neon PostgreSQL.',
  },
  {
    icon: Zap,
    title: 'Real-Time Inference Studio',
    desc: 'Dynamic feature forms, class probability breakdowns, confidence scoring, and authenticated model export.',
  },
];

export const AuthLayout = ({ title, subtitle, children }) => {
  const { isDark, toggleTheme } = useTheme();
  return (
    <div className="min-h-screen bg-[#090E1A] text-[#F8FAFC] grid grid-cols-1 lg:grid-cols-2 relative overflow-hidden">
      {/* Top-right Theme Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        title={isDark ? 'Switch to White Theme' : 'Switch to Dark Theme'}
        className="fixed top-4 right-4 z-50 p-2.5 rounded-xl bg-[#131B2E] border border-[#1F2A44] hover:border-purple-500/40 text-slate-300 shadow-lg transition-all"
      >
        {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-purple-400" />}
      </button>
      {/* Subtle background glow */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(139,92,246,0.10),transparent_45%),radial-gradient(ellipse_at_bottom_right,rgba(59,130,246,0.08),transparent_45%)]" />

      {/* Left Panel: Product Overview (Desktop) */}
      <div className="hidden lg:flex flex-col justify-between p-12 xl:p-16 border-r border-[#1F2A44] bg-[#0B1120]/80 relative z-10">
        <div>
          <div className="inline-flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600/15 border border-purple-500/35 flex items-center justify-center text-purple-400">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-white">
                NeuroML <span className="text-purple-400">Studio</span>
              </div>
              <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">
                AutoML &amp; Inference Platform
              </div>
            </div>
          </div>

          <div className="mt-14 max-w-lg">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/25 text-[11px] font-semibold text-purple-300 mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Cloud ML Workspace</span>
            </div>
            <h1 className="text-3xl xl:text-4xl font-bold text-white tracking-tight leading-tight">
              From raw CSV to production predictions in minutes.
            </h1>
            <p className="text-sm text-slate-400 mt-4 leading-relaxed">
              Explore tabular datasets, benchmark classification and regression models head-to-head, and serve repeatable predictions—all in one workspace.
            </p>
          </div>

          <div className="mt-10 space-y-5 max-w-lg">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-lg bg-[#131B2E] border border-[#1F2A44] flex items-center justify-center text-purple-400 shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-white">{item.title}</h3>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-[11px] text-slate-500 pt-8 border-t border-[#1F2A44]/70">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>JWT-authenticated · Per-user isolated datasets &amp; model artifacts</span>
        </div>
      </div>

      {/* Right Panel: Auth Form */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-10 relative z-10">
        {/* Mobile Brand Header */}
        <div className="flex lg:hidden items-center gap-2.5 mb-6">
          <div className="w-9 h-9 rounded-xl bg-purple-600/15 border border-purple-500/35 flex items-center justify-center text-purple-400">
            <BrainCircuit className="w-5 h-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white">
            NeuroML <span className="text-purple-400">Studio</span>
          </span>
        </div>

        <div className="w-full max-w-[420px] bg-[#131B2E] border border-[#1F2A44] rounded-2xl shadow-2xl p-7 sm:p-8 flex flex-col gap-6">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">{title}</h2>
            {subtitle && (
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">{subtitle}</p>
            )}
          </div>

          {children}
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;

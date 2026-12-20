import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ChevronLeft,
  Sun,
  Moon,
  Cpu,
  Sliders,
  Zap,
  ShieldCheck,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import BrandLogo from '../common/BrandLogo';

const FEATURE_KEYWORDS = [
  '1-Click AutoML',
  '17 ML Algorithms',
  'Explainable AI (XAI)',
  '50k-Row Batch CSV',
  'Neon + Supabase',
];

const HERO_FEATURES = [
  {
    icon: Cpu,
    keyword: 'AutoML Benchmark',
    title: '1-Click Multi-Model Training',
    desc: 'Evaluate 8 classification & 9 regression algorithms asynchronously with Top-K saving.',
  },
  {
    icon: Sliders,
    keyword: 'Zero Skew',
    title: 'Leakage-Free Preprocessing',
    desc: 'Imputation, One-Hot / Ordinal encoding & scalers bundled inside every .joblib model.',
  },
  {
    icon: Zap,
    keyword: 'Live + Batch API',
    title: 'Real-Time & CSV Scoring',
    desc: 'Dynamic prediction forms, 50,000-row batch CSV scoring & copyable cURL / Python snippets.',
  },
  {
    icon: ShieldCheck,
    keyword: 'Cloud Isolated',
    title: 'Neon PostgreSQL + Supabase',
    desc: 'JWT-authenticated multi-tenant storage for datasets, leaderboards & prediction logs.',
  },
];

export const SplitAuthShell = ({
  badgeIcon: BadgeIcon = Sparkles,
  title,
  subtitle,
  switchPrompt,
  switchLabel,
  switchTo,
  children,
}) => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen w-full bg-[#090E1A] grid grid-cols-1 lg:grid-cols-12">
      {/* LEFT SHOWCASE PANEL (Desktop) */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-6 p-3.5 xl:p-4 bg-[#0B1020]">
        <div
          className="hero-dark-banner relative w-full h-full min-h-[680px] rounded-2xl overflow-hidden bg-cover bg-center border border-[#1F2A44] flex flex-col justify-between p-8 xl:p-10"
          style={{
            backgroundImage: `
              linear-gradient(
                165deg,
                rgba(11, 16, 32, 0.82) 0%,
                rgba(19, 27, 46, 0.86) 45%,
                rgba(9, 14, 26, 0.96) 100%
              ),
              url('https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&q=90')
            `,
          }}
        >
          {/* Ambient radial glow */}
          <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-purple-600/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-blue-600/15 blur-3xl" />

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between gap-4">
            <Link to="/" className="flex items-center gap-2.5 text-white">
              <BrandLogo size={38} />
              <div>
                <span className="font-display text-lg font-bold tracking-tight text-white block leading-none">
                  Neuro<span className="text-purple-300">ML</span> Studio
                </span>
                <span className="text-[10px] uppercase tracking-[0.18em] text-slate-400 font-semibold">
                  AutoML Workbench
                </span>
              </div>
            </Link>

            <Link
              to="/"
              className="px-3.5 py-1.5 rounded-full text-[11px] font-medium text-white bg-white/10 backdrop-blur-md border border-white/15 hover:bg-white/20 transition-all inline-flex items-center gap-1.5"
            >
              <ChevronLeft size={14} />
              Back to app
            </Link>
          </div>

          {/* Center Hero + Feature Keywords */}
          <div className="relative z-10 my-auto py-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-400/30 backdrop-blur-md mb-4">
              <Sparkles size={13} className="text-purple-300" />
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-purple-200">
                Cloud AutoML &amp; XAI Platform
              </span>
            </div>

            <h1 className="text-3xl xl:text-4xl font-bold text-white leading-[1.14] tracking-tight">
              Make Tabular Data{' '}
              <span className="text-purple-300">Think Smarter.</span>
            </h1>

            <p className="mt-3 max-w-lg text-[13px] leading-relaxed text-slate-300">
              Go from raw CSV upload to EDA, leakage-free preprocessing, 17-algorithm AutoML benchmarking,
              and live API inference inside one unified workspace.
            </p>

            {/* Keyword Chips */}
            <div className="flex flex-wrap gap-2 mt-4">
              {FEATURE_KEYWORDS.map((kw) => (
                <span
                  key={kw}
                  className="px-2.5 py-1 rounded-lg bg-[#0D1323]/85 border border-purple-400/25 text-[11px] font-semibold text-purple-200 backdrop-blur-sm"
                >
                  {kw}
                </span>
              ))}
            </div>

            {/* 2x2 Implemented Feature Highlights */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 mt-5">
              {HERO_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="rounded-xl border border-white/10 bg-[#0D1323]/85 backdrop-blur-md p-3.5 flex items-start gap-3"
                  >
                    <div className="w-8 h-8 rounded-lg bg-purple-500/15 border border-purple-400/25 flex items-center justify-center text-purple-300 shrink-0 mt-0.5">
                      <Icon size={15} />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-purple-300 block">
                        {feat.keyword}
                      </span>
                      <h3 className="text-xs font-bold text-white leading-snug mt-0.5">
                        {feat.title}
                      </h3>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                        {feat.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Strip */}
          <div className="relative z-10 flex items-center justify-between pt-4 border-t border-white/10 text-[11px] text-slate-400">
            <span>Scikit-Learn • XGBoost • FastAPI • React 18</span>
            <span className="text-emerald-300 font-semibold">End-to-End Encrypted Auth</span>
          </div>
        </div>
      </div>

      {/* RIGHT AUTH FORM PANEL */}
      <div className="lg:col-span-6 xl:col-span-6 bg-[#0B1020] relative flex items-center justify-center px-5 sm:px-10 lg:px-12 py-10 overflow-y-auto">
        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? 'Switch to White Theme' : 'Switch to Dark Studio'}
          className="fixed lg:absolute top-4 right-4 z-30 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#131B2E] border border-[#27334A] hover:border-purple-500/40 text-xs font-semibold text-slate-200 shadow-sm transition-all"
        >
          {isDark ? (
            <>
              <Sun className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">White Theme</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-purple-400" />
              <span className="hidden sm:inline">Dark Studio</span>
            </>
          )}
        </button>

        <div className="w-full max-w-[430px] neu-card p-6 sm:p-8 rounded-2xl">
          {/* Mobile Brand Header */}
          <Link to="/" className="flex lg:hidden items-center gap-2.5 mb-6 text-white">
            <BrandLogo size={32} />
            <span className="font-display text-lg font-bold">
              Neuro<span className="text-purple-400">ML</span> Studio
            </span>
          </Link>

          {/* Form Heading */}
          <div className="mb-6">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center mb-4">
              <BadgeIcon size={18} className="text-purple-400" />
            </div>

            <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-white">
              {title}
            </h2>

            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              {subtitle}
            </p>

            {switchPrompt && (
              <p className="text-xs text-slate-400 mt-2.5">
                {switchPrompt}{' '}
                <Link
                  to={switchTo}
                  className="text-purple-400 font-semibold hover:text-purple-300 transition-colors"
                >
                  {switchLabel}
                </Link>
              </p>
            )}
          </div>

          {children}

          {/* Mobile Feature Keywords Strip */}
          <div className="flex lg:hidden flex-wrap gap-1.5 mt-5 pt-4 border-t border-[#1F2A44]">
            {FEATURE_KEYWORDS.map((kw) => (
              <span
                key={kw}
                className="px-2 py-0.5 rounded-md bg-purple-500/10 border border-purple-500/25 text-[10px] font-semibold text-purple-300"
              >
                {kw}
              </span>
            ))}
          </div>

          {/* Footer */}
          <div className="mt-6 pt-4 border-t border-[#1F2A44] text-center">
            <p className="text-[11px] text-slate-400">
              Protected workspace · Neon DB &amp; Supabase Storage
            </p>
            <p className="text-[10px] text-slate-500 mt-1">
              © 2026 NeuroML Studio. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SplitAuthShell;

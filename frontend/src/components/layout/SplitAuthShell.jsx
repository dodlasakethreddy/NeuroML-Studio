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
  Lock,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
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
    badgeBg: 'from-purple-600 to-violet-600',
    kwColorLight: 'text-purple-600',
    kwColorDark: 'text-purple-300',
  },
  {
    icon: Sliders,
    keyword: 'Zero Skew',
    title: 'Leakage-Free Preprocessing',
    desc: 'Imputation, One-Hot / Ordinal encoding & scalers bundled inside every .joblib model.',
    badgeBg: 'from-blue-500 to-indigo-600',
    kwColorLight: 'text-blue-600',
    kwColorDark: 'text-blue-300',
  },
  {
    icon: Zap,
    keyword: 'Live + Batch API',
    title: 'Real-Time & CSV Scoring',
    desc: 'Dynamic prediction forms, 50,000-row batch CSV scoring & copyable cURL / Python snippets.',
    badgeBg: 'from-emerald-500 to-teal-600',
    kwColorLight: 'text-emerald-600',
    kwColorDark: 'text-emerald-300',
  },
  {
    icon: ShieldCheck,
    keyword: 'Cloud Isolated',
    title: 'Neon PostgreSQL + Supabase',
    desc: 'JWT-authenticated multi-tenant storage for datasets, leaderboards & prediction logs.',
    badgeBg: 'from-amber-500 to-orange-500',
    kwColorLight: 'text-amber-600',
    kwColorDark: 'text-amber-300',
  },
];

const STACK_PILLS = [
  { name: 'Scikit-Learn', dot: 'bg-amber-400' },
  { name: 'XGBoost', dot: 'bg-blue-500' },
  { name: 'FastAPI', dot: 'bg-emerald-500' },
  { name: 'React 18', dot: 'bg-sky-500' },
];

export const AuthField = ({
  id,
  label,
  labelRight,
  icon: Icon,
  rightElement,
  className = '',
  ...inputProps
}) => {
  const { isDark } = useTheme();
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label
          htmlFor={id}
          className={`text-xs font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}
        >
          {label}
        </label>
        {labelRight}
      </div>
      <div className="relative group">
        {Icon && (
          <Icon
            size={16}
            className={`absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
              isDark
                ? 'text-slate-400 group-focus-within:text-purple-400'
                : 'text-slate-400 group-focus-within:text-purple-600'
            }`}
          />
        )}
        <input
          id={id}
          {...inputProps}
          className={`neuroml-auth-input w-full h-12 rounded-xl border text-[13px] font-medium outline-none transition-all duration-200 ${
            Icon ? 'pl-10' : 'pl-4'
          } ${rightElement ? 'pr-11' : 'pr-4'} ${
            isDark
              ? 'bg-[#0D1323] border-[#374B75] text-white placeholder:text-slate-500 hover:border-purple-400/60 focus:border-purple-400 focus:ring-4 focus:ring-purple-500/20'
              : 'bg-slate-50/80 border-slate-300 text-slate-900 placeholder:text-slate-400 shadow-[0_1px_2px_rgba(15,23,42,0.05)] hover:border-purple-400 focus:bg-white focus:border-purple-600 focus:ring-4 focus:ring-purple-500/20'
          } ${className}`}
        />
        {rightElement}
      </div>
    </div>
  );
};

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
  const { isAuthenticated } = useAuth();

  return (
    <div
      className={`min-h-screen w-full relative overflow-x-hidden grid grid-cols-1 lg:grid-cols-12 transition-colors duration-300 ${
        isDark
          ? 'bg-[#090E1A]'
          : 'bg-gradient-to-br from-[#EAE4FF] via-[#F7F5FF] to-[#E2EBFF]'
      }`}
    >
      {/* Decorative soft ambient blobs */}
      <div
        className={`pointer-events-none fixed -top-24 -left-24 w-96 h-96 rounded-full blur-3xl ${
          isDark ? 'bg-purple-600/15' : 'bg-purple-400/25'
        }`}
      />
      <div
        className={`pointer-events-none fixed -bottom-24 -right-24 w-96 h-96 rounded-full blur-3xl ${
          isDark ? 'bg-blue-600/15' : 'bg-indigo-400/25'
        }`}
      />

      {/* Main Full-Viewport Split Layout */}

      {/* LEFT FULL-HEIGHT SHOWCASE PANEL (Desktop) */}
      <div className="hidden lg:flex lg:col-span-7 p-4 min-h-screen relative z-10">
        <div
          className={`relative w-full h-full rounded-3xl overflow-hidden bg-cover bg-no-repeat flex flex-col justify-between p-8 xl:p-11 border transition-all ${
            isDark
              ? 'border-[#2E3F66] bg-center shadow-2xl'
              : 'border-slate-300/90 bg-right-top shadow-[0_24px_60px_-15px_rgba(109,40,217,0.18)]'
          }`}
            style={{
              backgroundImage: isDark
                ? `linear-gradient(125deg, rgba(9, 14, 26, 0.88) 0%, rgba(19, 27, 46, 0.68) 50%, rgba(9, 14, 26, 0.84) 100%), url('/images/auth-hero-bg.jpg')`
                : `linear-gradient(108deg, rgba(255, 255, 255, 0.94) 0%, rgba(248, 246, 255, 0.82) 48%, rgba(255, 255, 255, 0.08) 100%), url('/images/auth-hero-brain-light.jpg')`,
            }}
          >
            {/* Top Bar */}
            <div className="relative z-10 flex items-center justify-between gap-4">
              <Link to="/" className="flex items-center gap-3">
                <BrandLogo size={40} />
                <div>
                  <span
                    className={`font-display text-lg font-bold tracking-tight block leading-none ${
                      isDark ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    Neuro<span className={isDark ? 'text-purple-300' : 'text-purple-600'}>ML</span> Studio
                  </span>
                  <span
                    className={`text-[10px] uppercase tracking-[0.2em] font-semibold mt-1 block ${
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    AutoML Workbench
                  </span>
                </div>
              </Link>

              <Link
                to={isAuthenticated ? '/' : '/about'}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-all inline-flex items-center gap-1.5 shadow-sm ${
                  isDark
                    ? 'text-white bg-white/10 backdrop-blur-md border-white/25 hover:bg-white/20 hover:border-white/40'
                    : 'text-slate-700 bg-white/90 backdrop-blur-md border-slate-300 hover:bg-white hover:border-purple-400'
                }`}
              >
                {isAuthenticated ? (
                  <>
                    <ChevronLeft size={14} />
                    Back to app
                  </>
                ) : (
                  <>
                    <Sparkles size={13} className="text-purple-500" />
                    About Platform
                  </>
                )}
              </Link>
            </div>

            {/* Hero Copy + 2x2 Feature Cards */}
            <div className="relative z-10 my-auto py-5">
              <div
                className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.16em] mb-4 ${
                  isDark
                    ? 'bg-purple-500/20 border border-purple-400/35 text-purple-200 backdrop-blur-md'
                    : 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-md shadow-purple-500/25'
                }`}
              >
                <Sparkles size={12} />
                <span>Cloud AutoML &amp; XAI Platform</span>
              </div>

              <h1
                className={`text-3xl xl:text-[40px] font-extrabold leading-[1.12] tracking-tight max-w-md ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                Make Tabular Data{' '}
                <span
                  className={
                    isDark
                      ? 'bg-gradient-to-r from-purple-300 via-violet-300 to-sky-300 bg-clip-text text-transparent'
                      : 'bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 bg-clip-text text-transparent'
                  }
                >
                  Think Smarter.
                </span>
              </h1>

              <p
                className={`mt-3 max-w-md text-[13px] leading-relaxed ${
                  isDark ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                Go from raw CSV upload to EDA, leakage-free preprocessing, 17-algorithm AutoML
                benchmarking, and live API inference inside one unified workspace.
              </p>

              {/* 2x2 Feature Cards matching reference */}
              <div className="grid grid-cols-2 gap-3 mt-6">
                {HERO_FEATURES.map((feat) => {
                  const Icon = feat.icon;
                  return (
                    <div
                      key={feat.title}
                      className={`rounded-2xl p-3.5 flex items-start gap-3 transition-all backdrop-blur-md ${
                        isDark
                          ? 'border border-white/20 hover:border-purple-400/50 bg-[#0D1323]/85'
                          : 'border border-slate-300/90 bg-white/90 shadow-[0_6px_20px_-6px_rgba(79,70,229,0.12)] hover:border-purple-400'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl bg-gradient-to-br ${feat.badgeBg} flex items-center justify-center text-white shrink-0 shadow-sm mt-0.5`}
                      >
                        <Icon size={16} />
                      </div>
                      <div className="min-w-0">
                        <span
                          className={`text-[9px] font-bold uppercase tracking-wider block ${
                            isDark ? feat.kwColorDark : feat.kwColorLight
                          }`}
                        >
                          {feat.keyword}
                        </span>
                        <h3
                          className={`text-xs font-bold leading-snug mt-0.5 ${
                            isDark ? 'text-white' : 'text-slate-900'
                          }`}
                        >
                          {feat.title}
                        </h3>
                        <p
                          className={`text-[11px] mt-1 leading-relaxed ${
                            isDark ? 'text-slate-400' : 'text-slate-600'
                          }`}
                        >
                          {feat.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Tech Footer */}
            <div
              className={`relative z-10 flex items-center justify-between pt-4 border-t text-[11px] ${
                isDark ? 'border-white/20 text-slate-300' : 'border-slate-300/80 text-slate-600'
              }`}
            >
              <div className="flex flex-wrap items-center gap-3.5 font-medium">
                {STACK_PILLS.map((item) => (
                  <span key={item.name} className="inline-flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                    <span>{item.name}</span>
                  </span>
                ))}
              </div>
              <span
                className={`inline-flex items-center gap-1.5 font-semibold shrink-0 ${
                  isDark ? 'text-emerald-300' : 'text-emerald-700'
                }`}
              >
                <Lock size={12} />
                End-to-End Encrypted Auth
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT FULL-HEIGHT AUTH PANEL */}
        <div className="lg:col-span-5 min-h-screen flex items-center justify-center p-5 sm:p-8 lg:px-10 xl:px-12 relative z-10">
          <div
            className={`relative w-full max-w-[460px] rounded-3xl p-6 sm:p-8 border overflow-hidden transition-all ${
              isDark
                ? 'bg-[#131B2E]/95 border-[#2E3F66] ring-1 ring-white/5 shadow-2xl'
                : 'bg-white/95 backdrop-blur-xl border-slate-300/90 shadow-[0_24px_60px_-15px_rgba(79,70,229,0.18)]'
            }`}
          >
            {/* Mobile Brand Header */}
            <Link to="/" className="flex lg:hidden items-center gap-2.5 mb-5">
              <BrandLogo size={32} />
              <span
                className={`font-display text-lg font-bold ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                Neuro<span className={isDark ? 'text-purple-400' : 'text-purple-600'}>ML</span> Studio
              </span>
            </Link>

            {/* Form Heading + Integrated Theme Switcher */}
            <div className="mb-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center border ${
                    isDark
                      ? 'bg-purple-500/15 border-purple-500/40 text-purple-300'
                      : 'bg-purple-100/80 border-purple-300 text-purple-600 shadow-sm'
                  }`}
                >
                  <BadgeIcon size={19} />
                </div>

                <button
                  type="button"
                  onClick={toggleTheme}
                  title={isDark ? 'Switch to White Theme' : 'Switch to Dark Studio'}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all ${
                    isDark
                      ? 'bg-[#0D1323] border-[#374B75] hover:border-purple-400/60 text-slate-200'
                      : 'bg-slate-50 border-slate-300 hover:border-purple-400 hover:bg-purple-50/70 text-slate-700 shadow-sm'
                  }`}
                >
                  {isDark ? (
                    <>
                      <Sun className="w-3.5 h-3.5 text-amber-400" />
                      <span>White Theme</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5 text-purple-600" />
                      <span>Dark Theme</span>
                    </>
                  )}
                </button>
              </div>

              <h2
                className={`text-2xl sm:text-[28px] font-extrabold tracking-tight ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                {title}
              </h2>

              <p className={`text-xs mt-1.5 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {subtitle}
              </p>

              {switchPrompt && (
                <p className={`text-xs mt-2.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {switchPrompt}{' '}
                  <Link
                    to={switchTo}
                    className={`font-semibold transition-colors ${
                      isDark ? 'text-purple-300 hover:text-purple-200' : 'text-purple-600 hover:text-purple-700'
                    }`}
                  >
                    {switchLabel}
                  </Link>
                </p>
              )}
            </div>

            {children}

            {/* Mobile Feature Keywords Strip */}
            <div
              className={`flex lg:hidden flex-wrap gap-1.5 mt-5 pt-4 border-t ${
                isDark ? 'border-[#2E3F66]' : 'border-slate-300'
              }`}
            >
              {FEATURE_KEYWORDS.map((kw) => (
                <span
                  key={kw}
                  className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${
                    isDark
                      ? 'bg-purple-500/10 border-purple-500/35 text-purple-300'
                      : 'bg-purple-50 border-purple-300 text-purple-700'
                  }`}
                >
                  {kw}
                </span>
              ))}
            </div>

            {/* Footer */}
            <div
              className={`mt-6 pt-4 border-t text-center ${
                isDark ? 'border-[#2E3F66]' : 'border-slate-200'
              }`}
            >
              <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Protected workspace · Neon DB &amp; Supabase Storage
              </p>
              <p className={`text-[10px] mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                © 2026 NeuroML Studio. All rights reserved.
              </p>
            </div>
          </div>
        </div>
    </div>
  );
};

export default SplitAuthShell;

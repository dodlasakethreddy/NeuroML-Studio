import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  Cpu,
  Sliders,
  BarChart3,
  Zap,
  ShieldCheck,
  Database,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import useDocumentTitle from '../hooks/useDocumentTitle';

export const Landing = () => {
  useDocumentTitle(
    'Cloud AutoML & Explainable ML Platform',
    'NeuroML Studio: upload CSVs, explore EDA, configure leakage-free preprocessing, benchmark 17 AutoML models, and run live or 50k-row batch predictions.'
  );
  const navigate = useNavigate();
  const { enterDemoMode } = useAuth();
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState(null);

  const handleDemo = async () => {
    setIsDemoLoading(true);
    setDemoError(null);
    try {
      const ok = await enterDemoMode();
      if (ok) navigate('/');
    } catch (err) {
      setDemoError(err?.message || 'Could not launch Demo Workspace. Please try again.');
    } finally {
      setIsDemoLoading(false);
    }
  };

  const capabilities = [
    {
      icon: Database,
      title: '1. Data Explorer & Profiling',
      desc: 'Inspect schemas, missing values, duplicates, descriptive stats, correlation heatmaps, and scatter plots across thousands of rows.',
      badge: 'EDA',
    },
    {
      icon: Sliders,
      title: '2. Leakage-Free Preprocessing',
      desc: 'Imputation, deduplication, One-Hot / Ordinal encoding, and feature scaling bundled inside every serialized .joblib pipeline.',
      badge: 'Zero Skew',
    },
    {
      icon: Cpu,
      title: '3. 17-Algorithm AutoML + XAI',
      desc: 'Benchmark 8 Classification and 9 Regression models with K-Fold CV, RandomizedSearchCV, ROC curves, and Feature Importance.',
      badge: 'AutoML',
    },
    {
      icon: Zap,
      title: '4. Live, What-If & Batch CSV',
      desc: 'Run single-row inference with local explanations, simulate What-If sliders, or score up to 50,000 rows in Batch CSV mode.',
      badge: 'Inference',
    },
  ];

  return (
    <div className="flex flex-col gap-8 py-4">
      {/* Hero Section */}
      <section className="neu-card p-6 sm:p-10 relative overflow-hidden">
        <div className="max-w-3xl space-y-5 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/15 border border-purple-500/30 text-[11px] font-bold text-purple-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Cloud AutoML &amp; Explainable AI Workbench</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Make Tabular Data{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
              Think Smarter.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
            Go from raw CSV upload to exploratory analysis, leakage-free preprocessing, 17-algorithm AutoML benchmarking, and real-time or 50,000-row batch inference in one unified workspace.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              variant="primary"
              size="lg"
              leftIcon={Sparkles}
              isLoading={isDemoLoading}
              onClick={handleDemo}
            >
              {isDemoLoading ? 'Launching Demo...' : 'Explore Demo Workspace'}
            </Button>
            <Link to="/login">
              <Button variant="secondary" size="lg" rightIcon={ArrowRight}>
                Sign In / Register
              </Button>
            </Link>
            <Link to="/docs">
              <Button variant="outline" size="lg" leftIcon={BookOpen}>
                Documentation
              </Button>
            </Link>
          </div>

          {demoError && (
            <p className="text-xs text-rose-400 font-medium pt-1">{demoError}</p>
          )}

          <div className="flex flex-wrap items-center gap-4 pt-2 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              JWT Multi-Tenant Isolation
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-purple-400" />
              Neon PostgreSQL + Supabase Storage
            </span>
          </div>
        </div>
      </section>

      {/* 4-Stage Workflow */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {capabilities.map((cap) => {
          const Icon = cap.icon;
          return (
            <div key={cap.title} className="neu-card p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h2 className="text-sm font-bold text-white">{cap.title}</h2>
                </div>
                <Badge variant="purple" size="xs">{cap.badge}</Badge>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{cap.desc}</p>
            </div>
          );
        })}
      </section>
    </div>
  );
};

export default Landing;

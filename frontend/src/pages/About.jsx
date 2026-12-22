import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Target,
  Compass,
  Cpu,
  ShieldCheck,
  Database,
  Layers,
  Zap,
  ArrowRight,
} from 'lucide-react';
import PageHeader from '../components/layout/PageHeader';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import useDocumentTitle from '../hooks/useDocumentTitle';

export const About = () => {
  useDocumentTitle(
    'About Us',
    'Learn about NeuroML Studio — an end-to-end cloud AutoML, data preprocessing, explainability, and inference platform.'
  );

  const pillars = [
    {
      icon: Layers,
      title: 'Leakage-Free Preprocessing',
      desc: 'Imputation, duplicate removal, One-Hot / Ordinal encoding, and feature scaling are fit strictly on training splits and serialized inside every .joblib pipeline.',
      color: 'purple',
    },
    {
      icon: Cpu,
      title: '17-Algorithm AutoML Engine',
      desc: 'Evaluate 8 classification and 9 regression algorithms with optional K-Fold cross-validation, RandomizedSearchCV tuning, class balancing, and Top-1 best model persistence.',
      color: 'blue',
    },
    {
      icon: Sparkles,
      title: 'Explainable AI (XAI)',
      desc: 'Inspect confusion matrices, ROC curves, decision-threshold trade-offs, residual diagnostics, global feature importance, and local per-prediction explanations.',
      color: 'emerald',
    },
    {
      icon: Zap,
      title: 'Live & 50k-Row Batch Inference',
      desc: 'Score single records with a What-If sensitivity simulator, score up to 50,000 rows via Batch CSV, or integrate via copyable cURL and Python snippets.',
      color: 'amber',
    },
  ];

  const stack = [
    { layer: 'Frontend', tech: 'React 18, Vite, Tailwind CSS, Recharts, Lucide Icons' },
    { layer: 'Backend API', tech: 'FastAPI (Python), Pydantic v2, Uvicorn' },
    { layer: 'ML & XAI', tech: 'Scikit-Learn, XGBoost, Pandas, NumPy, Joblib' },
    { layer: 'Database', tech: 'Neon Cloud PostgreSQL (SQLAlchemy ORM)' },
    { layer: 'Object Storage', tech: 'Supabase Private Storage Buckets (.csv, .joblib, batch outputs)' },
    { layer: 'Security', tech: 'JWT Bearer & HTTP-Only Cookie Auth, bcrypt Password Hashing' },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="About NeuroML Studio"
        subtitle="A unified cloud AutoML workbench built to take tabular data from raw CSV upload to explainable production inference."
        actions={
          <div className="flex items-center gap-2">
            <Link to="/docs">
              <Button variant="secondary" size="sm">Read Docs</Button>
            </Link>
            <Link to="/model-training">
              <Button variant="primary" size="sm" rightIcon={ArrowRight}>Open Studio</Button>
            </Link>
          </div>
        }
      />

      {/* Mission & Vision */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="neu-card p-6 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400">
              <Target className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-white">Our Mission</h3>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Make rigorous, reproducible tabular machine learning accessible without sacrificing engineering discipline. Every step—from exploratory profiling to serialized deployment—follows clean ML best practices.
          </p>
        </div>

        <div className="neu-card p-6 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400">
              <Compass className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-white">Our Vision &amp; Goals</h3>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Eliminate the gap between notebook experimentation and usable inference tools. Users can inspect data quality, prevent target leakage, benchmark models fairly, and generate explainable predictions in one workspace.
          </p>
        </div>
      </div>

      {/* Core Capabilities */}
      <div className="neu-card p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#2E3F66]">
          <h3 className="text-sm font-bold text-white">Platform Architecture Highlights</h3>
          <Badge variant="purple" size="xs">End-to-End Pipeline</Badge>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pillars.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="p-4 rounded-xl bg-[#0D1323] border border-[#2E3F66] space-y-2">
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 text-purple-400 shrink-0" />
                  <h4 className="text-xs font-bold text-white">{item.title}</h4>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Verified Technology Stack */}
      <div className="neu-card p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#2E3F66]">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Technology Stack</h3>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Multi-Tenant Isolated</span>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {stack.map((row) => (
            <div key={row.layer} className="p-3.5 rounded-xl bg-[#0D1323] border border-[#2E3F66]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-purple-400">{row.layer}</div>
              <div className="text-slate-200 font-medium mt-1 leading-relaxed">{row.tech}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default About;

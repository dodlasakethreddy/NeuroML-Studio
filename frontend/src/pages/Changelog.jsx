import React from 'react';
import { Sparkles, CheckCircle2, Clock } from 'lucide-react';
import PageHeader from '../components/layout/PageHeader';
import Badge from '../components/common/Badge';
import useDocumentTitle from '../hooks/useDocumentTitle';

const RELEASES = [
  {
    version: 'v1.3.0',
    date: 'December 2026',
    badge: 'Latest',
    variant: 'purple',
    items: [
      'Added full SaaS pages: About Us, Documentation, FAQ, Help & Support, Contact Us (backed by Neon DB), Privacy Policy, Terms & Conditions, Changelog, and custom 404.',
      'Added Local Prediction Explainability ("Why This Prediction?") and Interactive What-If Sensitivity Simulator in Predictions.',
      'Added Batch Prediction Breakdown bar, Leaderboard CSV export, and Markdown Model Card export.',
      'Added proactive Target Health Warnings, structured Error & Solution cards, and Light Mode indigo-slate color depth.',
    ],
  },
  {
    version: 'v1.2.0',
    date: 'December 2026',
    badge: 'AutoML & Lifecycle',
    variant: 'blue',
    items: [
      'Preserved saved models and prediction history when deleting a dataset (ON DELETE SET NULL + Removed dataset badge).',
      'Evaluated all algorithms in 1-Click AutoML leaderboard while persisting only the #1 best model to the database.',
      'Added 5,000, 6,000, and 7,000-row realistic starter datasets plus a More Datasets toggle.',
      'Optimized training parallelism and subsampling for fast execution on Render free tier with a Cold-Start status pill.',
    ],
  },
  {
    version: 'v1.1.0',
    date: 'December 2026',
    badge: 'XAI & Preprocessing',
    variant: 'green',
    items: [
      'Connected user Preprocessing recipes (imputation, dedup, encoding, scaling, split) directly into Model Training.',
      'Added Imbalanced Classification class-weight balancing (class_weight="balanced" and XGBoost scale_pos_weight).',
      'Added K-Fold Cross-Validation, RandomizedSearchCV auto-tuning, ROC Curve, and interactive Decision Threshold tuning.',
    ],
  },
  {
    version: 'v1.0.0',
    date: 'Initial Release',
    badge: 'Core Platform',
    variant: 'amber',
    items: [
      'Launched multi-tenant FastAPI + React 18 AutoML platform with Neon PostgreSQL and private Supabase Storage.',
      'Implemented Data Explorer (Overview, 25-row paginated Table View, Statistics, Correlation & Scatter plots) and 17 ML algorithms.',
    ],
  },
];

export const Changelog = () => {
  useDocumentTitle('Changelog', 'Recent updates, new features, and engineering improvements in NeuroML Studio.');

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto">
      <PageHeader
        title="Changelog"
        subtitle="Track new capabilities, AutoML optimizations, and UI improvements shipped to NeuroML Studio."
      />

      <div className="space-y-5">
        {RELEASES.map((rel) => (
          <div key={rel.version} className="neu-card p-6 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#2E3F66]">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <h3 className="text-base font-extrabold text-white font-mono">{rel.version}</h3>
                <Badge variant={rel.variant} size="xs">{rel.badge}</Badge>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                <Clock className="w-3.5 h-3.5" />
                {rel.date}
              </span>
            </div>

            <ul className="space-y-2 text-xs text-slate-300">
              {rel.items.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Changelog;

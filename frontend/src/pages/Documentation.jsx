import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Search,
  Upload,
  Sparkles,
  Sliders,
  Cpu,
  BarChart3,
  TrendingUp,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  X,
} from 'lucide-react';
import PageHeader from '../components/layout/PageHeader';
import Badge from '../components/common/Badge';
import useDocumentTitle from '../hooks/useDocumentTitle';

const DOC_SECTIONS = [
  {
    id: 'getting-started',
    title: '1. Getting Started & Demo Workspace',
    icon: Sparkles,
    badge: 'Quickstart',
    summary: 'Create an account or launch the Demo Workspace, then load a starter CSV or upload your own.',
    steps: [
      'Sign up with a username, email, and password (or click "Explore Demo Workspace" on the Login page).',
      'On Overview or Upload CSV, load one of the curated high-row starter datasets (5,000 to 7,000 rows) or upload any UTF-8 .csv file.',
      'Your workspace syncs metadata to Neon PostgreSQL and stores files privately in Supabase Storage.',
    ],
    link: { label: 'Open Upload CSV', to: '/upload-dataset' },
  },
  {
    id: 'data-explorer',
    title: '2. Data Explorer & EDA',
    icon: Upload,
    badge: 'Profiling',
    summary: 'Inspect dataset shape, missing values, duplicates, descriptive statistics, and distributions.',
    steps: [
      'Use Overview to inspect column types, missing counts, and unique cardinalities with the All / Numeric / Categorical / Has Missing filters.',
      'Switch to Table View to paginate (25 rows per page), sort columns, and load additional rows on demand.',
      'Use Descriptive Statistics and Visualizations for correlation heatmaps, class/numeric histograms, and scatter plots.',
    ],
    link: { label: 'Open Data Explorer', to: '/data-explorer' },
  },
  {
    id: 'preprocessing',
    title: '3. Leakage-Free Preprocessing',
    icon: Sliders,
    badge: 'Pipeline',
    summary: 'Configure imputation, duplicate removal, categorical encoding, feature scaling, and train/test split.',
    steps: [
      'Pick your target column and exclude unique ID or timestamp columns using the automatic ID-Column Guard.',
      'Choose a 1-click preset (Balanced Default, Tree-Friendly, Linear / SVM Ready) or customize each step manually.',
      'Click "Apply Preprocessing" to preview the transformed schema; your recipe automatically syncs to Model Training.',
    ],
    link: { label: 'Open Preprocessing', to: '/preprocessing' },
  },
  {
    id: 'model-training',
    title: '4. Model Training & 1-Click AutoML',
    icon: Cpu,
    badge: '17 Algorithms',
    summary: 'Train custom selections or benchmark all 8 Classification / 9 Regression algorithms in one click.',
    steps: [
      'Verify Task Type (Classification vs. Regression) and Target Column—the Target Health Check warns if they mismatch.',
      'Optionally enable Balance Imbalanced Classes, K-Fold Cross-Validation (3/5/10-fold), or Auto-Tune (RandomizedSearchCV).',
      'Click "AutoML All" to evaluate every algorithm in the leaderboard and persist only the #1 best model to your registry.',
    ],
    link: { label: 'Open Model Training', to: '/model-training' },
  },
  {
    id: 'comparison-xai',
    title: '5. Model Comparison & Explainability',
    icon: BarChart3,
    badge: 'XAI',
    summary: 'Compare metrics side-by-side, tune decision thresholds, and export leaderboards or model cards.',
    steps: [
      'Inspect the auto-zoomed Performance Chart and ranked Metrics Leaderboard; click Export CSV to download the table.',
      'Click any leaderboard row to view its Confusion Matrix, ROC Curve, interactive Decision Threshold slider, or Regression Residuals.',
      'Visit Saved Models to download .joblib pipeline artifacts or export a Markdown Model Card.',
    ],
    link: { label: 'Open Model Comparison', to: '/model-comparison' },
  },
  {
    id: 'predictions-api',
    title: '6. Predictions, What-If & Batch CSV',
    icon: TrendingUp,
    badge: 'Inference',
    summary: 'Run real-time single predictions with local explanations, simulate What-If changes, or score 50k-row CSVs.',
    steps: [
      'In Single Row mode, fill features (or click Fill Sample) to view predicted outcome, confidence, and "Why This Prediction?" feature drivers.',
      'Use the What-If Simulator sliders to tweak numeric inputs and re-score immediately.',
      'In Batch CSV mode, download the CSV Template, upload up to 50,000 rows, inspect the breakdown bar, and download the scored CSV.',
    ],
    link: { label: 'Open Predictions', to: '/predictions' },
  },
  {
    id: 'data-lifecycle',
    title: '7. Data Retention & Account Controls',
    icon: ShieldCheck,
    badge: 'Security',
    summary: 'Understand how deleting datasets, models, and accounts affects your cloud storage.',
    steps: [
      'Deleting a dataset removes only the raw CSV and preprocessing recipe—saved models trained on it and prediction history are preserved.',
      'Use Settings → Clear All Data to wipe all datasets, models, predictions, and storage files while keeping your account.',
      'Use Settings → Delete Account to permanently remove your user profile and all associated cloud resources.',
    ],
    link: { label: 'Open Settings', to: '/settings' },
  },
];

export const Documentation = () => {
  useDocumentTitle(
    'Documentation',
    'Complete user guide for NeuroML Studio covering CSV upload, EDA, preprocessing, AutoML training, XAI, and predictions.'
  );

  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState(DOC_SECTIONS[0].id);
  const [viewAll, setViewAll] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DOC_SECTIONS;
    return DOC_SECTIONS.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.steps.some((st) => st.toLowerCase().includes(q))
    );
  }, [query]);

  const isSearching = query.trim().length > 0;
  const activeIdx = Math.max(0, filtered.findIndex((s) => s.id === activeId));
  const visibleSections =
    isSearching || viewAll ? filtered : filtered.length > 0 ? [filtered[activeIdx]] : [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Platform Documentation"
        subtitle="Step-by-step guide to every workflow in NeuroML Studio—from CSV upload to explainable inference."
        actions={
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search documentation..."
              className="neu-input w-full pl-8 pr-8 py-1.5 text-xs"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Guide Sections Selector */}
        <aside className="lg:col-span-4 neu-card p-4 space-y-2 lg:sticky lg:top-20">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#2E3F66]">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-purple-400" />
              <span className="text-xs font-bold text-white">Guide Sections</span>
            </div>
            {!isSearching && (
              <button
                type="button"
                onClick={() => setViewAll((prev) => !prev)}
                className="text-[11px] font-semibold text-purple-400 hover:text-purple-300 transition-colors"
              >
                {viewAll ? 'Single View' : 'View All'}
              </button>
            )}
          </div>
          <div className="space-y-1">
            {filtered.map((s) => {
              const isSelected = !isSearching && !viewAll && filtered[activeIdx]?.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setActiveId(s.id);
                    setViewAll(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors font-medium border ${
                    isSelected
                      ? 'bg-purple-600/15 border-purple-500/45 text-purple-300 font-semibold'
                      : 'border-transparent text-slate-300 hover:text-white hover:bg-[#131B2E]'
                  }`}
                >
                  {s.title}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Documentation Cards */}
        <div className="lg:col-span-8 space-y-5">
          {visibleSections.length === 0 ? (
            <div className="neu-card p-8 text-center text-xs text-slate-400">
              No documentation sections matched &quot;{query}&quot;.
            </div>
          ) : (
            visibleSections.map((sec) => {
              const Icon = sec.icon;
              return (
                <section id={sec.id} key={sec.id} className="neu-card p-5 space-y-3.5 scroll-mt-24">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#2E3F66]">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-400">
                        <Icon className="w-4 h-4" />
                      </div>
                      <h3 className="text-sm font-bold text-white">{sec.title}</h3>
                    </div>
                    <Badge variant="purple" size="xs">{sec.badge}</Badge>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{sec.summary}</p>
                  <ul className="space-y-2 text-xs text-slate-400">
                    {sec.steps.map((step, i) => (
                      <li key={i} className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#0D1323] border border-[#2E3F66]">
                        <span className="font-mono text-[10px] font-bold text-purple-400 mt-0.5">0{i + 1}</span>
                        <span className="leading-relaxed text-slate-300">{step}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#263554]">
                    <Link
                      to={sec.link.to}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-400 hover:text-purple-300 transition-colors"
                    >
                      <span>{sec.link.label}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    {!isSearching && !viewAll && filtered.length > 1 && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={activeIdx === 0}
                          onClick={() => setActiveId(filtered[activeIdx - 1].id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0D1323] border border-[#334670] text-xs font-semibold text-slate-300 hover:border-purple-500/50 disabled:opacity-40 transition-colors"
                        >
                          <ArrowLeft className="w-3 h-3" />
                          <span>Prev</span>
                        </button>
                        <button
                          type="button"
                          disabled={activeIdx === filtered.length - 1}
                          onClick={() => setActiveId(filtered[activeIdx + 1].id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0D1323] border border-[#334670] text-xs font-semibold text-slate-300 hover:border-purple-500/50 disabled:opacity-40 transition-colors"
                        >
                          <span>Next</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </section>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default Documentation;

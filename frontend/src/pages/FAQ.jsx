import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, Search, ChevronDown, X, ArrowRight } from 'lucide-react';
import PageHeader from '../components/layout/PageHeader';
import Button from '../components/common/Button';
import useDocumentTitle from '../hooks/useDocumentTitle';

const FAQ_ITEMS = [
  {
    category: 'AutoML & Models',
    q: 'Why does "least populated classes in y have only 1 member" happen?',
    a: 'Stratified splitting in Classification requires at least 2 rows for every class label. This usually happens when a continuous numeric column (like price or ID) is selected while Task Type is set to Classification. Switch Task Type to Regression or remove 1-row rare classes.',
  },
  {
    category: 'Data & Preprocessing',
    q: 'What happens to my saved models if I delete a dataset?',
    a: 'Your trained models (.joblib pipelines) and prediction history are safely preserved. Only the raw CSV file and its preprocessing recipe are removed, and preserved models display a "Removed" dataset tag.',
  },
  {
    category: 'AutoML & Models',
    q: 'How does 1-Click AutoML All decide which model to save?',
    a: 'AutoML evaluates every algorithm in the selected task pool, displays all of them in the run leaderboard, and persists only the #1 best model based on composite validation metrics (F1 / ROC-AUC / Accuracy for Classification, R² / RMSE for Regression).',
  },
  {
    category: 'Data & Preprocessing',
    q: 'Does preprocessing cause data leakage?',
    a: 'No. Imputers, One-Hot / Ordinal encoders, and scalers (Standard, MinMax, Robust) are fit strictly on the training split and bundled inside a Scikit-Learn Pipeline before scoring test rows or future predictions.',
  },
  {
    category: 'Predictions & API',
    q: 'What is the maximum size for Batch CSV predictions?',
    a: 'Batch CSV scoring supports up to 50,000 rows (max 25 MB). Missing values in feature columns are automatically imputed by the saved model pipeline.',
  },
  {
    category: 'Getting Started',
    q: 'Why does the first request sometimes take 15–30 seconds?',
    a: 'The backend runs on Render free-tier hosting, which sleeps after periods of inactivity. When waking up, NeuroML Studio automatically retries safe requests and displays a status pill until the server is ready.',
  },
  {
    category: 'Privacy & Storage',
    q: 'Can other users see my uploaded CSVs or trained models?',
    a: 'No. Every dataset, training job, model artifact, and prediction log is scoped to your authenticated user ID with JWT validation and stored in private Supabase Storage paths.',
  },
];

const CATEGORIES = ['All', 'Getting Started', 'Data & Preprocessing', 'AutoML & Models', 'Predictions & API', 'Privacy & Storage'];

export const FAQ = () => {
  useDocumentTitle('FAQ', 'Frequently asked questions about NeuroML Studio AutoML, preprocessing, predictions, and cloud storage.');

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [openIdx, setOpenIdx] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      const catOk = category === 'All' || item.category === category;
      const textOk = !q || item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [query, category]);

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto">
      <PageHeader
        title="Frequently Asked Questions"
        subtitle="Quick answers on AutoML benchmarking, data leakage prevention, batch scoring, and account data."
        actions={
          <Link to="/contact">
            <Button variant="secondary" size="sm" rightIcon={ArrowRight}>Ask a Question</Button>
          </Link>
        }
      />

      <div className="neu-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search questions..."
            className="neu-input w-full pl-9 pr-8 py-2 text-xs"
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

        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                category === cat
                  ? 'bg-purple-600 border-purple-400/50 text-white'
                  : 'bg-[#0D1323] border-[#334670] text-slate-300 hover:border-purple-500/45'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="neu-card p-8 text-center text-xs text-slate-400">
            No matching questions found. Try clearing your filter or{' '}
            <Link to="/contact" className="text-purple-400 font-semibold hover:underline">contact support</Link>.
          </div>
        ) : (
          filtered.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q} className="neu-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                  className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-white/[0.02] transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <HelpCircle className="w-4 h-4 text-purple-400 shrink-0" />
                    <span className="text-xs sm:text-sm font-bold text-white">{item.q}</span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 pt-1 border-t border-[#263554] text-xs text-slate-300 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default FAQ;

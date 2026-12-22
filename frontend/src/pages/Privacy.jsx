import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, Database, Trash2 } from 'lucide-react';
import PageHeader from '../components/layout/PageHeader';
import useDocumentTitle from '../hooks/useDocumentTitle';

export const Privacy = () => {
  useDocumentTitle('Privacy Policy', 'How NeuroML Studio stores, isolates, and protects your datasets, models, and account data.');

  const sections = [
    {
      icon: Lock,
      title: '1. Account & Authentication Data',
      body: 'NeuroML Studio stores your username, email address, optional profile display details, and a bcrypt-hashed password in Neon Cloud PostgreSQL. Sessions use signed JWT tokens (Bearer header and HTTP-only cookies). Passwords are never stored or logged in plaintext.',
    },
    {
      icon: Database,
      title: '2. Datasets, Models & Inference Logs',
      body: 'Uploaded CSV datasets, serialized .joblib model pipelines, and batch prediction CSVs are stored inside private Supabase Storage buckets under your user-scoped prefix. Every API endpoint enforces ownership checks so only your account can read, download, or delete your resources.',
    },
    {
      icon: Trash2,
      title: '3. Data Retention & Deletion Controls',
      body: 'Deleting an individual dataset removes its CSV file and preprocessing configuration while preserving any trained models and prediction history unless you explicitly delete them. You can permanently purge all workspace data via Settings → Clear All Data, or erase your entire account via Settings → Delete Account.',
    },
    {
      icon: ShieldCheck,
      title: '4. Support Inquiries',
      body: 'Messages submitted via Contact Us are stored in the support_messages table with your name, email, and message content solely for troubleshooting and responding to your inquiry.',
    },
  ];

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto">
      <PageHeader
        title="Privacy Policy"
        subtitle="Clear, transparent details on how NeuroML Studio handles your datasets, models, and account credentials."
      />

      <div className="space-y-4">
        {sections.map((sec) => {
          const Icon = sec.icon;
          return (
            <div key={sec.title} className="neu-card p-5 space-y-2">
              <div className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 text-purple-400 shrink-0" />
                <h3 className="text-sm font-bold text-white">{sec.title}</h3>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed pl-6">{sec.body}</p>
            </div>
          );
        })}
      </div>

      <div className="neu-card p-4 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2">
        <span>Questions about your data?</span>
        <Link to="/contact" className="text-purple-400 font-semibold hover:underline">
          Contact Support →
        </Link>
      </div>
    </div>
  );
};

export default Privacy;

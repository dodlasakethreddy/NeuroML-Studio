import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, CheckCircle2 } from 'lucide-react';
import PageHeader from '../components/layout/PageHeader';
import useDocumentTitle from '../hooks/useDocumentTitle';

export const Terms = () => {
  useDocumentTitle('Terms & Conditions', 'Terms governing the use of NeuroML Studio.');

  const clauses = [
    {
      title: '1. Platform Usage',
      text: 'NeuroML Studio is provided as an AutoML, exploratory data analysis, preprocessing, and inference workbench. You are responsible for maintaining the confidentiality of your account credentials and for all activity performed under your workspace.',
    },
    {
      title: '2. Dataset Ownership & Lawful Content',
      text: 'You retain full ownership of the CSV datasets you upload and the models you train. You must not upload unlawful, malicious, or unauthorized personal data that violates applicable laws or third-party rights.',
    },
    {
      title: '3. Machine Learning Outputs Disclaimer',
      text: 'Model predictions, confidence scores, feature importances, and evaluation metrics depend entirely on the quality and representativeness of your input data. Outputs are analytical aids and should be independently validated before high-stakes medical, financial, or legal decisions.',
    },
    {
      title: '4. Service Availability & Limits',
      text: 'Cloud-hosted instances may experience brief cold-start delays on free hosting tiers and enforce upload limits (up to 50,000 rows / 25 MB for batch scoring) to maintain stability across users.',
    },
  ];

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto">
      <PageHeader
        title="Terms & Conditions"
        subtitle="Usage terms, dataset ownership, and responsibilities when operating NeuroML Studio."
      />

      <div className="neu-card p-6 space-y-5">
        <div className="flex items-center gap-2 pb-3 border-b border-[#2E3F66]">
          <FileText className="w-4 h-4 text-purple-400" />
          <span className="text-sm font-bold text-white">Terms of Service Summary</span>
        </div>

        <div className="space-y-4">
          {clauses.map((c) => (
            <div key={c.title} className="p-4 rounded-xl bg-[#0D1323] border border-[#2E3F66] space-y-1.5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <h3 className="text-xs font-bold text-white">{c.title}</h3>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed pl-6">{c.text}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="neu-card p-4 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2">
        <span>Also review our data handling practices:</span>
        <Link to="/privacy" className="text-purple-400 font-semibold hover:underline">
          Privacy Policy →
        </Link>
      </div>
    </div>
  );
};

export default Terms;

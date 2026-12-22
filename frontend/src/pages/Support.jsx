import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LifeBuoy,
  Activity,
  RefreshCw,
  BookOpen,
  HelpCircle,
  Mail,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import PageHeader from '../components/layout/PageHeader';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import { checkBackendHealth } from '../services/api';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import useDocumentTitle from '../hooks/useDocumentTitle';

export const Support = () => {
  useDocumentTitle('Help & Support', 'Troubleshooting guides, live backend status checks, and support resources for NeuroML Studio.');
  const { isAuthenticated } = useAuth();

  const [health, setHealth] = useState({ state: 'checking', latencyMs: null });
  const [tickets, setTickets] = useState([]);

  const probe = useCallback(async () => {
    setHealth((prev) => ({ ...prev, state: 'checking' }));
    const t0 = performance.now();
    const res = await checkBackendHealth(15000);
    const ms = Math.round(performance.now() - t0);
    setHealth({ state: res.online ? 'online' : 'offline', latencyMs: ms });
  }, []);

  useEffect(() => {
    probe();
    if (isAuthenticated) {
      api
        .get('/support/tickets')
        .then((list) => setTickets(Array.isArray(list) ? list : []))
        .catch(() => {});
    }
  }, [probe, isAuthenticated]);

  const guides = [
    {
      title: 'Backend Waking Up (15–30s Delay)',
      fix: 'Render free-tier instances sleep after inactivity. Wait 20 seconds or click "Check API Status" above until it turns Online.',
    },
    {
      title: 'Training Failed: Least Populated Class / Continuous Target',
      fix: 'You likely selected a numeric column (like price) while Classification was active. Click "Switch to Regression" in the Error & Solution card.',
    },
    {
      title: 'Batch CSV Column Mismatch',
      fix: 'Use the "Download CSV Template" button on Predictions → Batch CSV to get the exact feature headers expected by your model.',
    },
    {
      title: 'CSV Encoding / Parse Errors on Upload',
      fix: 'Export your spreadsheet as "CSV UTF-8 (Comma delimited) (*.csv)" with column names on row 1 and at least 2 rows of data.',
    },
  ];

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto">
      <PageHeader
        title="Help & Support"
        subtitle="Check live API health, troubleshoot common ML pipeline issues, or send a direct support inquiry."
        actions={
          <Link to="/contact">
            <Button variant="primary" size="sm" leftIcon={Mail}>Contact Support</Button>
          </Link>
        }
      />

      {/* Live API Status Card */}
      <div className="neu-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white">Cloud Backend Status</h3>
              <Badge
                variant={health.state === 'online' ? 'green' : health.state === 'checking' ? 'purple' : 'red'}
                size="xs"
              >
                {health.state === 'online'
                  ? `Online (${health.latencyMs}ms)`
                  : health.state === 'checking'
                  ? 'Checking...'
                  : 'Waking Up / Offline'}
              </Badge>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              FastAPI + Neon PostgreSQL + Supabase Storage health probe.
            </p>
          </div>
        </div>
        <Button variant="secondary" size="sm" leftIcon={RefreshCw} onClick={probe}>
          Check API Status
        </Button>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { icon: BookOpen, title: 'Documentation', desc: 'Step-by-step guide for every ML stage.', to: '/docs' },
          { icon: HelpCircle, title: 'FAQ', desc: 'Answers to common AutoML & data questions.', to: '/faq' },
          { icon: LifeBuoy, title: 'Contact Form', desc: 'Submit a bug report or feature request.', to: '/contact' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.to}
              to={card.to}
              className="neu-card-interactive p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <Icon className="w-5 h-5 text-purple-400" />
                <h4 className="text-sm font-bold text-white">{card.title}</h4>
                <p className="text-xs text-slate-400">{card.desc}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-purple-400">
                <span>Open</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          );
        })}
      </div>

      {/* Submitted Support Tickets (signed-in users) */}
      {isAuthenticated && tickets.length > 0 && (
        <div className="neu-card p-6 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-[#2E3F66]">
            <h3 className="text-sm font-bold text-white">Your Submitted Inquiries</h3>
            <Badge variant="purple" size="xs">{tickets.length} ticket(s)</Badge>
          </div>
          <div className="divide-y divide-[#263554] text-xs">
            {tickets.map((t) => (
              <div key={t.ticket_id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-mono font-bold text-purple-400 mr-2">{t.ticket_id}</span>
                  <span className="font-semibold text-white">{t.subject}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="blue" size="xs">{t.category}</Badge>
                  <Badge variant="green" size="xs">{t.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Troubleshooting Guides */}
      <div className="neu-card p-6 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-[#2E3F66]">
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-bold text-white">Common Troubleshooting</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {guides.map((g) => (
            <div key={g.title} className="p-4 rounded-xl bg-[#0D1323] border border-[#2E3F66] space-y-1.5">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <h4 className="text-xs font-bold text-white">{g.title}</h4>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed pl-6">{g.fix}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Support;

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Send, CheckCircle2, AlertCircle, ShieldCheck, Clock } from 'lucide-react';
import PageHeader from '../components/layout/PageHeader';
import Button from '../components/common/Button';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import useDocumentTitle from '../hooks/useDocumentTitle';

export const Contact = () => {
  useDocumentTitle('Contact Us', 'Send feedback, bug reports, or support inquiries to the NeuroML Studio team.');
  const { user } = useAuth();

  const [name, setName] = useState(user?.display_name || user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [category, setCategory] = useState('General');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [submittedTicket, setSubmittedTicket] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) return setError('Please enter your name (at least 2 characters).');
    if (!email.includes('@')) return setError('Please enter a valid email address.');
    if (subject.trim().length < 3) return setError('Please enter a subject.');
    if (message.trim().length < 10) return setError('Please enter a message of at least 10 characters.');

    setIsSubmitting(true);
    try {
      const res = await api.post('/support/contact', {
        name: name.trim(),
        email: email.trim(),
        category,
        subject: subject.trim(),
        message: message.trim(),
      });
      setSubmittedTicket(res);
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err?.message || 'Could not submit your message. Please try again in a moment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto">
      <PageHeader
        title="Contact Us"
        subtitle="Have a question, bug report, or feature request? Submit an inquiry directly to our database."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <div className="lg:col-span-8 neu-card p-6 space-y-4">
          {submittedTicket ? (
            <div className="p-6 rounded-xl bg-emerald-500/10 border border-emerald-500/35 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <h3 className="text-base font-bold text-white">Message Received</h3>
              <p className="text-xs text-slate-300">
                Reference ID:{' '}
                <strong className="font-mono text-emerald-400">{submittedTicket.ticket_id}</strong>
              </p>
              <p className="text-xs text-slate-400">{submittedTicket.message}</p>
              <div className="pt-2">
                <Button variant="secondary" size="sm" onClick={() => setSubmittedTicket(null)}>
                  Send Another Message
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {error && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/35 flex items-center gap-2 text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1.5">Your Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Saketh Reddy"
                    className="neu-input w-full py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="neu-input w-full py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1.5">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="neu-input w-full py-2"
                  >
                    <option value="General">General Inquiry</option>
                    <option value="Bug Report">Bug Report</option>
                    <option value="Feature Request">Feature Request</option>
                    <option value="Data & Models">Data &amp; Model Support</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1.5">Subject</label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Brief summary of your inquiry"
                    className="neu-input w-full py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1.5">Message</label>
                <textarea
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your question, dataset issue, or feedback..."
                  className="neu-input w-full py-2 resize-y"
                />
              </div>

              <div className="flex justify-end">
                <Button type="submit" variant="primary" size="md" leftIcon={Send} isLoading={isSubmitting}>
                  {isSubmitting ? 'Sending...' : 'Submit Inquiry'}
                </Button>
              </div>
            </form>
          )}
        </div>

        {/* Info Sidebar */}
        <div className="lg:col-span-4 space-y-4 text-xs">
          <div className="neu-card p-5 space-y-3">
            <div className="flex items-center gap-2 text-white font-bold">
              <Mail className="w-4 h-4 text-purple-400" />
              <span>Workspace Support</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              Every message submitted here is stored in our Neon PostgreSQL support log with a unique reference ticket ID.
            </p>
          </div>

          <div className="neu-card p-5 space-y-3">
            <div className="flex items-center gap-2 text-white font-bold">
              <Clock className="w-4 h-4 text-blue-400" />
              <span>Self-Service Help</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              For instant answers on preprocessing, AutoML errors, or batch CSV scoring, check our{' '}
              <Link to="/docs" className="text-purple-400 font-semibold hover:underline">Documentation</Link>{' '}
              or <Link to="/faq" className="text-purple-400 font-semibold hover:underline">FAQ</Link>.
            </p>
          </div>

          <div className="neu-card p-5 space-y-2">
            <div className="flex items-center gap-2 text-white font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Privacy Note</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              Do not paste passwords or API tokens into support messages. See our{' '}
              <Link to="/privacy" className="text-purple-400 font-semibold hover:underline">Privacy Policy</Link>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;

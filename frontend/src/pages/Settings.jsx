
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Server,
  RotateCcw,
  Save,
  Cloud,
  Trash2,
  AlertTriangle,
  Database,
  HardDrive,
  Copy,
  Check,
  ShieldCheck,
  Sun,
  Moon,
  Palette,
  Mail,
  Briefcase,
  Link2,
  Lock,
  X,
  Sparkles,
  Activity,
  ArrowUpRight,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { useDataset } from '../context/DatasetContext';
import { useTheme } from '../context/ThemeContext';
import { checkBackendHealth } from '../services/api';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import UserAvatar from '../components/common/UserAvatar';

// Consistent card styling (supports both Dark Studio and html.light White Theme)
const cardStyle = 'neu-card rounded-2xl';

// Improved input styling (supports both Dark Studio and html.light White Theme)
const fieldStyle =
  'neu-input w-full h-11 rounded-xl text-sm disabled:opacity-50';

const sectionTitle = 'text-sm font-bold tracking-wide text-white';

const mutedText = 'text-xs leading-relaxed text-slate-400';

const iconBox =
  'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border';

const SectionHeader = ({
  icon: Icon,
  title,
  description,
  color = 'purple',
}) => {
  const colors = {
    purple: 'bg-purple-500/10 border-purple-500/25 text-purple-400',
    blue: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
    rose: 'bg-rose-500/10 border-rose-500/25 text-rose-400',
    cyan: 'bg-cyan-500/10 border-cyan-500/25 text-cyan-400',
  };

  return (
    <div className="flex items-center gap-3 border-b border-[#2E3F66] pb-5">
      <div className={`${iconBox} ${colors[color]}`}>
        <Icon size={19} />
      </div>

      <div className="min-w-0">
        <h3 className={sectionTitle}>{title}</h3>
        {description && (
          <p className={`${mutedText} mt-1`}>{description}</p>
        )}
      </div>
    </div>
  );
};

const FieldLabel = ({ children, trailing }) => (
  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
    <label className="text-xs font-semibold text-slate-300">
      {children}
    </label>
    {trailing}
  </div>
);

export const Settings = () => {
  const navigate = useNavigate();

  const { user, updateProfile, deleteAccount } = useAuth();

  const {
    datasets,
    models,
    predictions,
    resetToSampleData,
    clearAllCloudData,
    addToast,
  } = useDataset();

  const { theme, setTheme } = useTheme();

  const backendUrl =
    import.meta.env.VITE_API_BASE_URL ||
    'https://neuroml-studio-backend.onrender.com';

  const [name, setName] = useState(user?.name || user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [role, setRole] = useState(user?.role || 'ML Engineer');
  const [avatar, setAvatar] = useState(user?.avatar || '');

  const [copiedUrl, setCopiedUrl] = useState(false);
  const [apiStatus, setApiStatus] = useState({ state: 'checking', latencyMs: null });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState('');
  const [isClearingData, setIsClearingData] = useState(false);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || user.username || '');
      setEmail(user.email || '');

      if (user.role) setRole(user.role);

      if (user.avatar !== undefined) {
        setAvatar(user.avatar || '');
      }
    }
  }, [user]);

  const runHealthProbe = async () => {
    setApiStatus((prev) => ({ ...prev, state: 'checking' }));
    const t0 = performance.now();
    const res = await checkBackendHealth(12000);
    const ms = Math.round(performance.now() - t0);
    setApiStatus({ state: res.online ? 'online' : 'offline', latencyMs: ms });
  };

  useEffect(() => {
    runHealthProbe();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      const syncedRemote = await updateProfile({ name, email, role, avatar });
      addToast({
        type: 'success',
        title: 'Profile Updated',
        message: syncedRemote
          ? 'Your profile preferences have been saved to Neon PostgreSQL.'
          : 'Your display preferences were saved locally in browser cache.',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(backendUrl);

    setCopiedUrl(true);

    setTimeout(() => setCopiedUrl(false), 1800);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 pb-8 lg:px-6">

      {/* PAGE HEADER */}
      <div className="neu-card relative overflow-hidden rounded-3xl border border-[#2E3F66] bg-gradient-to-br from-[#131B2E] via-[#151E32] to-[#0D1323] p-6 sm:p-8 shadow-sm">

        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-purple-600/10 blur-3xl" />

        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">

          <div>
            <div className="mb-3 flex items-center gap-2">
              <div className="rounded-lg border border-purple-500/25 bg-purple-500/10 p-2 text-purple-300">
                <Sparkles size={17} />
              </div>

              <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-purple-300">
                Workspace Configuration
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Settings
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
              Manage your profile, customize your workspace, and control your
              NeuroML Studio environment.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-[#334670] bg-[#0D1323]/80 p-3 backdrop-blur-md">

            <UserAvatar
              user={{ name, username: user?.username, email, avatar }}
              size="lg"
            />

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="max-w-[180px] truncate text-sm font-bold text-white">
                  {name || user?.username || 'Account Settings'}
                </h2>

                <span className="flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[9px] font-bold text-emerald-400">
                  <ShieldCheck size={11} />
                  Verified
                </span>
              </div>

              <p className="mt-1 max-w-[220px] truncate text-xs text-slate-400">
                {email || 'Authenticated Workspace'}
              </p>

              <p className="mt-1 text-[10px] font-medium text-purple-300">
                {role}
              </p>
            </div>
          </div>
        </div>

        {/* USAGE STATS */}
        <div className="relative z-10 mt-7 grid grid-cols-3 gap-3 border-t border-[#2E3F66] pt-5">

          {[
            {
              label: 'Datasets',
              value: datasets.length,
              icon: Database,
              color: 'text-blue-400',
            },
            {
              label: 'Saved Models',
              value: models.length,
              icon: Activity,
              color: 'text-purple-400',
            },
            {
              label: 'Predictions',
              value: predictions.length,
              icon: Activity,
              color: 'text-cyan-400',
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-[#2E3F66] bg-[#0D1323]/60 p-3 sm:p-4"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-medium text-slate-400 sm:text-xs">
                  {item.label}
                </span>

                <item.icon size={15} className={item.color} />
              </div>

              <div className="text-xl font-bold tabular-nums text-white sm:text-2xl">
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">

        {/* LEFT COLUMN */}
        <div className="flex flex-col gap-6 xl:col-span-7">

          {/* PROFILE PREFERENCES */}
          <section className={`${cardStyle} p-5 sm:p-6`}>

            <SectionHeader
              icon={User}
              title="Profile Preferences"
              description="Customize your personal workspace identity."
            />

            <form onSubmit={handleSaveProfile} className="mt-6 space-y-5">

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                <div>
                  <FieldLabel
                    trailing={
                      <span className="text-[10px] text-slate-500">
                        Editable
                      </span>
                    }
                  >
                    Display Name
                  </FieldLabel>

                  <div className="relative">
                    <User
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                    />

                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={`${fieldStyle} pl-10`}
                      placeholder="Your display name"
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel
                    trailing={
                      <span className="text-[10px] text-slate-500">
                        Editable
                      </span>
                    }
                  >
                    Role / Title
                  </FieldLabel>

                  <div className="relative">
                    <Briefcase
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                    />

                    <input
                      type="text"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className={`${fieldStyle} pl-10`}
                      placeholder="ML Engineer"
                    />
                  </div>
                </div>
              </div>

              {/* ROLE PRESETS */}
              <div>
                <p className="mb-2.5 text-xs font-semibold text-slate-400">
                  Quick role selection
                </p>

                <div className="flex flex-wrap gap-2">
                  {[
                    'ML Engineer',
                    'Data Scientist',
                    'AI Researcher',
                    'Student',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRole(preset)}
                      className={`rounded-lg border px-3 py-2 text-[11px] font-semibold transition-all duration-200 ${
                        role === preset
                          ? 'border-purple-500/55 bg-purple-500/15 text-purple-300 shadow-sm'
                          : 'border-[#334670] bg-[#0D1323] text-slate-400 hover:border-purple-500/45 hover:text-white'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* EMAIL */}
              <div>
                <FieldLabel
                  trailing={
                    <span className="flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-1 text-[9px] font-bold text-emerald-400">
                      <Lock size={10} />
                      Verified Account
                    </span>
                  }
                >
                  Email Address
                </FieldLabel>

                <div className="relative">
                  <Mail
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                  />

                  <input
                    type="email"
                    readOnly
                    value={email}
                    className={`${fieldStyle} pl-10 cursor-not-allowed opacity-60`}
                  />
                </div>

                <p className="mt-2 text-[10px] text-slate-500">
                  Your registered email address cannot be changed here.
                </p>
              </div>

              {/* AVATAR */}
              <div>
                <FieldLabel
                  trailing={
                    avatar && (
                      <button
                        type="button"
                        onClick={() => setAvatar('')}
                        className="flex items-center gap-1 text-[10px] font-medium text-slate-400 transition hover:text-rose-400"
                      >
                        <X size={12} />
                        Reset to initials
                      </button>
                    )
                  }
                >
                  Avatar Image URL
                </FieldLabel>

                <div className="flex items-center gap-3">
                  <UserAvatar
                    user={{ name, username: user?.username, email, avatar }}
                    size="md"
                  />

                  <div className="relative min-w-0 flex-1">
                    <Link2
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                    />

                    <input
                      type="text"
                      value={avatar}
                      onChange={(e) => setAvatar(e.target.value)}
                      className={`${fieldStyle} pl-10`}
                      placeholder="https://example.com/avatar.png"
                    />
                  </div>
                </div>

                <p className="mt-2 text-[10px] text-slate-500">
                  Add an image URL or leave it empty to use your initials.
                </p>
              </div>

              <div className="flex justify-end border-t border-[#2E3F66] pt-5">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSavingProfile}
                  leftIcon={Save}
                >
                  Save Profile Changes
                </Button>
              </div>
            </form>
          </section>

          {/* DANGER ZONE */}
          <section className="overflow-hidden rounded-2xl border border-rose-500/35 bg-[#131B2E] shadow-sm">

            <div className="border-b border-rose-500/30 bg-rose-500/10 p-5 sm:p-6">
              <SectionHeader
                icon={AlertTriangle}
                title="Danger Zone"
                description="Permanent actions affecting your workspace and account."
                color="rose"
              />
            </div>

            <div className="space-y-3 p-5 sm:p-6">

              {/* CLEAR DATA */}
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 sm:p-5">

                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                  <div className="min-w-0">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <h4 className="text-xs font-bold text-white">
                        Clear All Saved Models &amp; Datasets
                      </h4>

                      <span className="rounded-full border border-amber-500/25 bg-amber-500/15 px-2 py-1 text-[9px] font-semibold text-amber-400">
                        {datasets.length} datasets · {models.length} models
                      </span>
                    </div>

                    <p className={mutedText}>
                      Deletes uploaded CSVs, trained .joblib bundles, training
                      runs, and predictions while keeping your user account active.
                    </p>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={Trash2}
                    onClick={() => {
                      setClearConfirmText('');
                      setIsClearModalOpen(true);
                    }}
                    className="shrink-0 border-amber-500/40 text-amber-400 hover:bg-amber-500/10"
                  >
                    Clear All Data
                  </Button>
                </div>
              </div>

              {/* DELETE ACCOUNT */}
              <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-4 sm:p-5">

                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                  <div className="min-w-0">
                    <h4 className="mb-2 text-xs font-bold text-white">
                      Delete User Account Permanently
                    </h4>

                    <p className={mutedText}>
                      Permanently erases your login credentials, datasets,
                      trained models, and associated database records.
                    </p>
                  </div>

                  <Button
                    variant="danger"
                    size="sm"
                    leftIcon={Trash2}
                    onClick={() => {
                      setDeleteConfirmText('');
                      setIsDeleteModalOpen(true);
                    }}
                    className="shrink-0"
                  >
                    Delete Account
                  </Button>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex flex-col gap-6 xl:col-span-5">

          {/* APPEARANCE */}
          <section className={`${cardStyle} p-5 sm:p-6`}>

            <SectionHeader
              icon={Palette}
              title="Appearance & Theme"
              description="Choose your preferred workspace appearance."
            />

            <div className="mt-5 grid grid-cols-2 gap-3">

              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`group rounded-xl border p-4 text-left transition-all duration-200 ${
                  theme === 'dark'
                    ? 'border-purple-500/55 bg-purple-500/10 ring-1 ring-purple-500/25'
                    : 'border-[#334670] bg-[#0D1323] hover:border-purple-500/50'
                }`}
              >
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-500/25 bg-purple-500/10 text-purple-300">
                    <Moon size={19} />
                  </div>

                  {theme === 'dark' && (
                    <Check size={17} className="text-purple-400" />
                  )}
                </div>

                <h4 className="text-xs font-bold text-white">
                  Dark Studio
                </h4>

                <p className="mt-1 text-[10px] text-slate-500">
                  Deep cosmic navy
                </p>
              </button>

              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`group rounded-xl border p-4 text-left transition-all duration-200 ${
                  theme === 'light'
                    ? 'border-purple-500/55 bg-purple-500/10 ring-1 ring-purple-500/25'
                    : 'border-[#334670] bg-[#0D1323] hover:border-purple-500/50'
                }`}
              >
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10 text-amber-400">
                    <Sun size={19} />
                  </div>

                  {theme === 'light' && (
                    <Check size={17} className="text-purple-400" />
                  )}
                </div>

                <h4 className="text-xs font-bold text-white">
                  White Theme
                </h4>

                <p className="mt-1 text-[10px] text-slate-500">
                  Crisp daylight canvas
                </p>
              </button>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#2E3F66] bg-[#0D1323] px-3 py-2.5">
              <div className="h-2 w-2 rounded-full bg-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.7)]" />

              <span className="text-[10px] text-slate-400">
                Active appearance:
              </span>

              <span className="text-[10px] font-bold text-purple-300">
                {theme === 'light' ? 'White Theme' : 'Dark Studio'}
              </span>
            </div>
          </section>

          {/* CLOUD ARCHITECTURE */}
          <section className={`${cardStyle} p-5 sm:p-6`}>

            <SectionHeader
              icon={Server}
              title="Cloud Architecture"
              description="Your platform's connected infrastructure."
              color="blue"
            />

            <div className="mt-5 space-y-4">

              <div
                className={`flex items-center justify-between rounded-lg border px-3 py-2.5 ${
                  apiStatus.state === 'online'
                    ? 'border-emerald-500/25 bg-emerald-500/10'
                    : apiStatus.state === 'checking'
                      ? 'border-amber-500/25 bg-amber-500/10'
                      : 'border-rose-500/25 bg-rose-500/10'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    {apiStatus.state !== 'offline' && (
                      <span
                        className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-50 ${
                          apiStatus.state === 'online' ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                      />
                    )}
                    <span
                      className={`relative inline-flex h-2 w-2 rounded-full ${
                        apiStatus.state === 'online'
                          ? 'bg-emerald-400'
                          : apiStatus.state === 'checking'
                            ? 'bg-amber-400'
                            : 'bg-rose-400'
                      }`}
                    />
                  </span>

                  <span className="text-xs font-semibold text-slate-300">
                    Backend API
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-bold ${
                      apiStatus.state === 'online'
                        ? 'text-emerald-400'
                        : apiStatus.state === 'checking'
                          ? 'text-amber-400'
                          : 'text-rose-400'
                    }`}
                  >
                    {apiStatus.state === 'online'
                      ? `Online (${apiStatus.latencyMs}ms)`
                      : apiStatus.state === 'checking'
                        ? 'Checking...'
                        : 'Sleeping / Unreachable'}
                  </span>
                  <button
                    type="button"
                    onClick={runHealthProbe}
                    className="rounded-md border border-[#334670] bg-[#0D1323] px-1.5 py-0.5 text-[10px] font-semibold text-slate-300 hover:border-purple-500/50 transition-colors"
                    title="Re-check backend health"
                  >
                    Ping
                  </button>
                </div>
              </div>

              {/* API URL */}
              <div>
                <FieldLabel>FastAPI Training &amp; Inference API</FieldLabel>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={backendUrl}
                    className={`${fieldStyle} min-w-0 font-mono text-[10px]`}
                  />

                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#374B75] bg-[#0D1323] text-slate-300 transition hover:border-purple-500/50 hover:text-purple-300"
                    title="Copy API URL"
                  >
                    {copiedUrl ? (
                      <Check size={17} className="text-emerald-400" />
                    ) : (
                      <Copy size={17} />
                    )}
                  </button>
                </div>

                {copiedUrl && (
                  <p className="mt-2 text-[10px] font-medium text-emerald-400">
                    API URL copied successfully.
                  </p>
                )}
              </div>

              {/* INFRASTRUCTURE STACK */}
              <div className="space-y-3">

                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                  Infrastructure Stack
                </p>

                <div className="group flex items-center gap-3 rounded-xl border border-[#2E3F66] bg-[#0D1323] p-3.5 transition hover:border-purple-500/45">

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple-500/35 bg-purple-500/10 text-purple-400">
                    <Database size={19} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-bold text-white">
                      Neon PostgreSQL
                    </h4>

                    <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                      Users, dataset metadata, training metrics and prediction history.
                    </p>
                  </div>

                  <ArrowUpRight
                    size={15}
                    className="text-slate-500 transition group-hover:text-purple-400"
                  />
                </div>

                <div className="group flex items-center gap-3 rounded-xl border border-[#2E3F66] bg-[#0D1323] p-3.5 transition hover:border-emerald-500/45">

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/35 bg-emerald-500/10 text-emerald-400">
                    <HardDrive size={19} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-bold text-white">
                      Supabase Private Storage
                    </h4>

                    <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                      Per-user isolated CSV datasets and .joblib ML pipelines.
                    </p>
                  </div>

                  <ArrowUpRight
                    size={15}
                    className="text-slate-500 transition group-hover:text-emerald-400"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* BROWSER CACHE */}
          <section className={`${cardStyle} p-5 sm:p-6`}>

            <SectionHeader
              icon={Cloud}
              title="Browser Workspace Cache"
              description="Manage temporary local workspace data."
              color="cyan"
            />

            <div className="mt-5">

              <div className="mb-4 rounded-xl border border-cyan-500/25 bg-cyan-500/10 p-4">

                <div className="mb-2 flex items-center gap-2 text-cyan-400">
                  <Cloud size={16} />
                  <span className="text-xs font-bold">Local Cache</span>
                </div>

                <p className={mutedText}>
                  NeuroML Studio caches synced lists locally for faster page
                  loads. Clearing browser cache resets temporary local state
                  without touching Neon PostgreSQL or Supabase Storage.
                </p>
              </div>

              <Button
                variant="secondary"
                size="sm"
                onClick={resetToSampleData}
                leftIcon={RotateCcw}
                className="w-full justify-center"
              >
                Clear Browser Cache
              </Button>
            </div>
          </section>
        </div>
      </div>

      {/* CLEAR ALL DATA MODAL */}
      <Modal
        isOpen={isClearModalOpen}
        onClose={() =>
          !isClearingData && setIsClearModalOpen(false)
        }
        title="Clear All Datasets & Models?"
        subtitle="Your user account remains active, but all cloud workspace files and metrics will be removed."
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              disabled={isClearingData}
              onClick={() => setIsClearModalOpen(false)}
            >
              Cancel
            </Button>

            <Button
              variant="danger"
              size="sm"
              leftIcon={Trash2}
              isLoading={isClearingData}
              disabled={
                clearConfirmText.trim().toUpperCase() !== 'CLEAR' ||
                isClearingData
              }
              onClick={async () => {
                setIsClearingData(true);

                try {
                  const res = await clearAllCloudData();

                  addToast({
                    type: 'success',
                    title: 'Workspace Cleared',
                    message: `Removed ${res?.deleted_datasets ?? 0} datasets and ${res?.deleted_models ?? 0} saved models from Neon & Supabase.`,
                  });

                  setIsClearModalOpen(false);
                } catch (err) {
                  addToast({
                    type: 'error',
                    title: 'Clear Failed',
                    message:
                      err.message ||
                      'Could not clear datasets and models.',
                  });
                } finally {
                  setIsClearingData(false);
                }
              }}
            >
              {isClearingData ? 'Clearing...' : 'Clear All Data'}
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">

          <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 leading-relaxed text-amber-200">

            <div className="mb-2 flex items-center gap-2 font-bold text-amber-400">
              <AlertTriangle size={15} />
              Permanent workspace deletion
            </div>

            This permanently deletes all{' '}
            <strong>{datasets.length} datasets</strong>,{' '}
            <strong>{models.length} saved models</strong>, training runs, and
            predictions from Supabase Storage and Neon PostgreSQL. Your login
            account stays intact.
          </div>

          <div className="flex flex-col gap-2">
            <label className="font-semibold text-slate-300">
              Type <span className="font-mono text-amber-400">CLEAR</span> to confirm
            </label>

            <input
              type="text"
              value={clearConfirmText}
              onChange={(e) => setClearConfirmText(e.target.value)}
              placeholder="CLEAR"
              disabled={isClearingData}
              className={`${fieldStyle} font-mono uppercase tracking-wider`}
            />
          </div>
        </div>
      </Modal>

      {/* DELETE ACCOUNT MODAL */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() =>
          !isDeletingAccount && setIsDeleteModalOpen(false)
        }
        title="Delete Your Account?"
        subtitle="This permanently wipes your profile and all cloud data."
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              disabled={isDeletingAccount}
              onClick={() => setIsDeleteModalOpen(false)}
            >
              Cancel
            </Button>

            <Button
              variant="danger"
              size="sm"
              leftIcon={Trash2}
              isLoading={isDeletingAccount}
              disabled={
                deleteConfirmText.trim().toUpperCase() !== 'DELETE' ||
                isDeletingAccount
              }
              onClick={async () => {
                setIsDeletingAccount(true);

                try {
                  await deleteAccount();

                  resetToSampleData();

                  addToast({
                    type: 'info',
                    title: 'Account Deleted',
                    message:
                      'Your account and all cloud datasets & models have been permanently removed.',
                  });

                  setIsDeleteModalOpen(false);

                  navigate('/login', { replace: true });
                } catch (err) {
                  addToast({
                    type: 'error',
                    title: 'Deletion Failed',
                    message:
                      err.message ||
                      'Could not delete your account. Please try again.',
                  });
                } finally {
                  setIsDeletingAccount(false);
                }
              }}
            >
              {isDeletingAccount ? 'Deleting...' : 'Permanently Delete'}
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">

          <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-4 leading-relaxed text-rose-200">

            <div className="mb-2 flex items-center gap-2 font-bold text-rose-400">
              <AlertTriangle size={15} />
              This action cannot be undone
            </div>

            All CSV files, trained models in Supabase Storage, and PostgreSQL
            records associated with{' '}
            <strong className="text-white">
              {user?.email || user?.username}
            </strong>{' '}
            will be erased immediately.
          </div>

          <div className="flex flex-col gap-2">
            <label className="font-semibold text-slate-300">
              Type <span className="font-mono text-rose-400">DELETE</span> to confirm
            </label>

            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE"
              disabled={isDeletingAccount}
              className={`${fieldStyle} font-mono uppercase tracking-wider`}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Settings;

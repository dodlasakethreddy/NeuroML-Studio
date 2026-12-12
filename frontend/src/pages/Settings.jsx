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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDataset } from '../context/DatasetContext';
import { useTheme } from '../context/ThemeContext';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import UserAvatar from '../components/common/UserAvatar';

export const Settings = () => {
  const navigate = useNavigate();
  const { user, updateProfile, deleteAccount } = useAuth();
  const { theme, setTheme } = useTheme();
  const {
    datasets,
    models,
    predictions,
    resetToSampleData,
    clearAllCloudData,
    addToast,
  } = useDataset();

  const backendUrl =
    import.meta.env.VITE_API_BASE_URL || 'https://neuroml-studio-backend.onrender.com';

  const [name, setName] = useState(user?.name || user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [role, setRole] = useState(user?.role || 'ML Engineer');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [copiedUrl, setCopiedUrl] = useState(false);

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
      if (user.avatar !== undefined) setAvatar(user.avatar || '');
    }
  }, [user]);

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateProfile({ name, email, role, avatar });
    addToast({
      type: 'success',
      title: 'Profile Updated',
      message: 'Your local display preferences have been saved.',
    });
  };

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(backendUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1800);
  };

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto">
      {/* Top Profile & Account Hero Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-[#1F2A44] bg-gradient-to-br from-[#131B2E] via-[#10172A] to-[#0D1323] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center gap-4">
          <UserAvatar user={{ name, username: user?.username, email, avatar }} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight truncate">
                {name || user?.username || 'Account Settings'}
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px] font-semibold">
                <ShieldCheck className="w-3 h-3" />
                Verified JWT
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 truncate">
              {email || 'Authenticated Workspace'} • <span className="text-purple-300">{role}</span>
            </p>
          </div>
        </div>

        {/* Account Usage Summary Pills */}
        <div className="relative z-10 grid grid-cols-3 gap-2.5 shrink-0">
          <div className="px-3.5 py-2.5 rounded-xl bg-[#0D1323]/90 border border-[#1F2A44] text-center">
            <div className="text-base font-extrabold text-white font-mono">{datasets.length}</div>
            <div className="text-[10px] text-slate-400">Datasets</div>
          </div>
          <div className="px-3.5 py-2.5 rounded-xl bg-[#0D1323]/90 border border-[#1F2A44] text-center">
            <div className="text-base font-extrabold text-purple-300 font-mono">{models.length}</div>
            <div className="text-[10px] text-slate-400">Models</div>
          </div>
          <div className="px-3.5 py-2.5 rounded-xl bg-[#0D1323]/90 border border-[#1F2A44] text-center">
            <div className="text-base font-extrabold text-emerald-300 font-mono">{predictions.length}</div>
            <div className="text-[10px] text-slate-400">Predictions</div>
          </div>
        </div>
      </div>

      {/* Main Two-Column Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Profile + Danger Zone */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* 1. User Profile Card */}
          <div className="rounded-2xl border border-[#1F2A44] bg-[#131B2E]/90 p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#1F2A44] mb-5">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-purple-400" />
                <h3 className="font-bold text-white text-sm">Profile Preferences</h3>
              </div>
              <span className="text-[10px] text-slate-400">Display settings</span>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-slate-300">Username / Display Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="neu-input py-2 text-xs"
                    placeholder="Your display name"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-slate-300">Role / Title</label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="neu-input py-2 text-xs"
                    placeholder="ML Engineer"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-semibold text-slate-300">Email Address</label>
                <input
                  type="email"
                  readOnly
                  value={email}
                  className="neu-input py-2 text-xs text-slate-400 cursor-not-allowed"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-semibold text-slate-300">Avatar Image URL (Optional)</label>
                <input
                  type="text"
                  value={avatar}
                  onChange={(e) => setAvatar(e.target.value)}
                  className="neu-input w-full text-xs"
                  placeholder="https://... (leave empty for initials avatar)"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <Button type="submit" variant="primary" size="sm" leftIcon={Save}>
                  Save Profile Changes
                </Button>
              </div>
            </form>
          </div>

          {/* 2. Danger Zone */}
          <div className="rounded-2xl border border-rose-500/30 bg-rose-950/10 p-6">
            <div className="flex items-center gap-2 pb-4 border-b border-rose-500/20 mb-5">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              <h3 className="font-bold text-rose-300 text-sm">Danger Zone</h3>
            </div>

            <div className="space-y-3">
              {/* Clear All Saved Models & Datasets */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#0D1323] border border-amber-500/25">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-white text-xs">
                      Clear All Saved Models &amp; Datasets
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] font-mono">
                      {datasets.length} datasets • {models.length} models
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                    Deletes all uploaded CSVs, trained <code className="text-slate-300">.joblib</code> bundles in Supabase Storage, training runs, and predictions while keeping your user account active.
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={Trash2}
                  onClick={() => {
                    setClearConfirmText('');
                    setIsClearModalOpen(true);
                  }}
                  className="shrink-0 border-amber-500/40 text-amber-300 hover:bg-amber-500/10"
                >
                  Clear All Data
                </Button>
              </div>

              {/* Delete User Account */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#0D1323] border border-rose-500/25">
                <div>
                  <div className="font-semibold text-white text-xs">Delete User Account Permanently</div>
                  <div className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                    Permanently erases your login credentials, datasets, trained models in Supabase Storage, and Neon PostgreSQL records.
                  </div>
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
        </div>

        {/* Right Column: Appearance, Cloud Infrastructure & Cache */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Appearance / Theme Card */}
          <div className="rounded-2xl border border-[#1F2A44] bg-[#131B2E]/90 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#1F2A44]">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-purple-400" />
                <h3 className="font-bold text-white text-sm">Appearance &amp; Theme</h3>
              </div>
              <span className="text-[10px] font-semibold uppercase text-purple-400">
                {theme === 'light' ? 'White Theme' : 'Dark Studio'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  theme === 'dark'
                    ? 'border-purple-500 bg-purple-500/10 ring-1 ring-purple-500/40'
                    : 'border-[#1F2A44] bg-[#0D1323] hover:border-purple-500/40'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-7 h-7 rounded-lg bg-[#090E1A] border border-[#27334A] flex items-center justify-center">
                    <Moon className="w-3.5 h-3.5 text-purple-400" />
                  </div>
                  {theme === 'dark' && <Check className="w-3.5 h-3.5 text-purple-400" />}
                </div>
                <div className="font-bold text-white">Dark Studio</div>
                <div className="text-[10px] text-slate-400 mt-0.5">Deep cosmic navy</div>
              </button>

              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  theme === 'light'
                    ? 'border-purple-500 bg-purple-500/10 ring-1 ring-purple-500/40'
                    : 'border-[#1F2A44] bg-[#0D1323] hover:border-purple-500/40'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center">
                    <Sun className="w-3.5 h-3.5 text-amber-500" />
                  </div>
                  {theme === 'light' && <Check className="w-3.5 h-3.5 text-purple-400" />}
                </div>
                <div className="font-bold text-white">White Theme</div>
                <div className="text-[10px] text-slate-400 mt-0.5">Crisp daylight canvas</div>
              </button>
            </div>
          </div>

          {/* Cloud Stack Card */}
          <div className="rounded-2xl border border-[#1F2A44] bg-[#131B2E]/90 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#1F2A44]">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-purple-400" />
                <h3 className="font-bold text-white text-sm">Cloud Architecture</h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px] font-semibold">
                Online
              </span>
            </div>

            {/* FastAPI Endpoint with Copy */}
            <div className="space-y-1.5 text-xs">
              <label className="font-semibold text-slate-300">FastAPI Inference &amp; Training API</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={backendUrl}
                  className="neu-input flex-1 py-2 text-[11px] font-mono text-slate-300"
                />
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="p-2 rounded-xl bg-[#0D1323] border border-[#1F2A44] hover:border-purple-500/40 text-slate-300 hover:text-white transition-colors"
                  title="Copy API URL"
                >
                  {copiedUrl ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Stack Layer Tiles */}
            <div className="space-y-2.5 text-xs pt-1">
              <div className="p-3 rounded-xl bg-[#0D1323] border border-[#1F2A44] flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
                  <Database className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-white">Neon PostgreSQL</div>
                  <div className="text-[11px] text-slate-400 truncate">
                    Users, datasets metadata, metrics &amp; prediction history
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#0D1323] border border-[#1F2A44] flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <HardDrive className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-white">Supabase Private Storage</div>
                  <div className="text-[11px] text-slate-400 truncate">
                    Per-user isolated CSV datasets &amp; .joblib ML pipelines
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Browser Cache Card */}
          <div className="rounded-2xl border border-[#1F2A44] bg-[#131B2E]/90 p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-[#1F2A44]">
              <Cloud className="w-4 h-4 text-blue-400" />
              <h3 className="font-bold text-white text-sm">Browser Workspace Cache</h3>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              NeuroML Studio caches your synced lists locally for instant page loads. Clearing browser cache resets only temporary local state without touching Neon or Supabase.
            </p>

            <Button
              variant="secondary"
              size="sm"
              onClick={resetToSampleData}
              leftIcon={RotateCcw}
              className="w-full"
            >
              Clear Browser Cache
            </Button>
          </div>
        </div>
      </div>

      {/* Clear All Models & Datasets Modal */}
      <Modal
        isOpen={isClearModalOpen}
        onClose={() => !isClearingData && setIsClearModalOpen(false)}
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
              disabled={clearConfirmText.trim().toUpperCase() !== 'CLEAR' || isClearingData}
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
                    message: err.message || 'Could not clear datasets and models.',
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
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 leading-relaxed">
            This permanently deletes all <strong>{datasets.length} datasets</strong>,{' '}
            <strong>{models.length} saved models</strong>, training runs, and predictions from Supabase Storage and Neon PostgreSQL. Your login account stays intact.
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-slate-300">
              Type <span className="font-mono text-amber-400">CLEAR</span> to confirm
            </label>
            <input
              type="text"
              value={clearConfirmText}
              onChange={(e) => setClearConfirmText(e.target.value)}
              placeholder="CLEAR"
              disabled={isClearingData}
              className="neu-input py-2 text-xs font-mono uppercase tracking-wider"
            />
          </div>
        </div>
      </Modal>

      {/* Delete Account Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => !isDeletingAccount && setIsDeleteModalOpen(false)}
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
              disabled={deleteConfirmText.trim().toUpperCase() !== 'DELETE' || isDeletingAccount}
              onClick={async () => {
                setIsDeletingAccount(true);
                try {
                  await deleteAccount();
                  resetToSampleData();
                  addToast({
                    type: 'info',
                    title: 'Account Deleted',
                    message: 'Your account and all cloud datasets & models have been permanently removed.',
                  });
                  setIsDeleteModalOpen(false);
                  navigate('/login', { replace: true });
                } catch (err) {
                  addToast({
                    type: 'error',
                    title: 'Deletion Failed',
                    message: err.message || 'Could not delete your account. Please try again.',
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
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 leading-relaxed">
            This action cannot be undone. All CSV files, trained models in Supabase Storage, and PostgreSQL records associated with{' '}
            <strong className="text-white">{user?.email || user?.username}</strong> will be erased immediately.
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-slate-300">
              Type <span className="font-mono text-rose-400">DELETE</span> to confirm
            </label>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE"
              disabled={isDeletingAccount}
              className="neu-input py-2 text-xs font-mono uppercase tracking-wider"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Settings;

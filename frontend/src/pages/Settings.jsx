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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDataset } from '../context/DatasetContext';
import PageHeader from '../components/layout/PageHeader';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import UserAvatar from '../components/common/UserAvatar';

export const Settings = () => {
  const navigate = useNavigate();
  const { user, updateProfile, deleteAccount } = useAuth();
  const { resetToSampleData, addToast } = useDataset();

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  const backendUrl =
    import.meta.env.VITE_API_BASE_URL || 'https://neuroml-studio-backend.onrender.com';

  // Profile form state
  const [name, setName] = useState(user?.name || user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [role, setRole] = useState(user?.role || 'ML Engineer');
  const [avatar, setAvatar] = useState(user?.avatar || '');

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

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto">
      <PageHeader
        title="Settings & Preferences"
        subtitle="Manage your profile display preferences and inspect cloud backend connectivity."
      />

      {/* 1. User Profile */}
      <div className="neu-card p-6">
        <div className="flex items-center gap-2 pb-4 border-b border-[#1F2A44] mb-5">
          <User className="w-4 h-4 text-purple-400" />
          <h3 className="font-semibold text-white text-sm">User Profile</h3>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
          <div className="flex items-center gap-4 mb-4">
            <UserAvatar user={{ name, username: user?.username, email, avatar }} size="lg" />
            <div className="flex-1">
              <label className="font-semibold text-slate-300 block mb-1.5">Avatar Image URL (Optional)</label>
              <input
                type="text"
                value={avatar}
                onChange={(e) => setAvatar(e.target.value)}
                className="neu-input w-full text-xs"
                placeholder="https://... (leave empty for initials avatar)"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-slate-300">Username / Display Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="neu-input py-2 text-xs"
                placeholder="Your name"
              />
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

          <div className="pt-2 flex justify-end">
            <Button type="submit" variant="primary" size="sm" leftIcon={Save}>
              Save Profile Changes
            </Button>
          </div>
        </form>
      </div>

      {/* 2. Backend Connection & Cloud Storage */}
      <div className="neu-card p-6">
        <div className="flex items-center gap-2 pb-4 border-b border-[#1F2A44] mb-5">
          <Server className="w-4 h-4 text-purple-400" />
          <h3 className="font-semibold text-white text-sm">Cloud Backend &amp; Storage</h3>
        </div>

        <div className="space-y-4 text-xs">
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-slate-300">FastAPI Backend Endpoint</label>
            <input
              type="text"
              readOnly
              value={backendUrl}
              className="neu-input py-2 text-xs font-mono text-slate-300"
            />
            <span className="text-[11px] text-slate-500">
              Configured via <code className="text-slate-400">VITE_API_BASE_URL</code> (defaults to Render production API).
            </span>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#0D1323] border border-[#1F2A44]">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <Cloud className="w-4 h-4" />
              </div>
              <div>
                <div className="font-semibold text-white text-xs">Persistent Cloud Storage Active</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Metadata &amp; history are stored in Neon PostgreSQL; CSV datasets &amp; .joblib pipelines are stored in Supabase Storage.
                </div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold shrink-0">
              Connected
            </span>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#0D1323] border border-[#1F2A44]">
            <div>
              <div className="font-semibold text-white text-xs">Clear Browser Workspace Cache</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Resets temporary in-browser state without deleting any data from Neon or Supabase.
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={resetToSampleData}
              leftIcon={RotateCcw}
            >
              Clear Cache
            </Button>
          </div>
        </div>
      </div>

      {/* 3. Danger Zone: Delete Account */}
      <div className="rounded-2xl border border-rose-500/30 bg-rose-950/10 p-6">
        <div className="flex items-center gap-2 pb-4 border-b border-rose-500/20 mb-5">
          <AlertTriangle className="w-4 h-4 text-rose-400" />
          <h3 className="font-semibold text-rose-300 text-sm">Danger Zone</h3>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#0D1323] border border-rose-500/25">
          <div>
            <div className="font-semibold text-white text-xs">Delete User Account Permanently</div>
            <div className="text-[11px] text-slate-400 mt-1 max-w-xl leading-relaxed">
              Permanently remove your account, login credentials, uploaded CSV datasets, trained{' '}
              <code className="text-slate-300">.joblib</code> models in Supabase Storage, training jobs, and prediction history from Neon PostgreSQL.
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

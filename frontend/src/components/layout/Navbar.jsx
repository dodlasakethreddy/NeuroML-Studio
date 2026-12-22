import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  Bell,
  Menu,
  Upload,
  Cpu,
  RefreshCw,
  ChevronDown,
  Settings,
  LogOut,
  Database,
  AlertCircle,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDataset } from '../../context/DatasetContext';
import { useTheme } from '../../context/ThemeContext';
import { formatDate } from '../../utils/formatters';
import UserAvatar from '../common/UserAvatar';

export const Navbar = ({ onOpenSearch, onToggleMobileSidebar }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { datasets, models, selectedDataset, selectedModel, isSyncing, fetchError, refreshData } = useDataset();
  const { isDark, toggleTheme } = useTheme();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setShowNotifications(false);
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const getPageMeta = () => {
    switch (location.pathname) {
      case '/':
        return { title: 'Overview', breadcrumb: 'Workspace' };
      case '/datasets':
        return { title: 'Datasets', breadcrumb: 'Data' };
      case '/upload-dataset':
        return { title: 'Upload Dataset', breadcrumb: 'Data' };
      case '/data-explorer':
        return { title: 'Data Explorer', breadcrumb: 'Analytics' };
      case '/preprocessing':
        return { title: 'Data Preprocessing', breadcrumb: 'Pipeline' };
      case '/model-training':
        return { title: 'Model Training', breadcrumb: 'AutoML' };
      case '/model-comparison':
        return { title: 'Model Comparison', breadcrumb: 'Evaluation' };
      case '/predictions':
        return { title: 'Predictions', breadcrumb: 'Inference' };
      case '/saved-models':
        return { title: 'Saved Models', breadcrumb: 'Registry' };
      case '/training-history':
        return { title: 'Training History', breadcrumb: 'Experiments' };
      case '/settings':
        return { title: 'Settings', breadcrumb: 'Preferences' };
      default:
        return { title: 'NeuroML Studio', breadcrumb: 'Workspace' };
    }
  };

  const { title, breadcrumb } = getPageMeta();
  const displayName = user?.name || user?.username || 'User';

  const notifications = [
    ...models.slice(0, 2).map((m) => ({
      id: `mod-${m.id}`,
      title: `${m.algorithm || m.name} trained`,
      desc: `${m.datasetName || 'Dataset'} (${m.problemType || 'ML'})`,
      time: formatDate(m.createdDate || m.trainingDate),
      icon: Cpu,
      color: 'text-purple-400',
    })),
    ...datasets.slice(0, 2).map((ds) => ({
      id: `ds-${ds.id}`,
      title: 'Dataset synced',
      desc: `${ds.name} (${ds.rows || 0} rows, ${ds.columns || 0} cols)`,
      time: formatDate(ds.uploadDate),
      icon: Upload,
      color: 'text-blue-400',
    })),
  ];

  const handleLogout = async () => {
    setShowUserMenu(false);
    await logout();
    navigate('/login');
  };

  return (
    <header className="app-navbar sticky top-0 z-30 h-16 bg-[#090E1A]/85 backdrop-blur-xl border-b border-[#2E3F66] px-3 sm:px-4 lg:px-8 flex items-center justify-between gap-2 sm:gap-3">
      {/* Left: Mobile Menu & Breadcrumb Title */}
      <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1 sm:flex-initial">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          className="p-2 rounded-xl bg-[#131B2E] border border-[#334670] text-slate-300 hover:text-white hover:border-purple-500/50 lg:hidden focus:outline-none transition-colors shrink-0"
          aria-label="Toggle navigation"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="flex flex-col min-w-0">
          <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            <span>{breadcrumb}</span>
            <span className="text-slate-600">/</span>
            <span className="text-purple-400 truncate">{title}</span>
          </div>
          <h1 className="text-sm md:text-base font-bold text-white tracking-tight leading-tight truncate">
            {title}
          </h1>
        </div>
      </div>

      {/* Center: Global Search Command Bar (compact icon on mobile, full bar on sm+) */}
      <div className="sm:flex-1 sm:max-w-md sm:mx-2 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search workspace"
          className="p-2 sm:px-3.5 sm:py-2 sm:w-full flex items-center justify-between rounded-xl bg-[#0D1323] hover:bg-[#131B2E] border border-[#374B75] hover:border-purple-500/55 focus-visible:border-purple-500 text-slate-400 text-xs transition-all group shadow-inner"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-slate-400 sm:text-slate-500 group-hover:text-purple-400 transition-colors shrink-0" />
            <span className="hidden sm:inline truncate text-slate-400 group-hover:text-slate-200 transition-colors">
              Search datasets, models, metrics...
            </span>
          </div>
          <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono bg-[#131B2E] border border-[#374B75] text-slate-400 rounded-md shrink-0">
            Ctrl+K
          </kbd>
        </button>
      </div>

      {/* Active Workspace Context Pills + Quick Upload */}
      <div className="hidden xl:flex items-center gap-2 shrink-0">
        {selectedDataset && (
          <button
            type="button"
            onClick={() => navigate('/data-explorer')}
            title={`Active Dataset: ${selectedDataset.name}`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0D1323] hover:bg-[#131B2E] border border-[#2E3F66] hover:border-purple-500/45 text-[11px] text-slate-300 transition-colors max-w-[165px]"
          >
            <Database className="w-3 h-3 text-purple-400 shrink-0" />
            <span className="truncate font-medium">{selectedDataset.name}</span>
          </button>
        )}
        {selectedModel && (
          <button
            type="button"
            onClick={() => navigate('/predictions')}
            title={`Active Model: ${selectedModel.name}`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0D1323] hover:bg-[#131B2E] border border-[#2E3F66] hover:border-emerald-500/45 text-[11px] text-slate-300 transition-colors max-w-[155px]"
          >
            <Cpu className="w-3 h-3 text-emerald-400 shrink-0" />
            <span className="truncate font-medium">{selectedModel.name}</span>
          </button>
        )}
      </div>

      {/* Right: Quick Upload + Sync Status + Theme + Bell + User Menu */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={() => navigate('/upload-dataset')}
          title="Upload CSV Dataset"
          className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-semibold shadow-sm transition-colors"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Upload</span>
        </button>
        {/* Live Sync / Refresh Pill */}
        <button
          type="button"
          onClick={() => refreshData({ silent: true })}
          disabled={isSyncing}
          title="Click to sync latest datasets and models from Neon & Supabase"
          className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-all ${
            fetchError
              ? 'bg-amber-950/35 text-amber-300 border-amber-500/35 hover:bg-amber-950/60'
              : isSyncing
              ? 'bg-purple-950/40 text-purple-300 border-purple-500/35'
              : 'bg-emerald-950/30 text-emerald-300 border-emerald-500/30 hover:border-emerald-400/50'
          }`}
        >
          {isSyncing ? (
            <>
              <RefreshCw className="w-3 h-3 animate-spin" />
              <span>Syncing...</span>
            </>
          ) : fetchError ? (
            <>
              <AlertCircle className="w-3 h-3" />
              <span>Retry Sync</span>
            </>
          ) : (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Synced</span>
              <RefreshCw className="w-2.5 h-2.5 opacity-60 ml-0.5" />
            </>
          )}
        </button>

        {/* Theme Switch (Dark / Light) */}
        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? 'Switch to Light (White) Theme' : 'Switch to Dark Theme'}
          aria-label={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          className="p-2 rounded-xl bg-[#0D1323] hover:bg-[#131B2E] border border-[#334670] hover:border-purple-500/55 text-slate-300 hover:text-purple-400 transition-colors"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-purple-400" />}
        </button>

        {/* Notification Bell */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => {
              setShowNotifications((prev) => !prev);
              setShowUserMenu(false);
            }}
            className="relative p-2 rounded-xl bg-[#0D1323] hover:bg-[#131B2E] border border-[#334670] hover:border-purple-500/55 text-slate-300 hover:text-white transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {notifications.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-purple-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#090E1A]">
                {notifications.length}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[4.5rem] sm:top-auto sm:mt-2 w-auto sm:w-80 bg-[#0D1323] border border-[#374B78] rounded-2xl shadow-2xl shadow-black/80 z-50 p-3 text-xs">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#2E3F66] px-1">
                <span className="font-bold text-white text-sm">Recent Activity</span>
                <span className="text-[10px] text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/35">
                  {notifications.length} items
                </span>
              </div>
              <div className="divide-y divide-[#263554] max-h-72 overflow-y-auto mt-1">
                {notifications.length > 0 ? (
                  notifications.map((n) => {
                    const Icon = n.icon;
                    return (
                      <div
                        key={n.id}
                        onClick={() => setShowNotifications(false)}
                        className="p-2.5 hover:bg-[#131B2E] rounded-xl border border-transparent hover:border-[#2E3F66] transition-colors flex items-start gap-3 cursor-pointer"
                      >
                        <div
                          className={`p-1.5 rounded-lg bg-[#131B2E] border border-[#2E3F66] shrink-0 ${n.color}`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-slate-200">{n.title}</div>
                          <div className="text-slate-400 text-[11px] truncate mt-0.5">{n.desc}</div>
                          <div className="text-[10px] text-slate-500 mt-1">{n.time}</div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-6 text-center text-slate-500">No recent activity yet.</div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Menu Pill */}
        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => {
              setShowUserMenu((prev) => !prev);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-[#0D1323] hover:bg-[#131B2E] border border-[#334670] hover:border-purple-500/55 transition-all"
          >
            <UserAvatar user={user} size="sm" />
            <span className="hidden xl:inline text-xs font-semibold text-slate-200 max-w-[100px] truncate">
              {displayName}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
                showUserMenu ? 'rotate-180 text-purple-400' : ''
              }`}
            />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-1.5rem)] bg-[#0D1323] border border-[#374B78] rounded-2xl shadow-2xl shadow-black/80 z-50 overflow-hidden text-xs">
              <div className="p-3 border-b border-[#2E3F66] bg-[#131B2E]">
                <div className="font-bold text-white truncate">{displayName}</div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                  {user?.email || 'Authenticated Session'}
                </div>
              </div>

              <div className="p-1.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false);
                    navigate('/datasets');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl border border-transparent hover:border-[#2E3F66] text-slate-300 hover:text-white hover:bg-[#131B2E] transition-colors"
                >
                  <Database className="w-3.5 h-3.5 text-blue-400" />
                  <span>My Datasets ({datasets.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false);
                    navigate('/settings');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl border border-transparent hover:border-[#2E3F66] text-slate-300 hover:text-white hover:bg-[#131B2E] transition-colors"
                >
                  <Settings className="w-3.5 h-3.5 text-purple-400" />
                  <span>Account Settings</span>
                </button>
              </div>

              <div className="p-1.5 border-t border-[#2E3F66]">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl border border-transparent hover:border-rose-500/35 text-rose-300 hover:text-rose-200 hover:bg-rose-500/10 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;

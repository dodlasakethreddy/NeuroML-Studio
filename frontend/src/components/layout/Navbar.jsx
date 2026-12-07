import React, { useState, useEffect, useRef } from 'react';
import { useLocation, Link } from 'react-router-dom';
import {
  Search,
  Bell,
  Menu,
  Upload,
  Cpu,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDataset } from '../../context/DatasetContext';
import { formatDate } from '../../utils/formatters';
import UserAvatar from '../common/UserAvatar';

export const Navbar = ({ onOpenSearch, onToggleMobileSidebar }) => {
  const location = useLocation();
  const { user } = useAuth();
  const { datasets, models } = useDataset();
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Map route pathname to page title
  const getPageMeta = () => {
    switch (location.pathname) {
      case '/':
        return { title: 'Overview', breadcrumb: 'Dashboard' };
      case '/datasets':
        return { title: 'Datasets', breadcrumb: 'Data Management' };
      case '/upload-dataset':
        return { title: 'Upload Dataset', breadcrumb: 'Datasets' };
      case '/data-explorer':
        return { title: 'Data Explorer', breadcrumb: 'Analytics' };
      case '/preprocessing':
        return { title: 'Data Preprocessing', breadcrumb: 'Feature Engineering' };
      case '/model-training':
        return { title: 'Model Training', breadcrumb: 'Pipelines' };
      case '/model-comparison':
        return { title: 'Model Comparison', breadcrumb: 'Evaluation' };
      case '/predictions':
        return { title: 'Predictions', breadcrumb: 'Inference' };
      case '/saved-models':
        return { title: 'Saved Models', breadcrumb: 'Artifacts' };
      case '/training-history':
        return { title: 'Training History', breadcrumb: 'Experiments' };
      case '/settings':
        return { title: 'Settings', breadcrumb: 'Preferences' };
      default:
        return { title: 'NeuroML Studio', breadcrumb: 'Workspace' };
    }
  };

  const { title, breadcrumb } = getPageMeta();

  const notifications = [
    ...models.slice(0, 2).map((m) => ({
      id: `mod-${m.id}`,
      title: `${m.algorithm || m.name} model trained`,
      desc: `${m.datasetName || 'Dataset'} (${m.problemType || 'ML'})`,
      time: formatDate(m.createdDate || m.trainingDate),
      icon: Cpu,
      color: 'text-purple-400',
    })),
    ...datasets.slice(0, 2).map((ds) => ({
      id: `ds-${ds.id}`,
      title: 'Dataset ready for exploration',
      desc: `${ds.name} (${ds.rows || 0} rows, ${ds.columns || 0} columns)`,
      time: formatDate(ds.uploadDate),
      icon: Upload,
      color: 'text-blue-400',
    })),
  ];

  return (
    <header className="sticky top-0 z-30 h-16 bg-[#090E1A]/90 backdrop-blur-md border-b border-[#1F2A44] px-4 lg:px-8 flex items-center justify-between">
      {/* Left: Mobile hamburger & Page Title */}
      <div className="flex items-center gap-4">
        <button
          onClick={onToggleMobileSidebar}
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-[#131B2E] lg:hidden focus:outline-none"
          aria-label="Toggle navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:block">
          <div className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
            <span>{breadcrumb}</span>
            <span>/</span>
            <span className="text-purple-400 font-semibold">{title}</span>
          </div>
          <h1 className="text-base font-bold text-white tracking-tight leading-none mt-0.5">
            {title}
          </h1>
        </div>
      </div>

      {/* Center: Global Search Trigger */}
      <div className="flex-1 max-w-md mx-4">
        <button
          type="button"
          onClick={onOpenSearch}
          className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#131B2E] hover:bg-[#18223B] border border-[#1F2A44] hover:border-[#2D3D63] text-slate-400 text-xs transition-colors group"
        >
          <div className="flex items-center gap-2.5 truncate">
            <Search className="w-3.5 h-3.5 text-slate-500 group-hover:text-purple-400 transition-colors" />
            <span className="truncate">Search datasets, models, metrics...</span>
          </div>
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-[#0D1323] border border-[#1F2A44] text-slate-400 rounded">
            Ctrl+K
          </kbd>
        </button>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2.5">
        <div
          title="Connected to FastAPI backend, Neon PostgreSQL, and Supabase Storage"
          className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-semibold border bg-emerald-950/30 text-emerald-300 border-emerald-500/30"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <span>Live API</span>
        </div>

        {/* Notification Bell */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-xl bg-[#131B2E] hover:bg-[#18223B] border border-[#1F2A44] text-slate-300 hover:text-white transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {notifications.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-purple-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#090E1A]">
                {notifications.length}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-[#131B2E] border border-[#1F2A44] rounded-2xl shadow-2xl z-50 p-3 text-xs">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#1F2A44] px-1">
                <span className="font-semibold text-white text-sm">Recent Activity</span>
                <span className="text-[10px] text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/30">
                  {notifications.length} items
                </span>
              </div>
              <div className="divide-y divide-[#1F2A44]/60 max-h-72 overflow-y-auto mt-1">
                {notifications.length > 0 ? (
                  notifications.map((n) => {
                    const Icon = n.icon;
                    return (
                      <div
                        key={n.id}
                        onClick={() => setShowNotifications(false)}
                        className="p-2.5 hover:bg-[#18223B]/70 rounded-xl transition-colors flex items-start gap-3 cursor-pointer"
                      >
                        <div className={`p-1.5 rounded-lg bg-[#0D1323] border border-[#1F2A44] shrink-0 ${n.color}`}>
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
                  <div className="py-6 text-center text-slate-500">
                    No activity yet.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Avatar */}
        <Link
          to="/settings"
          className="flex items-center gap-2 p-0.5 rounded-full hover:ring-2 hover:ring-purple-500/40 transition-all"
          title={user?.name || user?.username || 'Account Settings'}
        >
          <UserAvatar user={user} size="sm" />
        </Link>
      </div>
    </header>
  );
};

export default Navbar;

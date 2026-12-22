import React, { useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Database,
  Upload,
  Sparkles,
  Sliders,
  Cpu,
  BarChart3,
  TrendingUp,
  Bookmark,
  History,
  Settings,
  LogOut,
  Cloud,
  X,
  BookOpen,
  HelpCircle,
  LifeBuoy,
  Sparkles as ChangelogIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDataset } from '../../context/DatasetContext';
import UserAvatar from '../common/UserAvatar';
import BrandLogo from '../common/BrandLogo';

const NAV_SECTIONS = [
  {
    title: 'Workspace',
    items: [{ label: 'Overview', path: '/', icon: LayoutDashboard }],
  },
  {
    title: 'Data',
    items: [
      { label: 'Datasets', path: '/datasets', icon: Database, countKey: 'datasets' },
      { label: 'Upload CSV', path: '/upload-dataset', icon: Upload },
      { label: 'Data Explorer', path: '/data-explorer', icon: Sparkles },
      { label: 'Preprocessing', path: '/preprocessing', icon: Sliders },
    ],
  },
  {
    title: 'Machine Learning',
    items: [
      { label: 'Model Training', path: '/model-training', icon: Cpu },
      { label: 'Model Comparison', path: '/model-comparison', icon: BarChart3 },
      { label: 'Predictions', path: '/predictions', icon: TrendingUp },
    ],
  },
  {
    title: 'Registry',
    items: [
      { label: 'Saved Models', path: '/saved-models', icon: Bookmark, countKey: 'models' },
      { label: 'Training History', path: '/training-history', icon: History },
      { label: 'Settings', path: '/settings', icon: Settings },
    ],
  },
  {
    title: 'Resources',
    items: [
      { label: 'Documentation', path: '/docs', icon: BookOpen },
      { label: 'FAQ', path: '/faq', icon: HelpCircle },
      { label: 'Help & Support', path: '/support', icon: LifeBuoy },
      { label: 'Changelog', path: '/changelog', icon: ChangelogIcon },
    ],
  },
];

export const Sidebar = ({ isMobileOpen, setIsMobileOpen }) => {
  const { user, logout } = useAuth();
  const { datasets, models } = useDataset();
  const navigate = useNavigate();

  const displayName = user?.name || user?.username || 'ML Engineer';

  const counts = {
    datasets: datasets.length,
    models: models.length,
  };

  const handleNavClick = () => {
    if (setIsMobileOpen) setIsMobileOpen(false);
  };

  useEffect(() => {
    if (!isMobileOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && setIsMobileOpen) setIsMobileOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isMobileOpen, setIsMobileOpen]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      <aside
        className={`app-sidebar fixed top-0 bottom-0 left-0 z-50 w-64 max-w-[85vw] bg-[#0B1020] border-r border-[#2E3F66] flex flex-col justify-between transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top: Logo & Nav items */}
        <div className="flex flex-col flex-1 overflow-y-auto">
          {/* Logo Brand */}
          <div className="px-4 h-16 flex items-center justify-between gap-2 border-b border-[#2E3F66] shrink-0 bg-gradient-to-r from-[#131B2E]/60 to-transparent">
            <NavLink
              to="/"
              onClick={handleNavClick}
              title="Go to Overview (Home)"
              className="flex items-center gap-3 min-w-0 hover:opacity-90 transition-opacity"
            >
              <BrandLogo size={36} />
              <div className="min-w-0">
                <div className="font-display text-base font-bold tracking-tight text-white truncate">
                  NeuroML <span className="text-purple-400">Studio</span>
                </div>
                <div className="text-[10px] text-slate-400 tracking-wider uppercase font-semibold">
                  AutoML Workbench
                </div>
              </div>
            </NavLink>
            <button
              type="button"
              onClick={() => setIsMobileOpen && setIsMobileOpen(false)}
              className="p-1.5 rounded-lg border border-[#2E3F66] hover:border-purple-500/45 text-slate-400 hover:text-white hover:bg-[#131B2E] lg:hidden shrink-0 transition-colors"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation Sections */}
          <nav className="px-3 py-4 space-y-4">
            {NAV_SECTIONS.map((section, sIdx) => (
              <div
                key={section.title}
                className={sIdx > 0 ? 'pt-3 border-t border-[#223152]/70' : ''}
              >
                <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  {section.title}
                </div>
                <div className="space-y-0.5">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const countVal = item.countKey ? counts[item.countKey] : null;
                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === '/'}
                        onClick={handleNavClick}
                        className={({ isActive }) =>
                          `relative flex items-center gap-3 pl-4 pr-3 py-2 rounded-xl text-[13px] font-medium transition-all group ${
                            isActive
                              ? 'sidebar-nav-active bg-gradient-to-r from-purple-600/25 via-purple-600/15 to-indigo-600/15 text-white border border-purple-500/50 font-semibold shadow-sm'
                              : 'text-slate-400 hover:text-slate-100 hover:bg-[#131B2E]/80 border border-transparent hover:border-[#2E3F66]'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && (
                              <span className="sidebar-nav-bar absolute left-1.5 top-1/2 -translate-y-1/2 h-4 w-1 rounded-full bg-purple-400" />
                            )}
                            <Icon
                              className={`w-4 h-4 shrink-0 transition-colors ${
                                isActive
                                  ? 'sidebar-nav-icon text-purple-400'
                                  : 'text-slate-500 group-hover:text-slate-300'
                              }`}
                            />
                            <span className="flex-1 truncate">{item.label}</span>
                            {countVal !== null && countVal > 0 && (
                              <span
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold ${
                                  isActive
                                    ? 'sidebar-nav-badge bg-purple-500/25 text-purple-200 border border-purple-500/45'
                                    : 'bg-[#131B2E] text-slate-400 border border-[#2E3F66]'
                                }`}
                              >
                                {countVal}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Section */}
        <div className="p-3.5 border-t border-[#2E3F66] space-y-2.5 bg-[#090E1A]">
          <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#131B2E]/70 border border-[#2E3F66] text-[11px] text-slate-400">
            <Cloud className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">Neon DB · Supabase Storage</span>
          </div>

          <div className="flex items-center gap-2 p-2 rounded-xl bg-[#131B2E] border border-[#2E3F66] hover:border-[#3D5282] transition-colors">
            <NavLink
              to="/settings"
              onClick={handleNavClick}
              className="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-90 transition-opacity"
            >
              <UserAvatar user={user} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-white truncate">{displayName}</div>
                <div className="text-[10px] text-slate-400 truncate">{user?.email || ''}</div>
              </div>
            </NavLink>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 rounded-lg border border-transparent hover:border-rose-500/40 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ArrowRight, Sun, Moon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import BrandLogo from '../common/BrandLogo';
import Footer from './Footer';
import MainLayout from './MainLayout';

export const PublicPageLayout = ({ children }) => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen flex flex-col bg-[#090E1A] text-[#F8FAFC] font-sans">
      <header className="app-navbar sticky top-0 z-30 h-16 border-b border-[#2E3F66] bg-[#090E1A]/90 backdrop-blur-xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0 hover:opacity-90 transition-opacity">
            <BrandLogo size={34} />
            <div>
              <div className="font-display text-sm sm:text-base font-bold text-white leading-tight">
                NeuroML <span className="text-purple-400">Studio</span>
              </div>
              <div className="text-[9px] text-slate-400 uppercase tracking-wider font-semibold">
                AutoML Workbench
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-slate-300">
            <Link to="/about" className="hover:text-purple-400 transition-colors">About</Link>
            <Link to="/docs" className="hover:text-purple-400 transition-colors">Docs</Link>
            <Link to="/faq" className="hover:text-purple-400 transition-colors">FAQ</Link>
            <Link to="/support" className="hover:text-purple-400 transition-colors">Support</Link>
            <Link to="/changelog" className="hover:text-purple-400 transition-colors">Changelog</Link>
            <Link to="/contact" className="hover:text-purple-400 transition-colors">Contact</Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Theme"
              className="p-2 rounded-xl bg-[#0D1323] border border-[#334670] text-slate-300 hover:border-purple-500/50 transition-colors"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-purple-400" />}
            </button>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-sm transition-colors"
            >
              <span>Sign In</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {children || <Outlet />}
      </main>

      <Footer />
    </div>
  );
};

export const AdaptiveSaaSLayout = () => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <MainLayout /> : <PublicPageLayout />;
};

export default AdaptiveSaaSLayout;

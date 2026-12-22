import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../common/BrandLogo';

export const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="app-footer border-t border-[#2E3F66] bg-[#0B1020]/70 mt-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
          {/* Brand */}
          <div className="space-y-3">
            <Link to="/" className="inline-flex items-center gap-2.5 hover:opacity-90 transition-opacity">
              <BrandLogo size={30} />
              <div>
                <div className="font-display text-sm font-bold text-white">
                  NeuroML <span className="text-purple-400">Studio</span>
                </div>
                <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                  AutoML Workbench
                </div>
              </div>
            </Link>
            <p className="text-slate-400 leading-relaxed">
              End-to-end tabular AutoML, leakage-free preprocessing, explainable diagnostics, and real-time or batch CSV inference.
            </p>
          </div>

          {/* Product */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Platform
            </div>
            <ul className="space-y-1.5 text-slate-400">
              <li><Link to="/" className="hover:text-purple-400 transition-colors">Workspace Overview</Link></li>
              <li><Link to="/data-explorer" className="hover:text-purple-400 transition-colors">Data Explorer</Link></li>
              <li><Link to="/preprocessing" className="hover:text-purple-400 transition-colors">Preprocessing</Link></li>
              <li><Link to="/model-training" className="hover:text-purple-400 transition-colors">AutoML Training</Link></li>
              <li><Link to="/predictions" className="hover:text-purple-400 transition-colors">Predictions &amp; API</Link></li>
            </ul>
          </div>

          {/* Resources */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Resources
            </div>
            <ul className="space-y-1.5 text-slate-400">
              <li><Link to="/docs" className="hover:text-purple-400 transition-colors">Documentation</Link></li>
              <li><Link to="/faq" className="hover:text-purple-400 transition-colors">FAQ</Link></li>
              <li><Link to="/support" className="hover:text-purple-400 transition-colors">Help &amp; Support</Link></li>
              <li><Link to="/changelog" className="hover:text-purple-400 transition-colors">Changelog</Link></li>
            </ul>
          </div>

          {/* Company & Legal */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Company &amp; Legal
            </div>
            <ul className="space-y-1.5 text-slate-400">
              <li><Link to="/about" className="hover:text-purple-400 transition-colors">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-purple-400 transition-colors">Contact Us</Link></li>
              <li><Link to="/privacy" className="hover:text-purple-400 transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-purple-400 transition-colors">Terms &amp; Conditions</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-5 border-t border-[#263554] flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-400">
          <span>© {year} NeuroML Studio. Built with React 18, FastAPI, Scikit-Learn &amp; XGBoost.</span>
          <span className="font-mono text-[10px] text-slate-400">
            Neon PostgreSQL · Supabase Storage · JWT Multi-Tenant
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

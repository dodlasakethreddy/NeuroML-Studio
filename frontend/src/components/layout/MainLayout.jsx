import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import CommandPalette from './CommandPalette';
import ToastContainer from '../common/Toast';
import ErrorBoundary from '../common/ErrorBoundary';
import Footer from './Footer';

const SAAS_INFO_PATHS = new Set([
  '/about',
  '/docs',
  '/faq',
  '/support',
  '/contact',
  '/privacy',
  '/terms',
  '/changelog',
]);

export const MainLayout = () => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const location = useLocation();
  const showFooter = SAAS_INFO_PATHS.has(location.pathname);

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#090E1A] text-[#F8FAFC] flex flex-col font-sans">
      {/* Fixed Left Sidebar */}
      <Sidebar isMobileOpen={isMobileOpen} setIsMobileOpen={setIsMobileOpen} />

      {/* Main Content Area */}
      <div className="lg:pl-64 flex flex-col min-h-screen min-w-0">
        {/* Top Navbar */}
        <Navbar
          onOpenSearch={() => setIsSearchOpen(true)}
          onToggleMobileSidebar={() => setIsMobileOpen((prev) => !prev)}
        />

        {/* Dynamic Page Content */}
        <main className="flex-1 min-w-0 p-3.5 sm:p-5 lg:p-8 max-w-7xl w-full mx-auto animate-in fade-in duration-200">
          <ErrorBoundary resetKey={location.pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>

        {showFooter && <Footer />}
      </div>

      {/* Global Command Palette (Ctrl + K) */}
      <CommandPalette isOpen={isSearchOpen} onClose={setIsSearchOpen} />

      {/* Global Toast Notification Container */}
      <ToastContainer />
    </div>
  );
};

export default MainLayout;

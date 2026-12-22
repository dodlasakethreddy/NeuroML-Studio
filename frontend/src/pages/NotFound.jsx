import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home, BookOpen, LifeBuoy } from 'lucide-react';
import Button from '../components/common/Button';
import useDocumentTitle from '../hooks/useDocumentTitle';

export const NotFound = () => {
  useDocumentTitle('Page Not Found (404)', 'The requested NeuroML Studio route could not be found.');

  return (
    <div className="min-h-[65vh] flex items-center justify-center p-4">
      <div className="neu-card p-8 max-w-md w-full text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-purple-500/15 border border-purple-500/35 flex items-center justify-center text-purple-400 mx-auto">
          <Compass className="w-7 h-7" />
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-mono font-bold uppercase tracking-widest text-purple-400">
            Error 404
          </div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">
            Page Not Found
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            The workspace route you requested does not exist or may have moved.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <Link to="/">
            <Button variant="primary" size="sm" leftIcon={Home}>
              Go to Overview
            </Button>
          </Link>
          <Link to="/docs">
            <Button variant="secondary" size="sm" leftIcon={BookOpen}>
              Docs
            </Button>
          </Link>
          <Link to="/support">
            <Button variant="outline" size="sm" leftIcon={LifeBuoy}>
              Support
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;

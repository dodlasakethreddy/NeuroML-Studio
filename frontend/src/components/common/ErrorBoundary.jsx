import React from 'react';
import { AlertTriangle, RotateCcw, RefreshCw, Home } from 'lucide-react';
import Button from './Button';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('NeuroML ErrorBoundary caught error:', error, errorInfo);
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: null });
    window.location.assign('/');
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isAppScope = this.props.scope === 'app';
    const message = this.state.error?.message || 'An unexpected rendering error occurred.';

    return (
      <div
        className={`${
          isAppScope ? 'min-h-screen bg-[#090E1A] p-6' : 'min-h-[55vh] p-4 sm:p-6'
        } flex items-center justify-center`}
      >
        <div className="neu-card max-w-lg w-full p-6 sm:p-8 text-center flex flex-col items-center gap-4 border border-[#2E3F66]">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-rose-400 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>

          <div>
            <h2 className="text-lg font-bold text-white">
              {isAppScope ? 'Something went wrong' : 'This view failed to render'}
            </h2>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              {isAppScope
                ? 'NeuroML Studio ran into an unexpected UI error. Your cloud datasets and models are safe.'
                : 'A rendering error interrupted this page. You can retry, switch pages from the sidebar, or reload.'}
            </p>
          </div>

          <div className="w-full rounded-xl bg-[#0D1323] border border-[#2E3F66] px-3.5 py-2.5 text-left">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
              Error Details
            </span>
            <p className="text-[11px] font-mono text-rose-300 break-words">{message}</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <Button variant="primary" size="sm" leftIcon={RotateCcw} onClick={this.handleRetry}>
              Try Again
            </Button>
            <Button variant="secondary" size="sm" leftIcon={RefreshCw} onClick={this.handleReload}>
              Reload Page
            </Button>
            {!isAppScope && (
              <Button variant="outline" size="sm" leftIcon={Home} onClick={this.handleGoHome}>
                Dashboard
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;

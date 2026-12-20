import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SplitAuthShell from '../components/layout/SplitAuthShell';

const Login = () => {
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const [email, setEmail] = useState(
    () => localStorage.getItem('neuroml:remembered-email') || ''
  );
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(
    () => !!localStorage.getItem('neuroml:remembered-email')
  );
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email.trim() || !password) {
      setErrorMessage('Please enter your email and password.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setIsLoading(true);
    try {
      await login(email.trim(), password);

      if (remember) {
        localStorage.setItem('neuroml:remembered-email', email.trim());
      } else {
        localStorage.removeItem('neuroml:remembered-email');
      }

      navigate('/');
    } catch (err) {
      setErrorMessage(err.message || 'Invalid email or password.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoSignIn = async () => {
    setIsLoading(true);
    setErrorMessage('');

    try {
      try {
        await login('demo.engineer@neuroml.ai', 'demo123');
      } catch {
        await register(
          'Demo Engineer',
          'demo.engineer@neuroml.ai',
          'demo123'
        );
      }

      navigate('/');
    } catch (err) {
      setErrorMessage(err.message || 'Could not authenticate demo user.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SplitAuthShell
      badgeIcon={Lock}
      title="Welcome back"
      subtitle="Sign in to continue building smarter machine learning workflows."
      switchPrompt="Don't have an account?"
      switchLabel="Create account"
      switchTo="/register"
    >
      {errorMessage && (
        <div className="flex gap-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 mb-5">
          <AlertCircle size={17} className="text-rose-400 shrink-0 mt-0.5" />
          <p className="text-xs text-rose-300 leading-5">{errorMessage}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Email */}
        <div>
          <label htmlFor="email" className="block text-xs font-semibold text-slate-300 mb-1.5">
            Email address
          </label>
          <div className="relative">
            <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="neu-input neuroml-input w-full h-11 pl-10 pr-4 text-[13px]"
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="password" className="text-xs font-semibold text-slate-300">
              Password
            </label>
            <button
              type="button"
              onClick={() =>
                setErrorMessage('Self-service password reset is not configured yet. Please create a new account or use Explore Demo Workspace.')
              }
              className="text-[11px] font-medium text-purple-400 hover:text-purple-300 transition-colors"
            >
              Forgot password?
            </button>
          </div>
          <div className="relative">
            <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="neu-input neuroml-input w-full h-11 pl-10 pr-11 text-[13px]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-purple-400 transition-colors"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {/* Remember me */}
        <label className="flex items-center gap-2 cursor-pointer w-fit pt-0.5">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="w-4 h-4 accent-purple-600 cursor-pointer rounded"
          />
          <span className="text-xs text-slate-400">Remember me</span>
        </label>

        {/* Submit */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full h-12 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-[13px] font-semibold flex items-center justify-center gap-2.5 transition-all shadow-lg shadow-purple-600/25 disabled:opacity-60"
        >
          {isLoading ? (
            <>
              <Loader2 size={17} className="animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign in to workspace
              <ArrowRight size={17} />
            </>
          )}
        </button>
      </form>

      {/* Divider */}
      <div className="flex items-center gap-3.5 my-5">
        <div className="flex-1 h-px bg-[#1F2A44]" />
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          Or continue with
        </span>
        <div className="flex-1 h-px bg-[#1F2A44]" />
      </div>

      {/* Demo Login */}
      <button
        type="button"
        onClick={handleDemoSignIn}
        disabled={isLoading}
        className="w-full h-12 rounded-xl border border-[#27334A] bg-[#0D1323] hover:bg-[#18223B] hover:border-purple-500/40 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2.5 transition-all disabled:opacity-50"
      >
        <Sparkles size={16} className="text-purple-400" />
        <span>Explore Demo Workspace</span>
        <ArrowRight size={14} className="text-slate-400" />
      </button>
    </SplitAuthShell>
  );
};

export default Login;

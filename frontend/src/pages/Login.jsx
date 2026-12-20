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
import { useTheme } from '../context/ThemeContext';
import SplitAuthShell, { AuthField } from '../components/layout/SplitAuthShell';

const Login = () => {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const { isDark } = useTheme();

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
        <div
          className={`flex gap-3 p-3 rounded-xl border mb-5 ${
            isDark
              ? 'bg-rose-500/10 border-rose-500/40 text-rose-300'
              : 'bg-rose-50 border-rose-300 text-rose-700'
          }`}
        >
          <AlertCircle size={17} className="text-rose-500 shrink-0 mt-0.5" />
          <p className="text-xs leading-5">{errorMessage}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthField
          id="email"
          label="Email address"
          icon={Mail}
          type="email"
          autoComplete="email"
          required
          placeholder="name@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <AuthField
          id="password"
          label="Password"
          icon={Lock}
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          required
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          labelRight={
            <button
              type="button"
              onClick={() =>
                setErrorMessage('Self-service password reset is not configured yet. Please create a new account or use Explore Demo Workspace.')
              }
              className={`text-[11px] font-semibold transition-colors ${
                isDark ? 'text-purple-300 hover:text-purple-200' : 'text-purple-600 hover:text-purple-700'
              }`}
            >
              Forgot password?
            </button>
          }
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className={`absolute right-3.5 top-1/2 -translate-y-1/2 transition-colors ${
                isDark ? 'text-slate-400 hover:text-purple-300' : 'text-slate-400 hover:text-purple-600'
              }`}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
        />

        <label className="flex items-center gap-2 cursor-pointer w-fit pt-0.5">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="w-4 h-4 accent-purple-600 cursor-pointer rounded"
          />
          <span className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            Remember me
          </span>
        </label>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full h-12 rounded-xl border border-purple-400/50 hover:border-purple-300 bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-[13px] font-semibold flex items-center justify-center gap-2.5 transition-all shadow-lg shadow-purple-500/30 disabled:opacity-60"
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

      <div className="flex items-center gap-3.5 my-5">
        <div className={`flex-1 h-px ${isDark ? 'bg-[#2E3F66]' : 'bg-slate-300'}`} />
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
          Or continue with
        </span>
        <div className={`flex-1 h-px ${isDark ? 'bg-[#2E3F66]' : 'bg-slate-300'}`} />
      </div>

      <button
        type="button"
        onClick={handleDemoSignIn}
        disabled={isLoading}
        className={`w-full h-12 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2.5 transition-all disabled:opacity-50 ${
          isDark
            ? 'border-[#374B75] bg-[#0D1323] hover:bg-[#18223B] hover:border-purple-400/60 text-slate-200'
            : 'border-slate-300 bg-white hover:bg-purple-50/60 hover:border-purple-400 text-slate-800 shadow-sm'
        }`}
      >
        <Sparkles size={16} className={isDark ? 'text-purple-400' : 'text-purple-600'} />
        <span>Explore Demo Workspace</span>
        <ArrowRight size={14} className="text-slate-400" />
      </button>
    </SplitAuthShell>
  );
};

export default Login;

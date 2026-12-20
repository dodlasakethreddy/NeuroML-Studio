import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Lock,
  Mail,
  User,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  UserPlus,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import SplitAuthShell, { AuthField } from '../components/layout/SplitAuthShell';

export const Register = () => {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const { isDark } = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (name.trim().length < 3) {
      setErrorMsg('Username must be at least 3 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setIsLoading(true);
    try {
      await register({ username: name.trim(), email: email.trim(), password });
      navigate('/');
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoSignIn = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      try {
        await login('demo.engineer@neuroml.ai', 'demo123');
      } catch {
        await register('Demo Engineer', 'demo.engineer@neuroml.ai', 'demo123');
      }
      navigate('/');
    } catch (err) {
      setErrorMsg(err.message || 'Could not authenticate demo user.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SplitAuthShell
      badgeIcon={UserPlus}
      title="Create workspace"
      subtitle="Set up your isolated cloud workspace for datasets, AutoML & inference."
      switchPrompt="Already have an account?"
      switchLabel="Sign in"
      switchTo="/login"
    >
      {errorMsg && (
        <div
          className={`flex gap-3 p-3 rounded-xl border mb-5 ${
            isDark
              ? 'bg-rose-500/10 border-rose-500/40 text-rose-300'
              : 'bg-rose-50 border-rose-300 text-rose-700'
          }`}
        >
          <AlertCircle size={17} className="text-rose-500 shrink-0 mt-0.5" />
          <p className="text-xs leading-5">{errorMsg}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthField
          id="register-name"
          label="Full Name / Username"
          icon={User}
          type="text"
          required
          minLength={3}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Jane Smith"
        />

        <AuthField
          id="register-email"
          label="Email address"
          icon={Mail}
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="jane@company.com"
        />

        <AuthField
          id="register-password"
          label="Password"
          icon={Lock}
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 6 characters"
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

        <button
          type="submit"
          disabled={isLoading}
          className="w-full h-12 rounded-xl border border-purple-400/50 hover:border-purple-300 bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-[13px] font-semibold flex items-center justify-center gap-2.5 transition-all shadow-lg shadow-purple-500/30 disabled:opacity-60 mt-1"
        >
          {isLoading ? (
            <>
              <Loader2 size={17} className="animate-spin" />
              Creating workspace...
            </>
          ) : (
            <>
              Create Account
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

export default Register;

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
import SplitAuthShell from '../components/layout/SplitAuthShell';

export const Register = () => {
  const navigate = useNavigate();
  const { login, register } = useAuth();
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
        <div className="flex gap-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 mb-5">
          <AlertCircle size={17} className="text-rose-400 shrink-0 mt-0.5" />
          <p className="text-xs text-rose-300 leading-5">{errorMsg}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Full Name / Username */}
        <div>
          <label htmlFor="register-name" className="block text-xs font-semibold text-slate-300 mb-1.5">
            Full Name / Username
          </label>
          <div className="relative">
            <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              id="register-name"
              type="text"
              required
              minLength={3}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jane Smith"
              className="neu-input neuroml-input w-full h-11 pl-10 pr-4 text-[13px]"
            />
          </div>
        </div>

        {/* Email */}
        <div>
          <label htmlFor="register-email" className="block text-xs font-semibold text-slate-300 mb-1.5">
            Email address
          </label>
          <div className="relative">
            <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jane@company.com"
              className="neu-input neuroml-input w-full h-11 pl-10 pr-4 text-[13px]"
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <label htmlFor="register-password" className="block text-xs font-semibold text-slate-300 mb-1.5">
            Password
          </label>
          <div className="relative">
            <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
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

        {/* Submit */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full h-12 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-[13px] font-semibold flex items-center justify-center gap-2.5 transition-all shadow-lg shadow-purple-600/25 disabled:opacity-60 mt-1"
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

export default Register;

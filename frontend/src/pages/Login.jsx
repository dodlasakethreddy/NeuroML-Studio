import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Mail, ArrowRight, Sparkles, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/layout/AuthLayout';
import Button from '../components/common/Button';

export const Login = () => {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await login(email.trim(), password);
      navigate('/');
    } catch (err) {
      setErrorMessage(err.message || 'Invalid email or password. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoSignIn = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      try {
        await login('demo.engineer@neuroml.ai', 'demo123');
      } catch (loginErr) {
        // Auto-provision demo account on first use in Neon DB
        await register('Demo Engineer', 'demo.engineer@neuroml.ai', 'demo123');
      }
      navigate('/');
    } catch (err) {
      setErrorMessage(err.message || 'Could not authenticate demo user.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Sign in to your workspace"
      subtitle="Access your uploaded datasets, trained pipelines, and prediction history."
    >
      {errorMessage && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Login Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="login-email" className="font-semibold text-slate-300">
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="neu-input w-full pl-9 py-2.5 text-xs"
              placeholder="you@company.com"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="login-password" className="font-semibold text-slate-300">
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="neu-input w-full pl-9 pr-10 py-2.5 text-xs"
              placeholder="Enter your password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          isLoading={isLoading}
          rightIcon={ArrowRight}
          className="w-full mt-1 py-2.5"
        >
          Sign In
        </Button>
      </form>

      <div className="flex items-center gap-3 text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
        <div className="flex-1 h-px bg-[#1F2A44]" />
        <span>Or</span>
        <div className="flex-1 h-px bg-[#1F2A44]" />
      </div>

      {/* Demo Account Quick Access */}
      <button
        type="button"
        disabled={isLoading}
        onClick={handleDemoSignIn}
        className="w-full py-2.5 px-4 rounded-xl bg-[#0D1323] hover:bg-[#18223B] border border-[#1F2A44] hover:border-purple-500/40 text-slate-200 font-semibold text-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50"
      >
        <Sparkles className="w-3.5 h-3.5 text-purple-400" />
        <span>Continue with Demo Workspace</span>
      </button>

      <div className="text-center text-xs text-slate-400 pt-1 border-t border-[#1F2A44]/70">
        New to NeuroML Studio?{' '}
        <Link to="/register" className="text-purple-400 hover:text-purple-300 font-semibold">
          Create an account
        </Link>
      </div>
    </AuthLayout>
  );
};

export default Login;

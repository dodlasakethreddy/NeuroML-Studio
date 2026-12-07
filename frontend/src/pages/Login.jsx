
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  BrainCircuit,
  Lock,
  Mail,
  ArrowRight,
  Sparkles,
  Eye,
  EyeOff,
  ShieldCheck,
  Database,
  Cpu,
  ChartNoAxesCombined,
  Activity
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import Button from '../components/common/Button';

export const Login = () => {
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const [email, setEmail] = useState('demo.engineer@neuroml.ai');
  const [password, setPassword] = useState('demo123');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setIsLoading(true);
    setErrorMessage(null);

    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setErrorMessage(
        err.message || 'Invalid email or password. Please try again.'
      );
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
        await register(
          'Demo Engineer',
          'demo.engineer@neuroml.ai',
          'demo123'
        );
      }

      navigate('/');
    } catch (err) {
      setErrorMessage(
        err.message || 'Could not authenticate demo user.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090D1B] text-white flex items-center justify-center p-4 lg:p-8 relative overflow-hidden">

      {/* Background Effects */}
      <div className="absolute -top-40 -left-40 w-[550px] h-[550px] bg-purple-700/10 rounded-full blur-[130px]" />
      <div className="absolute -bottom-40 -right-40 w-[550px] h-[550px] bg-blue-600/10 rounded-full blur-[130px]" />

      <div className="w-full max-w-6xl min-h-[680px] grid lg:grid-cols-2 bg-[#10182A] border border-[#26324B] rounded-3xl overflow-hidden shadow-2xl relative z-10">

        {/* LEFT BRANDING SECTION */}
        <div className="hidden lg:flex flex-col justify-between p-12 xl:p-16 relative overflow-hidden bg-gradient-to-br from-[#17112F] via-[#15172C] to-[#10182A]">

          <div className="absolute top-20 right-0 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl" />
          <div className="absolute bottom-10 left-10 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl" />

          {/* Brand */}
          <div className="flex items-center gap-3 relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-purple-600/20 border border-purple-400/30 flex items-center justify-center text-purple-400">
              <BrainCircuit size={29} />
            </div>

            <div>
              <h1 className="text-xl font-extrabold tracking-tight">
                NeuroML <span className="text-purple-400">Studio</span>
              </h1>
              <p className="text-[10px] tracking-[3px] text-slate-400 uppercase">
                AI / ML Platform
              </p>
            </div>
          </div>

          {/* Main Content */}
          <div className="relative z-10 space-y-8">

            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/10 border border-purple-400/20 text-purple-300 text-xs mb-6">
                <Sparkles size={14} />
                Intelligent Machine Learning Workspace
              </div>

              <h2 className="text-4xl xl:text-5xl font-extrabold leading-tight">
                Build smarter.
                <br />
                Train faster.
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
                  Predict better.
                </span>
              </h2>

              <p className="text-slate-400 mt-6 leading-7 max-w-md text-sm">
                Your complete machine learning workspace.
                Upload datasets, explore data, train multiple
                algorithms and discover powerful insights
                from one platform.
              </p>
            </div>

            {/* Feature Cards */}
            <div className="grid grid-cols-2 gap-4">

              {[
                {
                  icon: Database,
                  title: 'Dataset Management',
                  description: 'Upload and explore data'
                },
                {
                  icon: Cpu,
                  title: 'Model Training',
                  description: 'Train ML algorithms'
                },
                {
                  icon: ChartNoAxesCombined,
                  title: 'Model Evaluation',
                  description: 'Compare performance'
                },
                {
                  icon: Activity,
                  title: 'Smart Predictions',
                  description: 'Generate predictions'
                }
              ].map((item, index) => (
                <div
                  key={index}
                  className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07] hover:border-purple-500/40 hover:bg-purple-500/[0.05] transition-all duration-300"
                >
                  <item.icon className="text-purple-400 mb-3" size={21} />

                  <h3 className="text-sm font-semibold text-slate-200">
                    {item.title}
                  </h3>

                  <p className="text-xs text-slate-500 mt-1">
                    {item.description}
                  </p>
                </div>
              ))}

            </div>
          </div>

          {/* Footer */}
          <div className="relative z-10 flex items-center justify-between text-xs text-slate-500">
            <span>© 2026 NeuroML Studio</span>

            <div className="flex items-center gap-2">
              <ShieldCheck size={15} className="text-emerald-400" />
              Secure Authentication
            </div>
          </div>

        </div>

        {/* RIGHT LOGIN SECTION */}
        <div className="flex flex-col justify-center p-7 sm:p-12 xl:p-16">

          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-10">
            <div className="w-11 h-11 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <BrainCircuit size={26} />
            </div>

            <h1 className="text-xl font-bold">
              NeuroML <span className="text-purple-400">Studio</span>
            </h1>
          </div>

          <div className="max-w-md w-full mx-auto">

            {/* Heading */}
            <div className="mb-8">
              <div className="text-purple-400 text-xs font-semibold tracking-widest uppercase mb-3">
                Welcome Back
              </div>

              <h2 className="text-3xl font-bold tracking-tight">
                Sign in to your account
              </h2>

              <p className="text-sm text-slate-400 mt-3">
                Access your datasets, trained models and experiments.
              </p>
            </div>

            {/* Demo Access */}
            <button
              type="button"
              onClick={handleDemoSignIn}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-3 py-3.5 px-4 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-300 font-semibold text-sm hover:bg-purple-500/20 hover:border-purple-400/60 transition-all disabled:opacity-50"
            >
              <Sparkles size={18} />
              Quick Demo Access
              <ArrowRight size={16} />
            </button>

            {/* Divider */}
            <div className="flex items-center gap-4 my-7">
              <div className="h-px flex-1 bg-[#28344B]" />
              <span className="text-xs text-slate-500">
                OR CONTINUE WITH EMAIL
              </span>
              <div className="h-px flex-1 bg-[#28344B]" />
            </div>

            {/* Error */}
            {errorMessage && (
              <div
                role="alert"
                className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs"
              >
                {errorMessage}
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Email */}
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-medium text-slate-300 mb-2"
                >
                  Email Address
                </label>

                <div className="relative group">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-purple-400 transition-colors"
                  />

                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full bg-[#0B1222] border border-[#2A3650] rounded-xl pl-12 pr-4 py-3.5 text-sm text-white placeholder:text-slate-600 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/10 transition-all"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="login-password"
                    className="text-sm font-medium text-slate-300"
                  >
                    Password
                  </label>
                </div>

                <div className="relative group">
                  <Lock
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-purple-400 transition-colors"
                  />

                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full bg-[#0B1222] border border-[#2A3650] rounded-xl pl-12 pr-12 py-3.5 text-sm text-white placeholder:text-slate-600 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/10 transition-all"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-purple-400 transition-colors"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <Button
                type="submit"
                variant="primary"
                isLoading={isLoading}
                rightIcon={ArrowRight}
                className="w-full mt-3 py-3.5 rounded-xl"
              >
                Sign In to Studio
              </Button>

            </form>

            {/* Register */}
            <div className="text-center text-sm text-slate-400 mt-8">
              Don't have an account?{' '}
              <Link
                to="/register"
                className="text-purple-400 hover:text-purple-300 font-semibold transition-colors"
              >
                Create an account
              </Link>
            </div>

            {/* Security Footer */}
            <div className="mt-10 pt-6 border-t border-[#26324B]">
              <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
                <ShieldCheck size={15} className="text-emerald-400" />
                Your workspace is protected with secure authentication.
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default Login;

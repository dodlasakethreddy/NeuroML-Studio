
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  AlertCircle,
  Loader2,
  BrainCircuit,
  ChevronLeft,
  Sun,
  Moon,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const Login = () => {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const { isDark, toggleTheme } = useTheme();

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

  // LOGIN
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

  // DEMO LOGIN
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

  const inputClass = `
    w-full h-[48px]
    rounded-lg
    bg-[#302c3b]
    border border-[#484253]
    px-4
    text-[13px] text-white
    placeholder:text-[#898293]
    outline-none
    transition-all
    focus:border-[#9877d5]
    focus:ring-2 focus:ring-purple-500/10
    hover:border-[#695b7c]
  `;

  return (
    <div className="w-screen h-screen min-h-screen bg-[#111019] overflow-hidden">

      <style>{`
        .neuroml-input:-webkit-autofill,
        .neuroml-input:-webkit-autofill:hover,
        .neuroml-input:-webkit-autofill:focus {
          -webkit-text-fill-color: #ffffff !important;
          -webkit-box-shadow: 0 0 0 1000px #302c3b inset !important;
          caret-color: white;
          transition: background-color 99999s ease-in-out 0s;
        }

        * {
          box-sizing: border-box;
        }
      `}</style>

      {/* FULL SCREEN MAIN CONTAINER */}
      <div className="
        w-full h-full
        min-h-0
        grid grid-cols-1 lg:grid-cols-2
        bg-[#211e2c]
        overflow-hidden
      ">

        {/* ======================================
            LEFT IMAGE SECTION
        ====================================== */}

        <div className="hidden lg:block p-3 h-full min-h-0">

          <div
            className="
              hero-dark-banner
              relative w-full h-full
              rounded-xl overflow-hidden
              bg-cover bg-center
            "
            style={{
              backgroundImage: `
                linear-gradient(
                  180deg,
                  rgba(18,17,39,0.15) 0%,
                  rgba(25,19,49,0.18) 40%,
                  rgba(15,12,30,0.95) 100%
                ),
                url('https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&q=90')
              `,
            }}
          >

            {/* BRAND */}
            <div className="
              absolute top-7 left-7 right-7
              flex items-center justify-between
            ">

              <Link
                to="/"
                className="flex items-center gap-2.5 text-white"
              >
                <div className="
                  w-10 h-10 rounded-lg
                  bg-white/10 backdrop-blur-md
                  border border-white/20
                  flex items-center justify-center
                ">
                  <BrainCircuit size={23} />
                </div>

                <span className="text-xl font-bold tracking-tight">
                  Neuro<span className="text-purple-300">ML</span>
                </span>
              </Link>

              <Link
                to="/"
                className="
                  px-4 py-2 rounded-full
                  text-[11px] text-white/90
                  bg-white/10 backdrop-blur-md
                  border border-white/20
                  hover:bg-white/20
                  transition-all
                  flex items-center gap-2
                "
              >
                <ChevronLeft size={14} />
                Back to website
              </Link>

            </div>

            {/* BOTTOM CONTENT */}
            <div className="absolute bottom-10 left-9 right-9">

              <div className="
                inline-flex items-center gap-2
                px-3 py-1.5
                rounded-full
                bg-purple-500/20
                border border-purple-300/20
                backdrop-blur-md
                mb-5
              ">
                <Sparkles size={13} className="text-purple-200" />

                <span className="
                  text-[10px] uppercase
                  tracking-[2px] text-white/90
                ">
                  AI Powered Intelligence
                </span>
              </div>

              <h1 className="
                text-4xl xl:text-5xl
                font-semibold text-white
                leading-[1.12]
                tracking-tight
              ">
                Make Data
                <br />
                <span className="text-purple-300">
                  Think Smarter.
                </span>
              </h1>

              <p className="
                mt-4 max-w-[390px]
                text-[13px] leading-7
                text-white/70
              ">
                Explore datasets, train machine learning models,
                compare performance and transform raw data
                into meaningful intelligence.
              </p>

              {/* INDICATORS */}
              <div className="flex items-center gap-2 mt-7">
                <div className="w-5 h-1 rounded-full bg-white/30" />
                <div className="w-5 h-1 rounded-full bg-white/30" />
                <div className="w-9 h-1 rounded-full bg-purple-300" />
              </div>

            </div>
          </div>
        </div>

        {/* ======================================
            RIGHT LOGIN SECTION
        ====================================== */}

        <div className="
          relative flex items-center justify-center
          w-full h-full min-h-0
          px-6 sm:px-12 lg:px-14 xl:px-20
          py-6
          overflow-y-auto
        ">
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Switch to White Theme' : 'Switch to Dark Theme'}
            className="absolute top-4 right-4 p-2.5 rounded-xl bg-[#302c3b] border border-[#484253] hover:border-purple-500/50 text-white transition-all"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-purple-400" />}
          </button>

          <div className="w-full max-w-[410px] shrink-0">

            {/* MOBILE BRAND */}
            <Link
              to="/"
              className="
                flex lg:hidden items-center gap-2
                mb-9 text-white
              "
            >
              <BrainCircuit
                size={27}
                className="text-purple-400"
              />

              <span className="text-xl font-bold">
                Neuro<span className="text-purple-400">ML</span>
              </span>
            </Link>

            {/* HEADING */}
            <div className="mb-7">

              <div className="
                w-11 h-11 rounded-xl
                bg-purple-500/15
                border border-purple-400/20
                flex items-center justify-center
                mb-5
              ">
                <Lock size={20} className="text-purple-300" />
              </div>

              <h2 className="
                text-[32px] sm:text-[36px]
                font-semibold tracking-tight text-white
              ">
                Welcome back
              </h2>

              <p className="
                text-[13px] text-[#a29caf]
                mt-3 leading-6
              ">
                Sign in to continue building smarter machine learning workflows.
              </p>

              <p className="text-[12px] text-[#918b9d] mt-3">
                Don't have an account?{' '}
                <Link
                  to="/register"
                  className="
                    text-purple-300 font-semibold
                    hover:text-purple-200
                    transition-colors
                  "
                >
                  Create account
                </Link>
              </p>

            </div>

            {/* ERROR MESSAGE */}
            {errorMessage && (
              <div className="
                flex gap-3 p-3
                rounded-lg
                bg-red-500/10
                border border-red-500/20
                mb-5
              ">
                <AlertCircle
                  size={17}
                  className="text-red-400 shrink-0"
                />

                <p className="text-xs text-red-300 leading-5">
                  {errorMessage}
                </p>
              </div>
            )}

            {/* LOGIN FORM */}
            <form
              onSubmit={handleSubmit}
              className="space-y-4"
            >

              {/* EMAIL */}
              <div>
                <label
                  htmlFor="email"
                  className="
                    block text-[12px]
                    font-medium text-[#c9c4d2]
                    mb-2
                  "
                >
                  Email address
                </label>

                <div className="relative">

                  <Mail
                    size={16}
                    className="
                      absolute left-3.5 top-1/2
                      -translate-y-1/2
                      text-[#898197]
                    "
                  />

                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`${inputClass} neuroml-input pl-10`}
                  />

                </div>
              </div>

              {/* PASSWORD */}
              <div>

                <div className="
                  flex items-center justify-between mb-2
                ">
                  <label
                    htmlFor="password"
                    className="
                      text-[12px] font-medium
                      text-[#c9c4d2]
                    "
                  >
                    Password
                  </label>

                  <Link
                    to="/forgot-password"
                    className="
                      text-[11px] text-purple-300
                      hover:text-purple-200
                    "
                  >
                    Forgot password?
                  </Link>
                </div>

                <div className="relative">

                  <Lock
                    size={16}
                    className="
                      absolute left-3.5 top-1/2
                      -translate-y-1/2
                      text-[#898197]
                    "
                  />

                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClass} neuroml-input pl-10 pr-11`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                    className="
                      absolute right-3.5 top-1/2
                      -translate-y-1/2
                      text-[#898197]
                      hover:text-purple-300
                    "
                  >
                    {showPassword
                      ? <EyeOff size={16} />
                      : <Eye size={16} />
                    }
                  </button>

                </div>
              </div>

              {/* REMEMBER ME */}
              <label className="
                flex items-center gap-2.5
                cursor-pointer w-fit pt-1
              ">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="
                    w-4 h-4 accent-purple-500
                    cursor-pointer
                  "
                />

                <span className="text-[12px] text-[#aaa3b5]">
                  Remember me
                </span>
              </label>

              {/* SIGN IN BUTTON */}
              <button
                type="submit"
                disabled={isLoading}
                className="
                  w-full h-[49px]
                  rounded-lg
                  bg-gradient-to-r
                  from-[#7652b9] to-[#9067cf]
                  hover:from-[#8762c8]
                  hover:to-[#a078df]
                  text-white text-[13px]
                  font-semibold
                  flex items-center justify-center gap-3
                  transition-all
                  shadow-lg shadow-purple-950/30
                  disabled:opacity-60
                "
              >
                {isLoading ? (
                  <>
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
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

            {/* DIVIDER */}
            <div className="flex items-center gap-4 my-6">

              <div className="flex-1 h-px bg-[#403b4b]" />

              <span className="
                text-[9px] uppercase
                tracking-[2px] text-[#81798e]
              ">
                Or continue with
              </span>

              <div className="flex-1 h-px bg-[#403b4b]" />

            </div>

            {/* DEMO LOGIN */}
            <button
              type="button"
              onClick={handleDemoSignIn}
              disabled={isLoading}
              className="
                w-full h-[49px]
                rounded-lg
                border border-[#50475e]
                bg-[#302c3b]
                hover:bg-[#3b3548]
                hover:border-purple-400/60
                text-[#e5dfed] text-[12px]
                font-medium
                flex items-center justify-center gap-3
                transition-all
                disabled:opacity-50
              "
            >
              <Sparkles
                size={16}
                className="text-purple-300"
              />

              Explore Demo Workspace

              <ArrowRight
                size={14}
                className="text-[#a29caf]"
              />
            </button>

            {/* FOOTER */}
            <div className="
              mt-7 pt-5
              border-t border-[#403b4b]
              text-center
            ">
              <p className="text-[10px] text-[#81798e]">
                Protected workspace · NeuroML Intelligence Hub
              </p>

              <p className="text-[9px] text-[#625c6e] mt-2">
                © 2026 NeuroML. All rights reserved.
              </p>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default Login;

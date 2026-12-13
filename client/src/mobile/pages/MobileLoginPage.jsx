import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from 'lucide-react';
import toast from 'react-hot-toast';
import BrandLogo from '../../components/common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { isSuperAdmin } from '../../utils/adminAuth';

export default function MobileLoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);

  const [email, setEmail] = useState(() => params.get('email') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [registeredBanner, setRegisteredBanner] = useState(
    () => params.get('registered') === 'true'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const emailParam = params.get('email');
    if (emailParam) setEmail(emailParam);
    setRegisteredBanner(params.get('registered') === 'true');
  }, [location.search]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    try {
      setLoading(true);
      const loggedUser = await login(cleanEmail, password);
      if (isSuperAdmin(loggedUser)) {
        toast.success('Welcome to ACE Super Admin Control Centre!');
        navigate('/admin', { replace: true });
        return;
      }
      toast.success('Welcome back to ACE!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid email or password.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] bg-[#FFFDF8] text-[#1B1B1B] flex flex-col overflow-hidden px-5 pt-[calc(env(safe-area-inset-top)+14px)] pb-[calc(env(safe-area-inset-bottom)+24px)]">
      {/* Subtle top-right corner accent matching Welcome screen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-14 -right-12 w-36 h-36 rounded-bl-[88px] bg-[#FF6B00]/12"
      />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between min-h-[48px]">
        <button
          type="button"
          onClick={() => navigate('/mobile/welcome')}
          aria-label="Back"
          className="w-11 h-11 rounded-full bg-white border border-[#E6DFD3] flex items-center justify-center text-[#1B1B1B] shadow-sm active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <BrandLogo variant="horizontal" size="sm" />

        <div className="w-11" />
      </header>

      {/* Main Content */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-sm mx-auto flex-1 flex flex-col justify-center py-5 space-y-5"
      >
        <div className="space-y-1.5">
          <h1 className="font-serif text-[30px] leading-tight font-bold tracking-tight text-[#1B1B1B]">
            Welcome <span className="text-[#9F8566]">back</span>
          </h1>
          <p className="text-sm text-[#5F584F]">
            Sign in to continue your ACE workspace.
          </p>
        </div>

        {registeredBanner && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#EEFBF1] border border-[#BDE9C6] text-xs font-medium text-[#216E32]">
            <CheckCircle2 className="w-4 h-4 text-[#57C76F] shrink-0 mt-0.5" />
            <span>Account created! Sign in with your email and password.</span>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-[#ECE3D5] p-5 space-y-4 shadow-sm">
          <div>
            <label htmlFor="mobile-login-email" className="block text-xs font-bold text-[#4A433B] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#8C8377] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="mobile-login-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                enterKeyHint="next"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-12 pl-10 pr-4 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-base text-[#1B1B1B] placeholder-[#9B9388] focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-[#FF6B00]/15"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="mobile-login-password" className="block text-xs font-bold text-[#4A433B]">
                Password
              </label>
              <Link
                to={`/mobile/forgot-password${email ? `?email=${encodeURIComponent(email.trim())}` : ''}`}
                className="text-xs font-bold text-[#FF6B00] py-1"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#8C8377] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="mobile-login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                enterKeyHint="done"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-12 pl-10 pr-12 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-base text-[#1B1B1B] placeholder-[#9B9388] focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-[#FF6B00]/15"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-[#6E655B]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-[52px] rounded-full bg-[#FF6B00] hover:bg-[#EA6200] text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_10px_24px_rgba(255,107,0,0.28)] disabled:opacity-60 active:scale-[0.98] transition-transform"
          >
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
            {!loading && <ArrowRight className="w-4 h-4 stroke-[2.3]" />}
          </button>
        </form>

        <p className="text-center text-sm text-[#5F584F]">
          New to ACE?{' '}
          <Link to="/mobile/register" className="font-bold text-[#FF6B00]">
            Create New Account
          </Link>
        </p>
      </motion.div>
    </div>
  );
}

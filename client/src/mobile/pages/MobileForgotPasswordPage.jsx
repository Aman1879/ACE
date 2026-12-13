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
  KeyRound,
  Lock,
  Mail,
} from 'lucide-react';
import toast from 'react-hot-toast';
import BrandLogo from '../../components/common/BrandLogo';
import { forgotPassword, resetPasswordWithOtp } from '../../services/authService';

export default function MobileForgotPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);

  const [step, setStep] = useState('request'); // 'request' | 'verify' | 'done'
  const [email, setEmail] = useState(() => params.get('email') || '');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [hintCode, setHintCode] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setInterval(() => setCooldown((c) => (c <= 1 ? 0 : c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handleRequestOtp = async (e) => {
    e?.preventDefault();
    setError('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter your registered email address.');
      return;
    }

    try {
      setLoading(true);
      const res = await forgotPassword({ email: cleanEmail });
      const data = res?.data?.data || {};
      setHintCode(data.sandboxCode ? String(data.sandboxCode) : '');
      setStep('verify');
      setCooldown(45);
      toast.success('Recovery code sent to your email.');
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not send recovery code.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    if (code.trim().length !== 6) {
      setError('Enter the 6-digit recovery code.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      await resetPasswordWithOtp({
        email: email.trim().toLowerCase(),
        code: code.trim(),
        newPassword,
      });
      setStep('done');
      toast.success('Password updated! You can now sign in.');
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid or expired recovery code.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] bg-[#FFFDF8] text-[#1B1B1B] flex flex-col overflow-hidden px-5 pt-[calc(env(safe-area-inset-top)+14px)] pb-[calc(env(safe-area-inset-bottom)+24px)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-14 -right-12 w-36 h-36 rounded-bl-[88px] bg-[#FF6B00]/12"
      />

      <header className="relative z-10 flex items-center justify-between min-h-[48px]">
        <button
          type="button"
          onClick={() => (step === 'verify' ? setStep('request') : navigate('/mobile/login'))}
          aria-label="Back"
          className="w-11 h-11 rounded-full bg-white border border-[#E6DFD3] flex items-center justify-center text-[#1B1B1B] shadow-sm active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <BrandLogo variant="horizontal" size="sm" />

        <div className="w-11" />
      </header>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="relative z-10 w-full max-w-sm mx-auto flex-1 flex flex-col justify-center py-6 space-y-5"
      >
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF1E6] text-[#FF6B00] text-xs font-bold mb-1">
            <KeyRound className="w-3.5 h-3.5" />
            <span>Account Recovery</span>
          </div>
          <h1 className="font-serif text-[28px] leading-tight font-bold text-[#1B1B1B]">
            {step === 'done' ? (
              <>
                Password <span className="text-[#57C76F]">updated</span>
              </>
            ) : (
              <>
                Reset your <span className="text-[#9F8566]">password</span>
              </>
            )}
          </h1>
          <p className="text-sm text-[#5F584F]">
            {step === 'request'
              ? 'We will send a 6-digit recovery code to your email.'
              : step === 'verify'
              ? `Enter the 6-digit code sent to ${email}.`
              : 'Your new password is saved. Return to Sign In.'}
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {step === 'request' && (
          <form onSubmit={handleRequestOtp} className="bg-white rounded-3xl border border-[#ECE3D5] p-5 space-y-4 shadow-sm">
            <div>
              <label htmlFor="mobile-forgot-email" className="block text-xs font-bold text-[#4A433B] mb-1.5">
                Registered Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#8C8377] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="mobile-forgot-email"
                  type="email"
                  inputMode="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-12 pl-10 pr-4 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-base text-[#1B1B1B] focus:outline-none focus:border-[#FF6B00]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-[52px] rounded-full bg-[#FF6B00] text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_10px_24px_rgba(255,107,0,0.28)] disabled:opacity-60 active:scale-[0.98] transition-transform"
            >
              <span>{loading ? 'Sending...' : 'Send Recovery Code'}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        )}

        {step === 'verify' && (
          <form onSubmit={handleReset} className="bg-white rounded-3xl border border-[#ECE3D5] p-5 space-y-4 shadow-sm">
            {hintCode && (
              <div className="px-3.5 py-2 rounded-xl bg-[#FFF1E6] text-xs font-mono font-bold text-[#9C4200]">
                Dev code: {hintCode}
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="mobile-forgot-code" className="block text-xs font-bold text-[#4A433B]">
                  6-Digit Code
                </label>
                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={handleRequestOtp}
                  className="text-xs font-bold text-[#FF6B00] disabled:opacity-50"
                >
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Code'}
                </button>
              </div>
              <input
                id="mobile-forgot-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                placeholder="123456"
                className="w-full h-12 px-4 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-base text-center font-mono tracking-[0.25em] text-[#1B1B1B] focus:outline-none focus:border-[#FF6B00]"
              />
            </div>

            <div>
              <label htmlFor="mobile-forgot-pass" className="block text-xs font-bold text-[#4A433B] mb-1.5">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8C8377] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="mobile-forgot-pass"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full h-12 pl-10 pr-12 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-base text-[#1B1B1B] focus:outline-none focus:border-[#FF6B00]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-[#6E655B]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="mobile-forgot-confirm" className="block text-xs font-bold text-[#4A433B] mb-1.5">
                Confirm New Password
              </label>
              <input
                id="mobile-forgot-confirm"
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full h-12 px-4 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-base text-[#1B1B1B] focus:outline-none focus:border-[#FF6B00]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-[52px] rounded-full bg-[#FF6B00] text-white font-bold text-[15px] shadow-[0_10px_24px_rgba(255,107,0,0.28)] disabled:opacity-60 active:scale-[0.98] transition-transform"
            >
              {loading ? 'Updating...' : 'Save New Password'}
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="bg-white rounded-3xl border border-[#ECE3D5] p-6 text-center space-y-4 shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-[#EEFBF1] mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7 text-[#57C76F]" />
            </div>
            <p className="text-sm text-[#4A433B]">
              You can now sign in to ACE with your new password.
            </p>
            <Link
              to={`/mobile/login?email=${encodeURIComponent(email.trim())}`}
              className="w-full h-[52px] rounded-full bg-[#FF6B00] text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_10px_24px_rgba(255,107,0,0.28)]"
            >
              <span>Continue to Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </motion.div>
    </div>
  );
}

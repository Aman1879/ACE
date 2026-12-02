import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  RotateCcw,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  forgotPassword,
  resetPasswordWithOtp,
} from '../../services/authService';

export default function ForgotPasswordModal({
  isOpen,
  onClose,
  initialEmail = '',
  onSuccessEmail,
}) {
  const [step, setStep] = useState('request'); // 'request' | 'verify' | 'done'
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [localHintCode, setLocalHintCode] = useState('');

  useEffect(() => {
    if (isOpen) {
      setEmail(initialEmail || '');
      setStep('request');
      setCode('');
      setNewPassword('');
      setConfirmPassword('');
      setError('');
      setLocalHintCode('');
      setCooldown(0);
    }
  }, [isOpen, initialEmail]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (!isOpen) return null;

  const handleRequestCode = async (e) => {
    if (e) e.preventDefault();
    setError('');
    const normalized = email.trim().toLowerCase();
    if (!normalized) {
      setError('Please enter your registered email address.');
      return;
    }

    try {
      setLoading(true);
      const res = await forgotPassword({ email: normalized });
      const data = res?.data?.data || {};
      if (data.sandboxCode) {
        setLocalHintCode(String(data.sandboxCode));
      } else {
        setLocalHintCode('');
      }
      setStep('verify');
      setCooldown(45);
      toast.success('If this email is registered, a recovery code has been sent.');
    } catch (err) {
      const msg =
        err.response?.data?.message || 'Unable to send recovery code right now.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (code.trim().length !== 6) {
      setError('Please enter the 6-digit recovery code.');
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
      toast.success('Password reset successfully!');
      if (onSuccessEmail) {
        onSuccessEmail(email.trim().toLowerCase());
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        'Invalid or expired recovery code. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-[#120F0C]/65 backdrop-blur-sm"
      />

      {/* Dialog Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.25 }}
        className="relative z-10 w-full max-w-md rounded-3xl bg-[#FFFEFC] border border-[#E6DFD3] shadow-2xl p-6 sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close password recovery"
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] flex items-center justify-center text-[#645D54] hover:text-[#171310] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFF1E6] border border-[#FFD9B3] text-[10px] font-extrabold uppercase tracking-wider text-[#FF6B00] mb-3">
            <KeyRound className="w-3 h-3" />
            <span>Account Recovery</span>
          </div>
          <h2 className="font-serif text-2xl font-semibold text-[#171310]">
            {step === 'request' && 'Forgot your password?'}
            {step === 'verify' && 'Enter recovery code'}
            {step === 'done' && 'Password updated'}
          </h2>
          <p className="text-xs sm:text-sm text-[#645D54] mt-1 leading-relaxed">
            {step === 'request' &&
              'Enter your registered ACE email and we will send a 6-digit recovery code and reset link.'}
            {step === 'verify' &&
              `Enter the 6-digit code sent to ${email} along with your new password.`}
            {step === 'done' &&
              'Your account password has been updated securely. You can sign in right away.'}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {step === 'request' && (
          <form onSubmit={handleRequestCode} className="space-y-4">
            <div>
              <label className="label">Registered Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@college.edu"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full !py-3 text-sm font-semibold group"
            >
              <span>{loading ? 'Sending Code...' : 'Send Recovery Code'}</span>
              {!loading && (
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              )}
            </button>
          </form>
        )}

        {step === 'verify' && (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            {localHintCode && (
              <div className="p-3 rounded-xl bg-[#FAF3E8] border border-[#E1C29B] flex items-center justify-between gap-2 text-xs">
                <span className="text-[#5C544B] font-medium">
                  Recovery Code:{' '}
                  <strong className="font-mono text-[#171310] tracking-wider">
                    {localHintCode}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => setCode(localHintCode)}
                  className="px-2.5 py-1 rounded-lg bg-[#171310] text-[#FAF7F2] font-bold text-[11px] hover:bg-[#2B231C] cursor-pointer"
                >
                  Auto-fill
                </button>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="label !mb-0">6-Digit Code</label>
                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={() => handleRequestCode()}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF6B00] disabled:text-[#8E857B] hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
                </button>
              </div>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                }
                placeholder="123456"
                className="input-field font-mono tracking-[0.28em] text-center font-bold text-base"
              />
            </div>

            <div>
              <label className="label">New Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="input-field pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#1B1B1B]"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="label">Confirm New Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setStep('request');
                }}
                className="px-4 py-3 rounded-xl border border-[#DCD2C3] text-xs font-bold text-[#5C544B] hover:border-[#9F8566] cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex-1 !py-3 text-sm font-semibold"
              >
                {loading ? 'Updating Password...' : 'Reset Password'}
              </button>
            </div>
          </form>
        )}

        {step === 'done' && (
          <div className="space-y-5">
            <div className="p-4 rounded-2xl bg-[#F3FBF3] border border-[#57C76F]/40 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#57C76F] shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-900 leading-relaxed">
                Password updated for{' '}
                <strong className="font-bold">{email}</strong>. Sign in below to
                continue.
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="btn-primary w-full !py-3 text-sm font-semibold"
            >
              Return to Sign In
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}

import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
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
} from 'lucide-react';
import toast from 'react-hot-toast';
import BrandLogo from '../../components/common/BrandLogo';
import { EASE_PREMIUM } from '../../components/common/MotionPrimitives';
import { resetPasswordWithToken } from '../../services/authService';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      await resetPasswordWithToken(token, { newPassword });
      setDone(true);
      toast.success('Password updated! You can now sign in.');
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        'This reset link is invalid or has expired.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] bg-studio-grid flex flex-col justify-between p-5 sm:p-10">
      <div className="max-w-md mx-auto w-full flex items-center justify-between">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#645D54] hover:text-[#1C1814] px-3 py-1.5 rounded-full bg-white border border-[#E6DFD3] shadow-sm transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Sign In</span>
        </Link>
        <BrandLogo size="sm" variant="horizontal" theme="light" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE_PREMIUM }}
        className="w-full max-w-md mx-auto my-8 bg-[#FFFEFC] rounded-3xl border border-[#E6DFD3] shadow-studio p-7 sm:p-10 space-y-6"
      >
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFF1E6] border border-[#FFD9B3] text-[10px] font-extrabold text-[#FF6B00] uppercase tracking-wider mb-3">
            <KeyRound className="w-3 h-3" />
            <span>Password Reset</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#1C1814] tracking-tight">
            {done ? 'Password Reset Complete' : 'Set a new password'}
          </h1>
          <p className="text-sm text-[#645D54] mt-1.5">
            {done
              ? 'Your ACE account password has been saved securely.'
              : 'Choose a strong password for your ACE workspace.'}
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {done ? (
          <div className="space-y-5">
            <div className="p-4 rounded-2xl bg-[#F3FBF3] border border-[#57C76F]/40 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#57C76F] shrink-0 mt-0.5" />
              <p className="text-xs text-emerald-900 leading-relaxed">
                You can now return to the sign-in screen and enter your studio
                with your updated password.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/login', { replace: true })}
              className="btn-primary w-full !py-3.5 text-sm font-semibold group"
            >
              <span>Continue to Sign In</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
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

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full !py-3.5 text-sm font-semibold group"
            >
              <span>{loading ? 'Updating Password...' : 'Save New Password'}</span>
              {!loading && (
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              )}
            </button>
          </form>
        )}
      </motion.div>

      <div className="text-center text-[11px] text-gray-400">
        ACE – Academic &amp; Career Engine
      </div>
    </div>
  );
}

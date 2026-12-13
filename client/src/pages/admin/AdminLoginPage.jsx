import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { isAdminRole } from '../../utils/adminAuth';
import BrandLogo from '../../components/common/BrandLogo';

export default function AdminLoginPage() {
  const { user, isAuthenticated, loading, adminLogin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!loading && isAuthenticated && isAdminRole(user?.role)) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email.trim() || !password) {
      setErrorMsg('Enter your administrator email and password.');
      return;
    }

    try {
      setSubmitting(true);
      const adminUser = await adminLogin(email.trim(), password);
      toast.success(`Welcome, ${adminUser?.name || 'Super Admin'}`);
      navigate('/admin', { replace: true });
    } catch (err) {
      const msg =
        err.response?.data?.message || 'Unable to verify administrator credentials.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#FFFDF8] flex flex-col justify-center px-4 py-10 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -right-24 w-80 h-80 rounded-full bg-[#FF6B00]/12 blur-[100px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#57C76F]/12 blur-[100px]"
      />

      <div className="max-w-md w-full mx-auto relative z-10 space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5F584F] hover:text-[#1B1B1B]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to ACE
          </Link>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1B1B1B] text-[#FFFDF8] text-[10px] font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3 h-3 text-[#57C76F]" />
            Restricted Access
          </span>
        </div>

        <div className="bg-white border border-[#E6DFD3] rounded-3xl p-6 sm:p-8 shadow-[0_24px_60px_rgba(27,27,27,0.08)]">
          <div className="flex items-center gap-3 pb-5 border-b border-[#EFEAE2]">
            <BrandLogo size="md" />
            <div>
              <h1 className="font-serif text-2xl font-bold text-[#1B1B1B] leading-tight">
                ACE Super Admin
              </h1>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Central Control Centre &amp; Push Dispatch Portal
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 mt-6">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {errorMsg}
              </div>
            )}

            <div>
              <label htmlFor="admin-email" className="label text-xs font-bold text-[#1B1B1B]">
                Administrator Email
              </label>
              <div className="relative mt-1">
                <Mail className="w-4 h-4 text-[#9B9388] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="superadmin@acecareer.in"
                  className="input-field pl-10 bg-[#FFFDF8]"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="label text-xs font-bold text-[#1B1B1B]">
                Password
              </label>
              <div className="relative mt-1">
                <Lock className="w-4 h-4 text-[#9B9388] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="input-field pl-10 pr-10 bg-[#FFFDF8]"
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#1B1B1B]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl bg-[#FF6B00] hover:bg-[#E86100] text-white font-bold text-sm shadow-[0_10px_24px_rgba(255,107,0,0.28)] transition-all disabled:opacity-60"
            >
              {submitting ? 'Verifying Credentials...' : 'Sign In to Control Centre'}
            </button>
          </form>

          <p className="text-[11px] text-[#6B7280] text-center mt-5">
            Admin sign-in actions are recorded in immutable security audit logs.
          </p>
        </div>
      </div>
    </div>
  );
}

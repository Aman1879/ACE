import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  RotateCcw,
  School,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import BrandLogo from '../common/BrandLogo';
import SearchableSelect from '../common/SearchableSelect';
import { useAuth } from '../../context/AuthContext';
import { useAuthModal } from '../../context/AuthModalContext';
import {
  forgotPassword,
  resetPasswordWithOtp,
  sendVerificationCode,
  verifyEmailCode,
} from '../../services/authService';
import {
  ALL_INDIA_COLLEGES,
  GRADUATION_YEARS,
  INDIAN_SCHOOLS,
  INDIAN_STATES_AND_UTS,
  MAJOR_INDIAN_CITIES,
  SCHOOL_BOARDS,
  SCHOOL_GRADES,
} from '../../data/indianInstitutions';

export default function AuthOverlayModal() {
  const { open, mode, email: initialEmail, registeredBanner, redirectTo, closeAuthModal, switchAuthMode } =
    useAuthModal();
  const { login, register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Shared UI states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Forgot password state
  const [forgotStep, setForgotStep] = useState('request'); // 'request' | 'verify' | 'done'
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [forgotCooldown, setForgotCooldown] = useState(0);
  const [forgotHintCode, setForgotHintCode] = useState('');

  // Register form state
  const [regStep, setRegStep] = useState(1);
  const [studentTrack, setStudentTrack] = useState('college');
  const [regData, setRegData] = useState({
    name: '',
    email: '',
    college: '',
    schoolName: '',
    state: '',
    city: '',
    grade: '3',
    board: 'CBSE',
    degree: 'B.Tech',
    branch: 'Computer Science and Engineering',
    graduationYear: '2027',
    password: '',
    confirmPassword: '',
  });
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [verificationToken, setVerificationToken] = useState('');
  const [regHintCode, setRegHintCode] = useState('');
  const [regCooldown, setRegCooldown] = useState(0);

  // Close automatically if authenticated while overlay was open
  useEffect(() => {
    if (open && isAuthenticated) {
      closeAuthModal();
    }
  }, [open, isAuthenticated, closeAuthModal]);

  // Reset error & sync email when switching modes or opening
  useEffect(() => {
    if (!open) return;
    setError('');
    setShowPassword(false);
    if (mode === 'login') {
      if (initialEmail) setLoginEmail(initialEmail);
    } else if (mode === 'forgot') {
      setForgotEmail(initialEmail || loginEmail || '');
      setForgotStep('request');
      setForgotCode('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');
      setForgotHintCode('');
    } else if (mode === 'register') {
      setRegStep(1);
      if (initialEmail) {
        setRegData((prev) => ({ ...prev, email: initialEmail }));
      }
    }
  }, [open, mode, initialEmail]);

  // Escape key & body scroll lock
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  // Cooldown timers
  useEffect(() => {
    if (forgotCooldown <= 0) return;
    const t = setTimeout(() => setForgotCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [forgotCooldown]);

  useEffect(() => {
    if (regCooldown <= 0) return;
    const t = setTimeout(() => setRegCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [regCooldown]);

  const handleClose = () => {
    closeAuthModal();
    if (location.pathname === '/login' || location.pathname === '/register') {
      navigate('/', { replace: true });
    }
  };

  // ─── LOGIN HANDLERS ──────────────────────────────────────────────────────────
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!loginEmail.trim() || !loginPassword) {
      setError('Please enter both your email and password.');
      return;
    }

    try {
      setLoading(true);
      const loggedUser = await login(loginEmail.trim(), loginPassword);
      const isSchoolUser = String(
        loggedUser?.studentType || loggedUser?.profile?.studentType || ''
      )
        .toLowerCase()
        .includes('school');
      toast.success('Welcome back to ACE!');
      closeAuthModal();
      const defaultPath = isSchoolUser
        ? '/dashboard/school-practice?mode=problems'
        : registeredBanner
        ? '/onboarding'
        : '/dashboard';
      const target = redirectTo || defaultPath;
      navigate(target, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid email or password.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const fillDemoStudent = () => {
    setError('');
    setLoginEmail('aman.kumar@iitd.ac.in');
    setLoginPassword('Password123!');
    toast.success('Demo credentials filled! Click Sign In.');
  };

  // ─── FORGOT PASSWORD HANDLERS ────────────────────────────────────────────────
  const handleRequestRecovery = async (e) => {
    if (e) e.preventDefault();
    setError('');
    const normalized = forgotEmail.trim().toLowerCase();
    if (!normalized) {
      setError('Please enter your registered email address.');
      return;
    }

    try {
      setLoading(true);
      const res = await forgotPassword({ email: normalized });
      const data = res?.data?.data || {};
      setForgotHintCode(data.sandboxCode ? String(data.sandboxCode) : '');
      setForgotStep('verify');
      setForgotCooldown(45);
      toast.success('If an account exists, a recovery code has been sent.');
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not send recovery code.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyReset = async (e) => {
    e.preventDefault();
    setError('');
    if (forgotCode.trim().length !== 6) {
      setError('Please enter the 6-digit recovery code.');
      return;
    }
    if (forgotNewPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      await resetPasswordWithOtp({
        email: forgotEmail.trim().toLowerCase(),
        code: forgotCode.trim(),
        newPassword: forgotNewPassword,
      });
      setForgotStep('done');
      toast.success('Password updated! You can now sign in.');
    } catch (err) {
      const msg =
        err.response?.data?.message || 'Invalid or expired recovery code.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // ─── REGISTER HANDLERS ───────────────────────────────────────────────────────
  const isSchool = studentTrack === 'school';

  const handleRegEmailChange = (val) => {
    setRegData((prev) => ({ ...prev, email: val }));
    if (emailVerified || otpSent) {
      setEmailVerified(false);
      setVerificationToken('');
      setOtpSent(false);
      setOtpCode('');
      setRegHintCode('');
    }
  };

  const handleSendRegOtp = async () => {
    setError('');
    const emailTrim = regData.email.trim();
    if (!emailTrim || !/^\S+@\S+\.\S+$/.test(emailTrim)) {
      setError('Please enter a valid email address first.');
      return;
    }

    try {
      setOtpSending(true);
      const res = await sendVerificationCode({
        email: emailTrim,
        name: regData.name.trim(),
      });
      const data = res.data?.data || {};
      setOtpSent(true);
      setEmailVerified(false);
      setVerificationToken('');
      setRegCooldown(30);
      setRegHintCode(data.sandboxCode ? String(data.sandboxCode) : '');
      toast.success(res.data?.message || `Verification code sent to ${emailTrim}`);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to send verification code.';
      setError(msg);
      toast.error(msg);
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyRegOtp = async () => {
    setError('');
    if (otpCode.trim().length !== 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    try {
      setOtpVerifying(true);
      const res = await verifyEmailCode({
        email: regData.email.trim(),
        code: otpCode.trim(),
      });
      const token = res.data?.data?.verificationToken;
      if (token) {
        setEmailVerified(true);
        setVerificationToken(token);
        toast.success('Email verified!');
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Verification code is invalid or expired.';
      setError(msg);
      toast.error(msg);
    } finally {
      setOtpVerifying(false);
    }
  };

  const handleNextRegStep = () => {
    setError('');
    if (!regData.name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!regData.email.trim() || !/^\S+@\S+\.\S+$/.test(regData.email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!emailVerified || !verificationToken) {
      setError('Please verify your email with the 6-digit code first.');
      return;
    }
    if (isSchool && !regData.schoolName.trim()) {
      setError('Please select or enter your school name.');
      return;
    }
    if (!isSchool && !regData.college.trim()) {
      setError('Please select or enter your college name.');
      return;
    }
    if (!regData.state.trim() || !regData.city.trim()) {
      setError('Please select your state and city.');
      return;
    }
    setRegStep(2);
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (isSchool && !SCHOOL_GRADES.includes(String(regData.grade))) {
      setError('Please select a class between Class 3 and Class 10.');
      return;
    }
    if (regData.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (regData.password !== regData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      await register({
        name: regData.name.trim(),
        email: regData.email.trim(),
        password: regData.password,
        verificationToken,
        studentType: isSchool ? 'school' : 'college',
        college: isSchool ? regData.schoolName.trim() : regData.college.trim(),
        schoolName: isSchool ? regData.schoolName.trim() : '',
        grade: isSchool ? String(regData.grade) : '',
        board: isSchool ? regData.board : '',
        state: regData.state.trim(),
        city: regData.city.trim(),
        degree: isSchool ? `Class ${regData.grade}` : regData.degree,
        branch: isSchool ? regData.board : regData.branch,
        graduationYear: isSchool ? undefined : regData.graduationYear,
      });

      toast.success('Account created! Sign in to launch your studio.');
      setLoginEmail(regData.email.trim());
      setLoginPassword('');
      switchAuthMode('login', {
        email: regData.email.trim(),
        registeredBanner: true,
      });
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          {/* Soft Frosted Blurred Page Backdrop (Matching Reference Image) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleClose}
            className="fixed inset-0 bg-[#FAF7F2]/70 backdrop-blur-md"
          />

          {/* Centered Clean White Overlay Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={`relative z-10 w-full my-auto ${
              mode === 'register' ? 'max-w-[460px]' : 'max-w-[390px]'
            }`}
          >
            {/* Floating × Close Button beside top-right like reference screenshot */}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close"
              className="absolute top-3 right-3 sm:-top-1 sm:-right-10 z-20 w-8 h-8 rounded-full flex items-center justify-center text-[#5C544B] hover:text-[#171310] hover:bg-black/5 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5 stroke-[1.75]" />
            </button>

            <div className="bg-white rounded-2xl border border-[#EAE3D7] shadow-[0_24px_70px_-14px_rgba(23,19,16,0.22)] px-6 sm:px-8 py-7 sm:py-8 max-h-[88vh] overflow-y-auto">
              {/* Centered Brand Lockup at Top (Just like LeetCode centered logo lockup) */}
              <div className="flex flex-col items-center mb-6">
                <BrandLogo variant="lockup" theme="light" size="md" />
              </div>

              {/* Status Alerts */}
              {registeredBanner && mode === 'login' && (
                <div className="mb-4 p-3 rounded-xl bg-[#F3FBF3] border border-[#57C76F]/40 text-emerald-900 text-xs font-medium flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#57C76F] shrink-0 mt-0.5" />
                  <span>Account created! Enter your password below to enter ACE.</span>
                </div>
              )}

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* ══════════════════ MODE 1: SIGN IN ══════════════════ */}
              {mode === 'login' && (
                <div>
                  <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                    <div>
                      <input
                        type="email"
                        required
                        autoFocus
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="E-mail address"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCD5CA] text-sm text-[#171310] placeholder:text-[#9A9187] focus:outline-none focus:border-[#171310] transition-colors bg-white"
                      />
                    </div>

                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Password"
                        className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-[#DCD5CA] text-sm text-[#171310] placeholder:text-[#9A9187] focus:outline-none focus:border-[#171310] transition-colors bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8E857B] hover:text-[#171310] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 rounded-lg bg-[#171310] hover:bg-[#2C241D] text-white text-sm font-semibold transition-all shadow-sm cursor-pointer disabled:opacity-60"
                    >
                      {loading ? 'Signing In...' : 'Sign In'}
                    </button>
                  </form>

                  <p className="text-[11px] text-center text-[#8E857B] mt-4 leading-relaxed">
                    By continuing, you agree to our{' '}
                    <span className="text-[#4F6D7A] font-medium">Terms</span> &amp;{' '}
                    <span className="text-[#4F6D7A] font-medium">Privacy Policy</span>.
                  </p>

                  {/* Bottom Split Action Links (Exact reference layout) */}
                  <div className="flex items-center justify-between text-xs mt-5 pt-1">
                    <button
                      type="button"
                      onClick={() => switchAuthMode('forgot', { email: loginEmail })}
                      className="text-[#5C544B] hover:text-[#171310] font-medium transition-colors cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                    <button
                      type="button"
                      onClick={() => switchAuthMode('register', { email: loginEmail })}
                      className="text-[#5C544B] hover:text-[#FF6B00] font-semibold transition-colors cursor-pointer"
                    >
                      Sign Up
                    </button>
                  </div>

                  {/* Subtle Demo Preview Fill */}
                  <div className="mt-5 pt-4 border-t border-[#EFECE6] text-center">
                    <button
                      type="button"
                      onClick={fillDemoStudent}
                      className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#8A6E4E] hover:text-[#171310] transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#9F8566]" />
                      <span>Use Demo Student Account</span>
                    </button>
                  </div>
                </div>
              )}

              {/* ══════════════════ MODE 2: FORGOT PASSWORD ══════════════════ */}
              {mode === 'forgot' && (
                <div className="space-y-4">
                  <div className="text-center">
                    <h3 className="text-base font-bold text-[#171310]">
                      {forgotStep === 'request' && 'Reset your password'}
                      {forgotStep === 'verify' && 'Enter recovery code'}
                      {forgotStep === 'done' && 'Password updated'}
                    </h3>
                    <p className="text-xs text-[#6E655B] mt-1">
                      {forgotStep === 'request' &&
                        'Enter your email to receive a 6-digit recovery code and reset link.'}
                      {forgotStep === 'verify' &&
                        `Enter the 6-digit code sent to ${forgotEmail}.`}
                      {forgotStep === 'done' &&
                        'Your new password has been saved securely.'}
                    </p>
                  </div>

                  {forgotStep === 'request' && (
                    <form onSubmit={handleRequestRecovery} className="space-y-3.5">
                      <input
                        type="email"
                        required
                        autoFocus
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="Registered e-mail address"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCD5CA] text-sm text-[#171310] placeholder:text-[#9A9187] focus:outline-none focus:border-[#171310]"
                      />
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-2.5 rounded-lg bg-[#171310] hover:bg-[#2C241D] text-white text-sm font-semibold transition-all cursor-pointer disabled:opacity-60"
                      >
                        {loading ? 'Sending...' : 'Send Recovery Code'}
                      </button>
                    </form>
                  )}

                  {forgotStep === 'verify' && (
                    <form onSubmit={handleVerifyReset} className="space-y-3">
                      {forgotHintCode && (
                        <div className="p-2.5 rounded-lg bg-[#FAF3E8] border border-[#E1C29B] flex items-center justify-between text-xs">
                          <span>
                            Code:{' '}
                            <strong className="font-mono">{forgotHintCode}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => setForgotCode(forgotHintCode)}
                            className="px-2 py-0.5 rounded bg-[#171310] text-white text-[11px] font-bold cursor-pointer"
                          >
                            Fill
                          </button>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[#5C544B]">6-Digit Code</span>
                        <button
                          type="button"
                          disabled={forgotCooldown > 0 || loading}
                          onClick={() => handleRequestRecovery()}
                          className="inline-flex items-center gap-1 font-bold text-[#FF6B00] disabled:text-[#8E857B] cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          {forgotCooldown > 0 ? `${forgotCooldown}s` : 'Resend'}
                        </button>
                      </div>

                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={forgotCode}
                        onChange={(e) =>
                          setForgotCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                        }
                        placeholder="6-digit code"
                        className="w-full px-3.5 py-2 rounded-lg border border-[#DCD5CA] text-center font-mono font-bold tracking-[0.25em] text-sm focus:outline-none focus:border-[#171310]"
                      />

                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={forgotNewPassword}
                        onChange={(e) => setForgotNewPassword(e.target.value)}
                        placeholder="New password (min 6 chars)"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCD5CA] text-sm focus:outline-none focus:border-[#171310]"
                      />

                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={forgotConfirmPassword}
                        onChange={(e) => setForgotConfirmPassword(e.target.value)}
                        placeholder="Confirm new password"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCD5CA] text-sm focus:outline-none focus:border-[#171310]"
                      />

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-2.5 rounded-lg bg-[#171310] hover:bg-[#2C241D] text-white text-sm font-semibold transition-all cursor-pointer disabled:opacity-60"
                      >
                        {loading ? 'Updating...' : 'Reset Password'}
                      </button>
                    </form>
                  )}

                  {forgotStep === 'done' && (
                    <button
                      type="button"
                      onClick={() => switchAuthMode('login', { email: forgotEmail })}
                      className="w-full py-2.5 rounded-lg bg-[#171310] hover:bg-[#2C241D] text-white text-sm font-semibold cursor-pointer"
                    >
                      Back to Sign In
                    </button>
                  )}

                  <div className="pt-2 text-center">
                    <button
                      type="button"
                      onClick={() => switchAuthMode('login', { email: forgotEmail })}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#5C544B] hover:text-[#171310] cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Return to Sign In</span>
                    </button>
                  </div>
                </div>
              )}

              {/* ══════════════════ MODE 3: SIGN UP ══════════════════ */}
              {mode === 'register' && (
                <div>
                  <div className="text-center mb-4">
                    <h3 className="text-base font-bold text-[#171310]">
                      Create your ACE account
                    </h3>
                    <p className="text-[11px] text-[#7A7168] mt-0.5">
                      Step {regStep} of 2 · Free Student Workspace
                    </p>
                  </div>

                  {/* College / School Track Switcher */}
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] mb-4">
                    {[
                      { id: 'college', label: 'College Student', icon: GraduationCap },
                      { id: 'school', label: 'School Student', icon: School },
                    ].map((t) => {
                      const Icon = t.icon;
                      const active = studentTrack === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setStudentTrack(t.id);
                            setError('');
                          }}
                          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            active
                              ? 'bg-[#171310] text-white shadow-sm'
                              : 'text-[#645D54] hover:text-[#171310]'
                          }`}
                        >
                          <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#FF6B00]' : ''}`} />
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {regStep === 1 ? (
                    <div className="space-y-3">
                      <div className="relative">
                        <User className="w-4 h-4 text-[#9A9187] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={regData.name}
                          onChange={(e) => setRegData((p) => ({ ...p, name: e.target.value }))}
                          placeholder="Full Name"
                          className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-[#DCD5CA] text-sm focus:outline-none focus:border-[#171310]"
                        />
                      </div>

                      {/* Email + Inline OTP Trigger */}
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Mail className="w-4 h-4 text-[#9A9187] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="email"
                            value={regData.email}
                            onChange={(e) => handleRegEmailChange(e.target.value)}
                            placeholder="E-mail address"
                            className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#DCD5CA] text-sm focus:outline-none focus:border-[#171310]"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={otpSending || emailVerified || regCooldown > 0}
                          onClick={handleSendRegOtp}
                          className={`px-3 py-2 rounded-lg text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                            emailVerified
                              ? 'bg-[#F3FBF3] text-[#3D9E52] border border-[#57C76F]/40'
                              : 'bg-[#171310] text-white hover:bg-[#2B221B] disabled:opacity-60'
                          }`}
                        >
                          {emailVerified
                            ? 'Verified ✓'
                            : otpSending
                            ? 'Sending...'
                            : regCooldown > 0
                            ? `${regCooldown}s`
                            : 'Verify'}
                        </button>
                      </div>

                      {otpSent && !emailVerified && (
                        <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] space-y-2">
                          {regHintCode && (
                            <div className="flex items-center justify-between text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-[#E1C29B]">
                              <span>
                                Code: <strong className="font-mono">{regHintCode}</strong>
                              </span>
                              <button
                                type="button"
                                onClick={() => setOtpCode(regHintCode)}
                                className="font-bold text-[#FF6B00] cursor-pointer"
                              >
                                Fill
                              </button>
                            </div>
                          )}
                          <div className="flex gap-2">
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              value={otpCode}
                              onChange={(e) =>
                                setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                              }
                              placeholder="Enter 6-digit code"
                              className="flex-1 px-3 py-2 rounded-lg border border-[#DCD5CA] bg-white text-center font-mono font-bold tracking-[0.2em] text-xs focus:outline-none focus:border-[#171310]"
                            />
                            <button
                              type="button"
                              disabled={otpVerifying}
                              onClick={handleVerifyRegOtp}
                              className="px-3.5 py-2 rounded-lg bg-[#FF6B00] hover:bg-[#e56100] text-white text-xs font-bold cursor-pointer"
                            >
                              {otpVerifying ? '...' : 'Confirm'}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* College / School */}
                      <div>
                        <SearchableSelect
                          value={isSchool ? regData.schoolName : regData.college}
                          onChange={(val) =>
                            setRegData((p) =>
                              isSchool ? { ...p, schoolName: val } : { ...p, college: val }
                            )
                          }
                          options={isSchool ? INDIAN_SCHOOLS : ALL_INDIA_COLLEGES}
                          placeholder={isSchool ? 'Select or type School name' : 'Select or type College / University'}
                          allowCustom
                        />
                      </div>

                      {/* State & City */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <SearchableSelect
                          value={regData.state}
                          onChange={(val) => setRegData((p) => ({ ...p, state: val }))}
                          options={INDIAN_STATES_AND_UTS}
                          placeholder="State"
                          allowCustom
                        />
                        <SearchableSelect
                          value={regData.city}
                          onChange={(val) => setRegData((p) => ({ ...p, city: val }))}
                          options={MAJOR_INDIAN_CITIES}
                          placeholder="City"
                          allowCustom
                        />
                      </div>

                      <button
                        type="button"
                        onClick={handleNextRegStep}
                        className="w-full py-2.5 rounded-lg bg-[#171310] hover:bg-[#2C241D] text-white text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>Continue</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleRegisterSubmit} className="space-y-3">
                      {isSchool ? (
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="text-[11px] font-semibold text-[#5C544B] block mb-1">
                              Class / Grade
                            </label>
                            <select
                              value={regData.grade}
                              onChange={(e) => setRegData((p) => ({ ...p, grade: e.target.value }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-[#DCD5CA] text-sm bg-white focus:outline-none focus:border-[#171310]"
                            >
                              {SCHOOL_GRADES.map((g) => (
                                <option key={g} value={g}>
                                  Class {g}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="text-[11px] font-semibold text-[#5C544B] block mb-1">
                              Board
                            </label>
                            <select
                              value={regData.board}
                              onChange={(e) => setRegData((p) => ({ ...p, board: e.target.value }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-[#DCD5CA] text-sm bg-white focus:outline-none focus:border-[#171310]"
                            >
                              {SCHOOL_BOARDS.map((b) => (
                                <option key={b} value={b}>
                                  {b}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="grid grid-cols-2 gap-2.5">
                            <div>
                              <label className="text-[11px] font-semibold text-[#5C544B] block mb-1">
                                Degree
                              </label>
                              <input
                                type="text"
                                value={regData.degree}
                                onChange={(e) => setRegData((p) => ({ ...p, degree: e.target.value }))}
                                placeholder="e.g. B.Tech"
                                className="w-full px-3 py-2 rounded-lg border border-[#DCD5CA] text-sm focus:outline-none focus:border-[#171310]"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-semibold text-[#5C544B] block mb-1">
                                Batch Year
                              </label>
                              <select
                                value={regData.graduationYear}
                                onChange={(e) =>
                                  setRegData((p) => ({ ...p, graduationYear: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-lg border border-[#DCD5CA] text-sm bg-white focus:outline-none focus:border-[#171310]"
                              >
                                {GRADUATION_YEARS.map((y) => (
                                  <option key={y} value={y}>
                                    {y}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                          <div>
                            <label className="text-[11px] font-semibold text-[#5C544B] block mb-1">
                              Branch / Major
                            </label>
                            <input
                              type="text"
                              value={regData.branch}
                              onChange={(e) => setRegData((p) => ({ ...p, branch: e.target.value }))}
                              placeholder="Computer Science and Engineering"
                              className="w-full px-3 py-2 rounded-lg border border-[#DCD5CA] text-sm focus:outline-none focus:border-[#171310]"
                            />
                          </div>
                        </>
                      )}

                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#9A9187] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={regData.password}
                          onChange={(e) => setRegData((p) => ({ ...p, password: e.target.value }))}
                          placeholder="Create password (min 6 characters)"
                          className="w-full pl-9 pr-10 py-2.5 rounded-lg border border-[#DCD5CA] text-sm focus:outline-none focus:border-[#171310]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8E857B] hover:text-[#171310]"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>

                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#9A9187] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={regData.confirmPassword}
                          onChange={(e) =>
                            setRegData((p) => ({ ...p, confirmPassword: e.target.value }))
                          }
                          placeholder="Confirm password"
                          className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#DCD5CA] text-sm focus:outline-none focus:border-[#171310]"
                        />
                      </div>

                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setRegStep(1)}
                          className="px-4 py-2.5 rounded-lg border border-[#DCD5CA] text-xs font-bold text-[#5C544B] hover:border-[#171310] cursor-pointer"
                        >
                          Back
                        </button>
                        <button
                          type="submit"
                          disabled={loading}
                          className="flex-1 py-2.5 rounded-lg bg-[#171310] hover:bg-[#2C241D] text-white text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          <Check className="w-4 h-4 text-[#57C76F]" />
                          <span>{loading ? 'Creating Account...' : 'Sign Up'}</span>
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="mt-5 pt-3 border-t border-[#EFECE6] text-center text-xs text-[#645D54]">
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchAuthMode('login', { email: regData.email })}
                      className="font-bold text-[#171310] hover:text-[#FF6B00] transition-colors cursor-pointer"
                    >
                      Sign In
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

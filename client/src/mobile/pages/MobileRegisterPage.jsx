import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  School,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import BrandLogo from '../../components/common/BrandLogo';
import SearchableSelect from '../../components/common/SearchableSelect';
import { useAuth } from '../../context/AuthContext';
import { sendVerificationCode, verifyEmailCode } from '../../services/authService';
import {
  ALL_INDIA_COLLEGES,
  GRADUATION_YEARS,
  INDIAN_SCHOOLS,
  INDIAN_STATES_AND_UTS,
  MAJOR_INDIAN_CITIES,
  SCHOOL_BOARDS,
  SCHOOL_GRADES,
} from '../../data/indianInstitutions';

export default function MobileRegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [studentTrack, setStudentTrack] = useState('college');
  const [formData, setFormData] = useState({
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
  const [hintCode, setHintCode] = useState('');
  const [cooldown, setCooldown] = useState(0);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isSchool = studentTrack === 'school';

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setInterval(() => setCooldown((c) => (c <= 1 ? 0 : c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handleSendOtp = async () => {
    setError('');
    const cleanEmail = formData.email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter a valid email address first.');
      return;
    }
    try {
      setOtpSending(true);
      const res = await sendVerificationCode({
        email: cleanEmail,
        name: formData.name.trim(),
      });
      const data = res?.data?.data || {};
      setOtpSent(true);
      setEmailVerified(false);
      setVerificationToken('');
      setHintCode(data.sandboxCode ? String(data.sandboxCode) : '');
      setCooldown(45);
      toast.success('6-digit verification code sent!');
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not send verification code.';
      setError(msg);
      toast.error(msg);
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError('');
    const cleanCode = otpCode.trim();
    if (cleanCode.length !== 6) {
      setError('Enter the 6-digit verification code.');
      return;
    }
    try {
      setOtpVerifying(true);
      const res = await verifyEmailCode({
        email: formData.email.trim(),
        code: cleanCode,
      });
      const token = res?.data?.data?.verificationToken;
      if (!token) throw new Error('Verification failed');
      setVerificationToken(token);
      setEmailVerified(true);
      toast.success('Email verified!');
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid or expired code.';
      setError(msg);
      toast.error(msg);
    } finally {
      setOtpVerifying(false);
    }
  };

  const handleContinueStep = () => {
    setError('');
    if (!formData.name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!emailVerified || !verificationToken) {
      setError('Please verify your email address with the 6-digit code.');
      return;
    }
    const inst = isSchool ? formData.schoolName.trim() : formData.college.trim();
    if (!inst) {
      setError(isSchool ? 'Please select or enter your school.' : 'Please select or enter your college.');
      return;
    }
    if (!formData.state.trim() || !formData.city.trim()) {
      setError('Please select your state and city.');
      return;
    }
    setStep(2);
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isSchool && !SCHOOL_GRADES.includes(String(formData.grade))) {
      setError('Please select a class between Class 3 and Class 10.');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        verificationToken,
        studentType: isSchool ? 'school' : 'college',
        college: isSchool ? formData.schoolName.trim() : formData.college.trim(),
        schoolName: isSchool ? formData.schoolName.trim() : '',
        grade: isSchool ? String(formData.grade) : '',
        board: isSchool ? formData.board : '',
        state: formData.state.trim(),
        city: formData.city.trim(),
        degree: isSchool ? `Class ${formData.grade}` : formData.degree,
        branch: isSchool ? formData.board : formData.branch,
        graduationYear: isSchool ? undefined : formData.graduationYear,
      });

      toast.success('Account created! Please sign in.');
      navigate(
        `/mobile/login?registered=true&email=${encodeURIComponent(formData.email.trim())}`,
        { replace: true }
      );
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (step === 2) {
      setError('');
      setStep(1);
    } else {
      navigate('/mobile/welcome');
    }
  };

  return (
    <div className="relative min-h-[100dvh] bg-[#FFFDF8] text-[#1B1B1B] flex flex-col overflow-hidden px-4 min-[375px]:px-5 pt-[calc(env(safe-area-inset-top)+14px)] pb-[calc(env(safe-area-inset-bottom)+28px)]">
      {/* Subtle top-right corner accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-14 -right-12 w-36 h-36 rounded-bl-[88px] bg-[#57C76F]/14"
      />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between min-h-[48px] shrink-0">
        <button
          type="button"
          onClick={handleBack}
          aria-label="Back"
          className="w-11 h-11 rounded-full bg-white border border-[#E6DFD3] flex items-center justify-center text-[#1B1B1B] shadow-sm active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <BrandLogo variant="horizontal" size="sm" />

        <span className="text-[11px] font-mono font-bold text-[#9F8566] px-2.5 py-1 rounded-full bg-[#FAF3E8] border border-[#EADBC8]">
          {step}/2
        </span>
      </header>

      <motion.div
        key={`reg-step-${step}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-sm mx-auto flex-1 py-4 space-y-5"
      >
        <div className="space-y-1">
          <h1 className="font-serif text-[27px] min-[375px]:text-[30px] leading-tight font-bold tracking-tight text-[#1B1B1B]">
            {step === 1 ? (
              <>
                Create your <span className="text-[#9F8566]">account</span>
              </>
            ) : (
              <>
                Academic <span className="text-[#9F8566]">&amp; security</span>
              </>
            )}
          </h1>
          <p className="text-sm text-[#5F584F]">
            {step === 1
              ? 'Verify your email and select your student track.'
              : 'Set your class or degree details and password.'}
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {step === 1 ? (
          <div className="bg-white rounded-3xl border border-[#ECE3D5] p-5 space-y-4 shadow-sm">
            {/* Track Switch */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#FFFDF8] border border-[#E6DFD3]">
              <button
                type="button"
                onClick={() => setStudentTrack('college')}
                className={`h-11 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  !isSchool ? 'bg-[#1B1B1B] text-white' : 'text-[#5F584F]'
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                <span>College</span>
              </button>
              <button
                type="button"
                onClick={() => setStudentTrack('school')}
                className={`h-11 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  isSchool ? 'bg-[#FF6B00] text-white' : 'text-[#5F584F]'
                }`}
              >
                <School className="w-4 h-4" />
                <span>School (3–10)</span>
              </button>
            </div>

            {/* Name */}
            <div>
              <label htmlFor="mobile-reg-name" className="block text-xs font-bold text-[#4A433B] mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#8C8377] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="mobile-reg-name"
                  type="text"
                  autoComplete="name"
                  enterKeyHint="next"
                  value={formData.name}
                  onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Your full name"
                  className="w-full h-12 pl-10 pr-4 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-base text-[#1B1B1B] placeholder-[#9B9388] focus:outline-none focus:border-[#FF6B00]"
                />
              </div>
            </div>

            {/* Email + Send OTP */}
            <div>
              <label htmlFor="mobile-reg-email" className="block text-xs font-bold text-[#4A433B] mb-1.5">
                Email Address
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Mail className="w-4 h-4 text-[#8C8377] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="mobile-reg-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={formData.email}
                    disabled={emailVerified}
                    onChange={(e) => {
                      setFormData((p) => ({ ...p, email: e.target.value }));
                      setOtpSent(false);
                      setEmailVerified(false);
                      setVerificationToken('');
                    }}
                    placeholder="you@example.com"
                    className="w-full h-12 pl-10 pr-3 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-base text-[#1B1B1B] placeholder-[#9B9388] focus:outline-none focus:border-[#FF6B00] disabled:opacity-70"
                  />
                </div>
                {!emailVerified && (
                  <button
                    type="button"
                    disabled={otpSending || cooldown > 0}
                    onClick={handleSendOtp}
                    className="h-12 px-4 rounded-xl bg-[#1B1B1B] text-white text-xs font-bold shrink-0 disabled:opacity-50"
                  >
                    {otpSending ? 'Sending...' : cooldown > 0 ? `${cooldown}s` : otpSent ? 'Resend' : 'Verify'}
                  </button>
                )}
              </div>
            </div>

            {/* OTP Input */}
            {otpSent && !emailVerified && (
              <div className="p-3.5 rounded-2xl bg-[#FFF1E6] border border-[#FFD6B8] space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#9C4200]">
                  <span>Enter 6-digit email OTP</span>
                  {hintCode && <span className="font-mono font-bold">Code: {hintCode}</span>}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                    placeholder="123456"
                    className="flex-1 h-12 px-3 rounded-xl bg-white border border-[#F5BA8C] text-base text-center font-mono tracking-[0.25em] text-[#1B1B1B] focus:outline-none focus:border-[#FF6B00]"
                  />
                  <button
                    type="button"
                    disabled={otpVerifying || otpCode.length !== 6}
                    onClick={handleVerifyOtp}
                    className="h-12 px-4 rounded-xl bg-[#57C76F] text-white text-xs font-bold disabled:opacity-50"
                  >
                    {otpVerifying ? '...' : 'Confirm'}
                  </button>
                </div>
              </div>
            )}

            {emailVerified && (
              <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#EEFBF1] border border-[#BDE9C6] text-xs font-bold text-[#216E32]">
                <CheckCircle2 className="w-4 h-4 text-[#57C76F]" />
                <span>Email verified</span>
              </div>
            )}

            {/* Institution */}
            <div>
              <label className="block text-xs font-bold text-[#4A433B] mb-1.5">
                {isSchool ? 'School Name' : 'College / University'}
              </label>
              <SearchableSelect
                value={isSchool ? formData.schoolName : formData.college}
                onChange={(val) =>
                  setFormData((p) =>
                    isSchool ? { ...p, schoolName: val } : { ...p, college: val }
                  )
                }
                options={isSchool ? INDIAN_SCHOOLS : ALL_INDIA_COLLEGES}
                placeholder={isSchool ? 'Select your school...' : 'Select your college...'}
              />
            </div>

            {/* State & City */}
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#4A433B] mb-1.5">State</label>
                <SearchableSelect
                  value={formData.state}
                  onChange={(val) => setFormData((p) => ({ ...p, state: val }))}
                  options={INDIAN_STATES_AND_UTS}
                  placeholder="Select state..."
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4A433B] mb-1.5">City</label>
                <SearchableSelect
                  value={formData.city}
                  onChange={(val) => setFormData((p) => ({ ...p, city: val }))}
                  options={MAJOR_INDIAN_CITIES}
                  placeholder="Select city..."
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleContinueStep}
              className="w-full h-[52px] rounded-full bg-[#1B1B1B] text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="bg-white rounded-3xl border border-[#ECE3D5] p-5 space-y-4 shadow-sm">
            {isSchool ? (
              <>
                <div>
                  <label className="block text-xs font-bold text-[#4A433B] mb-2">
                    Select Your Class (3 – 10)
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {SCHOOL_GRADES.map((g) => {
                      const active = String(formData.grade) === g;
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setFormData((p) => ({ ...p, grade: g }))}
                          className={`h-11 rounded-xl text-xs font-bold border transition-colors ${
                            active
                              ? 'bg-[#FF6B00] text-white border-[#FF6B00]'
                              : 'bg-[#FFFDF8] text-[#1B1B1B] border-[#DFD6C9]'
                          }`}
                        >
                          Class {g}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="mobile-reg-board" className="block text-xs font-bold text-[#4A433B] mb-1.5">
                    Education Board
                  </label>
                  <select
                    id="mobile-reg-board"
                    value={formData.board}
                    onChange={(e) => setFormData((p) => ({ ...p, board: e.target.value }))}
                    className="w-full h-12 px-3.5 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-base text-[#1B1B1B] focus:outline-none focus:border-[#FF6B00]"
                  >
                    {SCHOOL_BOARDS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="mobile-reg-degree" className="block text-xs font-bold text-[#4A433B] mb-1.5">
                      Degree
                    </label>
                    <input
                      id="mobile-reg-degree"
                      type="text"
                      value={formData.degree}
                      onChange={(e) => setFormData((p) => ({ ...p, degree: e.target.value }))}
                      className="w-full h-12 px-3.5 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-base text-[#1B1B1B] focus:outline-none focus:border-[#FF6B00]"
                    />
                  </div>
                  <div>
                    <label htmlFor="mobile-reg-year" className="block text-xs font-bold text-[#4A433B] mb-1.5">
                      Graduation Year
                    </label>
                    <select
                      id="mobile-reg-year"
                      value={formData.graduationYear}
                      onChange={(e) => setFormData((p) => ({ ...p, graduationYear: e.target.value }))}
                      className="w-full h-12 px-3 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-base text-[#1B1B1B] focus:outline-none focus:border-[#FF6B00]"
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
                  <label htmlFor="mobile-reg-branch" className="block text-xs font-bold text-[#4A433B] mb-1.5">
                    Branch / Specialization
                  </label>
                  <input
                    id="mobile-reg-branch"
                    type="text"
                    value={formData.branch}
                    onChange={(e) => setFormData((p) => ({ ...p, branch: e.target.value }))}
                    className="w-full h-12 px-3.5 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-base text-[#1B1B1B] focus:outline-none focus:border-[#FF6B00]"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="mobile-reg-password" className="block text-xs font-bold text-[#4A433B] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8C8377] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="mobile-reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
                  placeholder="At least 6 characters"
                  className="w-full h-12 pl-10 pr-12 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-base text-[#1B1B1B] focus:outline-none focus:border-[#FF6B00]"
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

            <div>
              <label htmlFor="mobile-reg-confirm" className="block text-xs font-bold text-[#4A433B] mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8C8377] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="mobile-reg-confirm"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData((p) => ({ ...p, confirmPassword: e.target.value }))}
                  placeholder="Re-enter password"
                  className="w-full h-12 pl-10 pr-12 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-base text-[#1B1B1B] focus:outline-none focus:border-[#FF6B00]"
                />
                <button
                  type="button"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-[#6E655B]"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-[52px] rounded-full bg-[#FF6B00] hover:bg-[#EA6200] text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_10px_24px_rgba(255,107,0,0.28)] disabled:opacity-60 active:scale-[0.98] transition-transform"
            >
              <span>{loading ? 'Creating account...' : 'Create Account'}</span>
              {!loading && <ArrowRight className="w-4 h-4 stroke-[2.3]" />}
            </button>
          </form>
        )}

        <p className="text-center text-sm text-[#5F584F]">
          Already have an account?{' '}
          <Link to="/mobile/login" className="font-bold text-[#FF6B00]">
            Sign In
          </Link>
        </p>
      </motion.div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  User,
  Mail,
  GraduationCap,
  School,
  MapPin,
  Lock,
  Check,
  Award,
  Plus,
  Trash2,
  KeyRound,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { sendVerificationCode, verifyEmailCode } from '../../services/authService';
import BrandLogo from '../../components/common/BrandLogo';
import SearchableSelect from '../../components/common/SearchableSelect';
import { EASE_PREMIUM } from '../../components/common/MotionPrimitives';
import {
  INDIAN_STATES_AND_UTS,
  MAJOR_INDIAN_CITIES,
  ALL_INDIA_COLLEGES,
  INDIAN_SCHOOLS,
  SCHOOL_GRADES,
  SCHOOL_BOARDS,
  GRADUATION_YEARS,
} from '../../data/indianInstitutions';
import toast from 'react-hot-toast';

const CAMPUS_ACTIVITY_FEED = [
  'Priya S. (Class 9, DPS) logged National Science Olympiad Gold 4m ago',
  'Rohan K. (IIT Delhi) synced 320 LeetCode solves just now',
  'Ananya M. (NIT Trichy) claimed Official Black Studio Hoodie 12m ago',
];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [feedIdx, setFeedIdx] = useState(0);

  const [studentTrack, setStudentTrack] = useState('college'); // 'college' | 'school'
  const [customRoleMode, setCustomRoleMode] = useState(false);
  const [customYearMode, setCustomYearMode] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    studentTypeText: 'College Student',
    college: '',
    schoolName: '',
    state: '',
    city: '',
    grade: '9',
    board: 'CBSE',
    academicMarks: '',
    degree: 'B.Tech',
    branch: 'Computer Science and Engineering',
    graduationYear: '2027',
    password: '',
    confirmPassword: '',
    agreeTerms: true,
  });

  // Initial Achievements during signup (especially rich for School & College students)
  const [achievements, setAchievements] = useState([
    { title: '', category: 'Academic', position: '' },
  ]);

  // Real Email OTP Verification State
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [verificationToken, setVerificationToken] = useState('');
  const [sandboxHint, setSandboxHint] = useState(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const interval = setInterval(() => {
      setFeedIdx((prev) => (prev + 1) % CAMPUS_ACTIVITY_FEED.length);
    }, 3500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  // Reset email verification cleanly whenever email text changes
  const handleEmailChange = (val) => {
    setFormData((prev) => ({ ...prev, email: val }));
    if (emailVerified || otpSent) {
      setEmailVerified(false);
      setVerificationToken('');
      setOtpSent(false);
      setOtpCode('');
      setSandboxHint(null);
    }
  };

  const handleTrackSwitch = (track) => {
    setStudentTrack(track);
    setCustomRoleMode(false);
    setError('');
    setFormData((prev) => ({
      ...prev,
      studentTypeText: track === 'school' ? 'School Student' : 'College Student',
    }));
  };

  const handleCustomRoleChange = (val) => {
    const lower = val.toLowerCase();
    if (lower.includes('school') || lower.includes('class')) {
      setStudentTrack('school');
    } else if (lower.includes('college') || lower.includes('univ') || lower.includes('btech')) {
      setStudentTrack('college');
    }
    setFormData((prev) => ({ ...prev, studentTypeText: val }));
  };

  const handleSendOtp = async () => {
    setError('');
    const emailTrim = formData.email.trim();
    if (!emailTrim || !/^\S+@\S+\.\S+$/.test(emailTrim)) {
      setError('Please enter a valid email address first to receive your verification code.');
      return;
    }

    try {
      setOtpSending(true);
      const res = await sendVerificationCode({
        email: emailTrim,
        name: formData.name.trim(),
      });
      const data = res.data?.data || {};
      setOtpSent(true);
      setEmailVerified(false);
      setVerificationToken('');
      setResendCooldown(30);

      if (data.sandboxCode || data.previewUrl) {
        setSandboxHint({
          code: data.sandboxCode || '',
          previewUrl: data.previewUrl || '',
          mode: data.deliveryMode,
        });
      } else {
        setSandboxHint(null);
      }

      toast.success(res.data?.message || `Verification code sent to ${emailTrim}`);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to send verification code.';
      setError(msg);
      toast.error(msg);
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError('');
    if (!otpCode || otpCode.trim().length !== 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    try {
      setOtpVerifying(true);
      const res = await verifyEmailCode({
        email: formData.email.trim(),
        code: otpCode.trim(),
      });
      const data = res.data?.data || {};
      if (data.verificationToken) {
        setEmailVerified(true);
        setVerificationToken(data.verificationToken);
        toast.success('Email verified successfully!');
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Verification code is invalid or expired.';
      setError(msg);
      toast.error(msg);
    } finally {
      setOtpVerifying(false);
    }
  };

  // Achievement list helpers
  const updateAchievementRow = (idx, field, val) => {
    setAchievements((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row))
    );
  };

  const addAchievementRow = () => {
    if (achievements.length >= 5) return;
    setAchievements((prev) => [...prev, { title: '', category: 'Academic', position: '' }]);
  };

  const removeAchievementRow = (idx) => {
    setAchievements((prev) => prev.filter((_, i) => i !== idx));
  };

  // Password criteria
  const hasMinLength = formData.password.length >= 8;
  const hasSpecial = /[^A-Za-z0-9]/.test(formData.password);
  const hasNumber = /[0-9]/.test(formData.password);
  const hasUpper = /[A-Z]/.test(formData.password);
  const strengthScore = [hasMinLength, hasSpecial, hasNumber, hasUpper].filter(Boolean).length;

  const strengthLabel =
    strengthScore <= 1 ? 'Weak' : strengthScore === 2 ? 'Fair' : strengthScore === 3 ? 'Good' : 'Strong';
  const strengthColor =
    strengthScore <= 1
      ? 'bg-red-500'
      : strengthScore === 2
      ? 'bg-amber-500'
      : strengthScore === 3
      ? 'bg-blue-500'
      : 'bg-[#57C76F]';

  const isSchool = studentTrack === 'school';

  const handleNextStep = () => {
    setError('');
    if (!formData.name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!formData.email.trim() || !/^\S+@\S+\.\S+$/.test(formData.email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!emailVerified || !verificationToken) {
      setError('Please verify your email address with the 6-digit code before continuing.');
      return;
    }
    if (isSchool && !formData.schoolName.trim()) {
      setError('Please select your school or choose "Other" to enter your school name.');
      return;
    }
    if (!isSchool && !formData.college.trim()) {
      setError('Please select your college/university or choose "Other" to enter it manually.');
      return;
    }
    if (!formData.state.trim()) {
      setError(`Please select the state of your ${isSchool ? 'school' : 'college'}.`);
      return;
    }
    if (!formData.city.trim()) {
      setError(`Please enter the city of your ${isSchool ? 'school' : 'college'}.`);
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!emailVerified || !verificationToken) {
      setError('Email verification is required.');
      setStep(1);
      return;
    }
    if (isSchool && !Array.from({ length: 12 }, (_, i) => String(i + 1)).includes(String(formData.grade))) {
      setError('Please select your class (1 to 12).');
      return;
    }
    if (!isSchool && !String(formData.graduationYear || '').trim()) {
      setError('Please select or enter your graduation year.');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (!formData.agreeTerms) {
      setError('Please agree to the Terms of Service.');
      return;
    }

    try {
      setLoading(true);
      const validAchievements = achievements.filter((a) => a.title.trim().length > 0);
      await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        verificationToken,
        studentType: isSchool ? 'school' : formData.studentTypeText.trim() || 'college',
        college: isSchool ? formData.schoolName.trim() : formData.college.trim(),
        schoolName: isSchool ? formData.schoolName.trim() : '',
        grade: isSchool ? String(formData.grade) : '',
        board: isSchool ? formData.board : '',
        academicMarks: formData.academicMarks.trim(),
        state: formData.state.trim(),
        city: formData.city.trim(),
        degree: isSchool ? `Class ${formData.grade}` : formData.degree,
        branch: isSchool ? formData.board : formData.branch,
        graduationYear: isSchool ? undefined : formData.graduationYear,
        initialAchievements: validAchievements,
      });

      toast.success('Registration complete! Please sign in to activate Day 1.');
      navigate(`/login?registered=true&email=${encodeURIComponent(formData.email.trim())}`);
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed. Please verify your details.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] bg-studio-grid flex flex-col justify-between text-[#1C1814]">
      {/* ─── Top Navigation Bar ──────────────────────────────────────────────── */}
      <header className="h-16 border-b border-[#E6DFD3] bg-[#FAF7F2]/90 backdrop-blur-xl px-5 sm:px-10 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-5">
          <Link to="/" className="flex items-center group">
            <BrandLogo
              variant="horizontal"
              theme="light"
              size="sm"
              className="group-hover:scale-105 transition-transform"
            />
          </Link>

          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F3FBF3] border border-[#D4F0DA] text-[10px] text-emerald-700 font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-[#57C76F]" />
            <span>Email-Verified Onboarding</span>
          </div>
        </div>

        {/* Interactive Step Pills */}
        <div className="hidden md:flex items-center gap-2 bg-[#EFEAE2]/75 p-1 rounded-full border border-[#E6DFD3]">
          {[
            { num: 1, label: 'Identity, Location & OTP' },
            { num: 2, label: 'Academics, Marks & Security' },
          ].map((s) => {
            const active = step === s.num;
            const completed = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => {
                  if (s.num === 1 || (s.num === 2 && emailVerified && formData.name)) {
                    setStep(s.num);
                  }
                }}
                className={`relative px-3.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors ${
                  active ? 'text-[#1C1814]' : completed ? 'text-emerald-700' : 'text-[#8B8175]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="regStepBadge"
                    className="absolute inset-0 bg-white rounded-full shadow-sm border border-[#E6DFD3]"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <span
                  className={`relative z-10 w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-extrabold ${
                    completed
                      ? 'bg-[#57C76F] text-white'
                      : active
                      ? 'bg-[#9F8566] text-white'
                      : 'bg-[#D8CFC3] text-white'
                  }`}
                >
                  {completed ? <Check className="w-2.5 h-2.5" /> : s.num}
                </span>
                <span className="relative z-10">{s.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs font-semibold">
          <span className="text-[#645D54] hidden sm:inline">Already registered?</span>
          <Link
            to="/login"
            className="px-4 py-1.5 rounded-xl bg-white border border-[#E6DFD3] hover:border-[#9F8566] text-[#1C1814] font-bold transition-colors shadow-sm"
          >
            Sign In
          </Link>
        </div>
      </header>

      {/* ─── Main Container ──────────────────────────────────────────────────── */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-10 flex items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start w-full">
          {/* Left Column: Dark Espresso Genesis Kit & Track Highlights */}
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, ease: EASE_PREMIUM }}
            className="lg:col-span-5 space-y-5"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F3FBF3] border border-[#D4F0DA] text-[11px] font-bold text-[#359449]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#57C76F]" />
              <span>SCHOOL (6–10) &amp; ALL-INDIA COLLEGE NETWORK</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1814] tracking-tight leading-[1.13]">
              Launch your <span className="text-[#9F8566]">academic &amp; coding</span> flywheel.
            </h1>

            <p className="text-xs sm:text-sm text-[#645D54] leading-relaxed">
              Whether you&apos;re a school student (Grades 6–10) recording marks and Olympiads or a university engineer syncing LeetCode and GitHub, ACE builds one verified portfolio.
            </p>

            {/* Dark Espresso Genesis Welcome Kit Showcase */}
            <div className="rounded-3xl bg-[#171310] text-[#F7F4EE] border border-[#2C241D] shadow-studio p-5 space-y-4 relative overflow-hidden">
              <div className="absolute -top-16 -right-16 w-48 h-48 bg-[#D8B692]/15 rounded-full blur-3xl pointer-events-none" />

              <div className="flex items-center justify-between pb-3 border-b border-white/10 relative z-10">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#E1B683]" />
                  <span className="text-xs font-bold text-[#F7F4EE]">Genesis Welcome Kit</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#9F8566]/25 border border-[#D8B692]/35 text-[9px] font-bold text-[#E1B683] tracking-wider uppercase">
                  Auto-Credited
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs relative z-10">
                <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/10">
                  <span className="text-[10px] text-gray-400 block">Starter XP</span>
                  <span className="text-lg font-black font-mono text-[#FFA116]">+100 XP</span>
                  <span className="text-[9px] text-gray-400 block">Credited on Day 1</span>
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/10">
                  <span className="text-[10px] text-gray-400 block">ACE Coin Grant</span>
                  <span className="text-lg font-black font-mono text-[#57C76F]">50 ACE Coins</span>
                  <span className="text-[9px] text-gray-400 block">Redeemable in Store</span>
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/10">
                  <span className="text-[10px] text-gray-400 block">Achievement Boost</span>
                  <span className="text-xs font-bold text-white block mt-0.5">+20 XP / Award</span>
                  <span className="text-[9px] text-[#57C76F] font-semibold">Instant Badge Check</span>
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/10">
                  <span className="text-[10px] text-gray-400 block">Streak Start</span>
                  <span className="text-xs font-bold text-white block mt-0.5">Day 1 🔥</span>
                  <span className="text-[9px] text-[#FFA116] font-semibold">Activated on login</span>
                </div>
              </div>

              {/* Rotating Live Feed */}
              <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] text-emerald-300 font-medium flex items-center gap-2 relative z-10 overflow-hidden">
                <span className="w-2 h-2 rounded-full bg-[#57C76F] animate-pulse shrink-0" />
                <AnimatePresence mode="wait">
                  <motion.span
                    key={feedIdx}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25 }}
                    className="truncate"
                  >
                    {CAMPUS_ACTIVITY_FEED[feedIdx]}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>

            {/* Fast Setup Path */}
            <div className="p-4 rounded-2xl bg-white border border-[#E6DFD3] shadow-card space-y-2.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-[#645D54] block">
                Your Verified Onboarding Path
              </span>
              {[
                { num: '1', title: 'Select Track (School / College) & Institution', done: step > 1, active: step === 1 },
                { num: '2', title: 'Verify Email Address via 6-Digit Code', done: emailVerified, active: step === 1 && !emailVerified },
                { num: '3', title: 'Record Marks, Achievements & Claim Genesis Kit', done: false, active: step === 2 },
              ].map((s) => (
                <div key={s.num} className="flex items-center gap-3 text-xs">
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 ${
                      s.done
                        ? 'bg-[#57C76F] text-white'
                        : s.active
                        ? 'bg-[#9F8566] text-white'
                        : 'bg-[#EFEAE2] text-[#8B8175]'
                    }`}
                  >
                    {s.done ? <Check className="w-3 h-3" /> : s.num}
                  </span>
                  <span className={s.active || s.done ? 'font-bold text-[#1C1814]' : 'text-[#645D54]'}>
                    {s.title}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right Column: Interactive 2-Step Registration Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: EASE_PREMIUM }}
            className="lg:col-span-7 bg-[#FFFEFC] backdrop-blur-xl rounded-3xl border border-[#E6DFD3] shadow-studio p-6 sm:p-9 space-y-5 overflow-visible"
          >
            {/* Header + Mobile Step Indicator */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E6DFD3]">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#1C1814] tracking-tight">
                  Create ACE Student Account
                </h2>
                <div className="flex items-center gap-1.5 text-xs text-[#359449] font-bold mt-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#57C76F]" />
                  <span>Verified Portfolio · Step {step} of 2</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <div className={`h-2 rounded-full transition-all duration-300 ${step >= 1 ? 'w-8 bg-[#9F8566]' : 'w-4 bg-[#E6DFD3]'}`} />
                <div className={`h-2 rounded-full transition-all duration-300 ${step >= 2 ? 'w-8 bg-[#9F8566]' : 'w-4 bg-[#E6DFD3]'}`} />
              </div>
            </div>

            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit}>
              <AnimatePresence mode="wait">
                {step === 1 ? (
                  <motion.div
                    key="reg-step-1"
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ duration: 0.25, ease: EASE_PREMIUM }}
                    className="space-y-4"
                  >
                    {/* Student Type Switcher + Optional Custom Text Entry */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="label !mb-0">I am registering as *</label>
                        <button
                          type="button"
                          onClick={() => setCustomRoleMode((v) => !v)}
                          className="text-[11px] font-bold text-[#9F8566] hover:underline"
                        >
                          {customRoleMode ? 'Use quick buttons' : 'Enter by text'}
                        </button>
                      </div>

                      {!customRoleMode ? (
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => handleTrackSwitch('college')}
                            className={`p-3 rounded-xl border text-left transition-all flex items-center gap-3 ${
                              !isSchool
                                ? 'bg-[#171310] text-[#F7F4EE] border-[#171310] shadow-sm'
                                : 'bg-white text-[#1C1814] border-[#E2DBD0] hover:border-[#9F8566]'
                            }`}
                          >
                            <div
                              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                                !isSchool ? 'bg-[#9F8566] text-white' : 'bg-[#FAF7F2] text-[#645D54]'
                              }`}
                            >
                              <GraduationCap className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="text-xs font-bold block">College Student</span>
                              <span className={`text-[10px] ${!isSchool ? 'text-[#D8B692]' : 'text-[#645D54]'}`}>
                                UG / PG / University
                              </span>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleTrackSwitch('school')}
                            className={`p-3 rounded-xl border text-left transition-all flex items-center gap-3 ${
                              isSchool
                                ? 'bg-[#171310] text-[#F7F4EE] border-[#171310] shadow-sm'
                                : 'bg-white text-[#1C1814] border-[#E2DBD0] hover:border-[#9F8566]'
                            }`}
                          >
                            <div
                              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                                isSchool ? 'bg-[#9F8566] text-white' : 'bg-[#FAF7F2] text-[#645D54]'
                              }`}
                            >
                              <School className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="text-xs font-bold block">School Student</span>
                              <span className={`text-[10px] ${isSchool ? 'text-[#D8B692]' : 'text-[#645D54]'}`}>
                                Class / Grade 6 to 10
                              </span>
                            </div>
                          </button>
                        </div>
                      ) : (
                        <input
                          type="text"
                          value={formData.studentTypeText}
                          onChange={(e) => handleCustomRoleChange(e.target.value)}
                          placeholder='Type "School Student", "Student", or "College Student"'
                          className="input-field"
                        />
                      )}
                    </div>

                    {/* Full Name */}
                    <div>
                      <label className="label">Full Name *</label>
                      <div className="relative">
                        <User className="w-4 h-4 text-[#8B8175] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          required
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="e.g. Aarav Sharma"
                          className="input-field pl-10"
                        />
                      </div>
                    </div>

                    {/* Email + OTP Verification */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="label !mb-0">
                          {isSchool ? 'Student / Parent Email *' : 'College / Personal Email *'}
                        </label>
                        {emailVerified && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#359449]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#57C76F]" />
                            Verified
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <div className="relative flex-1">
                          <Mail className="w-4 h-4 text-[#8B8175] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="email"
                            required
                            value={formData.email}
                            onChange={(e) => handleEmailChange(e.target.value)}
                            placeholder={isSchool ? 'student@school.edu' : 'aman.kumar@iitd.ac.in'}
                            className="input-field pl-10"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleSendOtp}
                          disabled={otpSending || resendCooldown > 0 || emailVerified}
                          className={`px-4 h-11 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
                            emailVerified
                              ? 'bg-[#F3FBF3] border-[#57C76F]/40 text-[#359449] cursor-default'
                              : 'bg-[#171310] hover:bg-[#2A221B] text-[#F7F4EE] border-[#171310] disabled:opacity-60'
                          }`}
                        >
                          {emailVerified
                            ? 'Verified ✓'
                            : otpSending
                            ? 'Sending...'
                            : resendCooldown > 0
                            ? `Resend (${resendCooldown}s)`
                            : otpSent
                            ? 'Resend Code'
                            : 'Send Code'}
                        </button>
                      </div>

                      {/* Inline 6-digit OTP Entry when code sent */}
                      <AnimatePresence>
                        {otpSent && !emailVerified && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-2.5 p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#DFD6C7] space-y-2.5 overflow-hidden"
                          >
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                              <div className="relative flex-1">
                                <KeyRound className="w-4 h-4 text-[#9F8566] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={6}
                                  value={otpCode}
                                  onChange={(e) =>
                                    setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                                  }
                                  placeholder="Enter 6-digit verification code"
                                  className="input-field pl-10 font-mono tracking-[0.25em] font-bold"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={handleVerifyOtp}
                                disabled={otpVerifying || otpCode.length !== 6}
                                className="btn-primary !py-2.5 !px-5 !text-xs h-11 shrink-0"
                              >
                                {otpVerifying ? 'Checking...' : 'Verify Email'}
                              </button>
                            </div>

                            {sandboxHint && (
                              <div className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#E1C29B] text-[11px] text-[#5C544B] flex flex-wrap items-center justify-between gap-2">
                                <span>
                                  Local SMTP Sandbox active (configure <code className="font-mono">SMTP_USER</code> in <code className="font-mono">server/.env</code> for inbox delivery). Code:{' '}
                                  <strong className="font-mono text-[#1C1814]">{sandboxHint.code}</strong>
                                </span>
                                <div className="flex items-center gap-2">
                                  {sandboxHint.code && (
                                    <button
                                      type="button"
                                      onClick={() => setOtpCode(sandboxHint.code)}
                                      className="px-2 py-0.5 rounded bg-[#FAF3E8] border border-[#D8B692] font-bold text-[#785F42] hover:bg-[#EFE2CE]"
                                    >
                                      Fill Code
                                    </button>
                                  )}
                                  {sandboxHint.previewUrl && (
                                    <a
                                      href={sandboxHint.previewUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="font-bold text-[#9F8566] underline"
                                    >
                                      Open Mail Preview
                                    </a>
                                  )}
                                </div>
                              </div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Searchable Institution Selector (All-India Colleges vs Schools + Other) */}
                    <div>
                      <label className="label">
                        {isSchool ? 'School Name *' : 'All-India College / University *'}
                      </label>
                      {isSchool ? (
                        <SearchableSelect
                          options={INDIAN_SCHOOLS}
                          value={formData.schoolName}
                          onChange={(val) => setFormData({ ...formData, schoolName: val })}
                          placeholder="Search school (type half name, e.g. DPS, KV, Xavier)..."
                          otherLabel="Other (School not listed — enter manually)"
                          customPlaceholder="Enter full school name..."
                          icon={School}
                          required
                        />
                      ) : (
                        <SearchableSelect
                          options={ALL_INDIA_COLLEGES}
                          value={formData.college}
                          onChange={(val) => setFormData({ ...formData, college: val })}
                          placeholder="Search All-India College / University (e.g. IIT, NIT, DU, BITS)..."
                          otherLabel="Other (College/University not listed — enter manually)"
                          customPlaceholder="Enter full college or university name..."
                          icon={GraduationCap}
                          required
                        />
                      )}
                    </div>

                    {/* State & City of College or School */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="label">
                          {isSchool ? 'School State / UT *' : 'College State / UT *'}
                        </label>
                        <SearchableSelect
                          options={INDIAN_STATES_AND_UTS}
                          value={formData.state}
                          onChange={(val) => setFormData({ ...formData, state: val })}
                          placeholder="Search or select State..."
                          allowOther={false}
                          icon={MapPin}
                          required
                        />
                      </div>

                      <div>
                        <label className="label">
                          {isSchool ? 'School City *' : 'College City *'}
                        </label>
                        <div className="relative">
                          <MapPin className="w-4 h-4 text-[#8B8175] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            list="indian-cities-list"
                            required
                            value={formData.city}
                            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                            placeholder="Enter city / town name"
                            className="input-field pl-10"
                          />
                          <datalist id="indian-cities-list">
                            {MAJOR_INDIAN_CITIES.map((c) => (
                              <option key={c} value={c} />
                            ))}
                          </datalist>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="btn-primary w-full !py-3.5 text-sm font-semibold group mt-2"
                    >
                      <span>Continue to {isSchool ? 'Class, Marks & Security' : 'Academics & Security'}</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="reg-step-2"
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 16 }}
                    transition={{ duration: 0.25, ease: EASE_PREMIUM }}
                    className="space-y-4"
                  >
                    {/* Conditional Academic Section: School Grade 6-10 vs College Degree/Year */}
                    {isSchool ? (
                      <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] space-y-3.5">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#1C1814]">
                          <BookOpen className="w-4 h-4 text-[#9F8566]" />
                          <span>School Details (Grade 6 – 10) &amp; Marks</span>
                        </div>

                        <div>
                          <label className="label">Select Grade / Class *</label>
                          <div className="grid grid-cols-5 gap-2">
                            {SCHOOL_GRADES.map((g) => {
                              const active = String(formData.grade) === g;
                              return (
                                <button
                                  key={g}
                                  type="button"
                                  onClick={() => setFormData({ ...formData, grade: g })}
                                  className={`h-10 rounded-xl text-xs font-bold border transition-all ${
                                    active
                                      ? 'bg-[#9F8566] text-white border-[#9F8566] shadow-sm'
                                      : 'bg-white text-[#1C1814] border-[#E2DBD0] hover:border-[#9F8566]'
                                  }`}
                                >
                                  Class {g}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="label">Education Board</label>
                            <select
                              value={formData.board}
                              onChange={(e) => setFormData({ ...formData, board: e.target.value })}
                              className="select-field"
                            >
                              {SCHOOL_BOARDS.map((b) => (
                                <option key={b} value={b}>
                                  {b}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="label">Recent Exam Marks / %</label>
                            <input
                              type="text"
                              value={formData.academicMarks}
                              onChange={(e) => setFormData({ ...formData, academicMarks: e.target.value })}
                              placeholder="e.g. 94.6% or 473/500"
                              className="input-field"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="label">Degree</label>
                            <select
                              value={formData.degree}
                              onChange={(e) => setFormData({ ...formData, degree: e.target.value })}
                              className="select-field"
                            >
                              <option value="B.Tech">B.Tech / B.E.</option>
                              <option value="BCA">BCA</option>
                              <option value="B.Sc">B.Sc</option>
                              <option value="B.Com">B.Com</option>
                              <option value="BBA">BBA</option>
                              <option value="B.A.">B.A.</option>
                              <option value="M.Tech">M.Tech</option>
                              <option value="MCA">MCA</option>
                              <option value="MBA">MBA</option>
                              <option value="M.Sc">M.Sc</option>
                              <option value="Ph.D">Ph.D</option>
                              <option value="Other">Other</option>
                            </select>
                          </div>

                          <div>
                            <label className="label">Department / Stream</label>
                            <input
                              type="text"
                              list="college-departments-list"
                              value={formData.branch}
                              onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                              placeholder="Computer Science & Engineering"
                              className="input-field"
                            />
                            <datalist id="college-departments-list">
                              <option value="Computer Science and Engineering" />
                              <option value="Information Technology" />
                              <option value="Electronics & Communication" />
                              <option value="Data Science & AI" />
                              <option value="Mechanical Engineering" />
                              <option value="Electrical Engineering" />
                              <option value="Civil Engineering" />
                              <option value="Commerce & Finance" />
                              <option value="Business Administration" />
                            </datalist>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {/* All Graduation Years Dropdown + Text Option */}
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <label className="label !mb-0">Graduation Year *</label>
                              <button
                                type="button"
                                onClick={() => setCustomYearMode((v) => !v)}
                                className="text-[11px] font-bold text-[#9F8566] hover:underline"
                              >
                                {customYearMode ? 'Use dropdown' : 'Enter by text'}
                              </button>
                            </div>
                            {!customYearMode ? (
                              <select
                                value={
                                  GRADUATION_YEARS.includes(String(formData.graduationYear))
                                    ? String(formData.graduationYear)
                                    : '__custom__'
                                }
                                onChange={(e) => {
                                  if (e.target.value === '__custom__') {
                                    setCustomYearMode(true);
                                  } else {
                                    setFormData({ ...formData, graduationYear: e.target.value });
                                  }
                                }}
                                className="select-field"
                              >
                                {GRADUATION_YEARS.map((yr) => (
                                  <option key={yr} value={yr}>
                                    {yr}
                                  </option>
                                ))}
                                <option value="__custom__">Other — Enter year manually</option>
                              </select>
                            ) : (
                              <input
                                type="text"
                                required
                                value={formData.graduationYear}
                                onChange={(e) =>
                                  setFormData({ ...formData, graduationYear: e.target.value })
                                }
                                placeholder="e.g. 2029 or 2012"
                                className="input-field"
                              />
                            )}
                          </div>

                          <div>
                            <label className="label">CGPA / Percentage (Optional)</label>
                            <input
                              type="text"
                              value={formData.academicMarks}
                              onChange={(e) => setFormData({ ...formData, academicMarks: e.target.value })}
                              placeholder="e.g. 8.9 CGPA or 88%"
                              className="input-field"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Initial Achievements Block (Marks/Medals/Competitions at Signup) */}
                    <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#1C1814]">
                          <Award className="w-4 h-4 text-[#FF6B00]" />
                          <span>
                            {isSchool
                              ? 'Add School Achievements / Medals (Optional)'
                              : 'Add Academic Achievement (Optional)'}
                          </span>
                        </div>
                        {achievements.length < 5 && (
                          <button
                            type="button"
                            onClick={addAchievementRow}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9F8566] hover:text-[#785F42]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add More</span>
                          </button>
                        )}
                      </div>

                      <div className="space-y-2.5">
                        {achievements.map((ach, idx) => (
                          <div
                            key={idx}
                            className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white p-2.5 rounded-xl border border-[#E6DFD3]"
                          >
                            <input
                              type="text"
                              value={ach.title}
                              onChange={(e) => updateAchievementRow(idx, 'title', e.target.value)}
                              placeholder={
                                isSchool
                                  ? 'e.g. Science Olympiad Gold Medal'
                                  : 'e.g. Smart India Hackathon Finalist'
                              }
                              className="sm:col-span-5 h-9 px-3 rounded-lg border border-[#E2DBD0] text-xs text-[#1C1814] focus:outline-none focus:border-[#9F8566]"
                            />
                            <select
                              value={ach.category}
                              onChange={(e) => updateAchievementRow(idx, 'category', e.target.value)}
                              className="sm:col-span-3 h-9 px-2.5 rounded-lg border border-[#E2DBD0] text-xs text-[#1C1814] bg-white focus:outline-none focus:border-[#9F8566]"
                            >
                              <option value="Academic">Academic</option>
                              <option value="Competition">Competition</option>
                              <option value="Award">Award</option>
                              <option value="Sports">Sports</option>
                              <option value="Leadership">Leadership</option>
                              <option value="Other">Other</option>
                            </select>
                            <div className="sm:col-span-4 flex items-center gap-1.5">
                              <input
                                type="text"
                                value={ach.position}
                                onChange={(e) => updateAchievementRow(idx, 'position', e.target.value)}
                                placeholder="e.g. 1st / Gold"
                                className="flex-1 min-w-0 h-9 px-2.5 rounded-lg border border-[#E2DBD0] text-xs text-[#1C1814] focus:outline-none focus:border-[#9F8566]"
                              />
                              {achievements.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeAchievementRow(idx)}
                                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                                  title="Remove"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Password + Animated Strength Meter */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="label !mb-0">Password *</label>
                        {formData.password && (
                          <span className="text-[11px] font-bold text-[#1C1814]">
                            Strength: {strengthLabel}
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#8B8175] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          placeholder="Create a strong password (min 8 chars)"
                          className="input-field pl-10 pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#645D54] hover:text-[#1C1814]"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>

                      <div className="grid grid-cols-4 gap-1.5 mt-2">
                        {[1, 2, 3, 4].map((seg) => (
                          <div
                            key={seg}
                            className={`h-1 rounded-full transition-all duration-300 ${
                              strengthScore >= seg ? strengthColor : 'bg-[#E6DFD3]'
                            }`}
                          />
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-[10px] text-[#645D54] mt-2">
                        <span className={hasMinLength ? 'text-[#57C76F] font-bold' : ''}>
                          {hasMinLength ? '✓' : '○'} 8+ chars
                        </span>
                        <span className={hasNumber ? 'text-[#57C76F] font-bold' : ''}>
                          {hasNumber ? '✓' : '○'} Number
                        </span>
                        <span className={hasSpecial ? 'text-[#57C76F] font-bold' : ''}>
                          {hasSpecial ? '✓' : '○'} Special char
                        </span>
                      </div>
                    </div>

                    {/* Confirm Password */}
                    <div>
                      <label className="label">Confirm Password *</label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#8B8175] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={formData.confirmPassword}
                          onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                          placeholder="Re-enter password"
                          className="input-field pl-10"
                        />
                        {formData.confirmPassword && formData.password === formData.confirmPassword && (
                          <CheckCircle2 className="w-4 h-4 text-[#57C76F] absolute right-3.5 top-1/2 -translate-y-1/2" />
                        )}
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#645D54] pt-1">
                      <input
                        type="checkbox"
                        checked={formData.agreeTerms}
                        onChange={(e) => setFormData({ ...formData, agreeTerms: e.target.checked })}
                        className="mt-0.5 rounded text-[#9F8566] focus:ring-[#9F8566]"
                      />
                      <span>
                        I agree to the <span className="font-bold text-[#1C1814]">ACE Terms of Service</span>{' '}
                        &amp; <span className="font-bold text-[#1C1814]">Academic Integrity Honor Code</span>.
                      </span>
                    </label>

                    <div className="flex items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="btn-secondary !px-4 !py-3 text-xs font-bold"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Back</span>
                      </button>

                      <button
                        type="submit"
                        disabled={loading}
                        className="btn-primary flex-1 !py-3 text-xs sm:text-sm font-bold group"
                      >
                        <span>{loading ? 'Creating Account...' : 'Create Account & Claim Kit'}</span>
                        {!loading && (
                          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                        )}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>

            <p className="text-center text-xs text-[#645D54] pt-2 border-t border-[#E6DFD3]">
              Already have an ACE account?{' '}
              <Link to="/login" className="font-bold text-[#9F8566] hover:text-[#785F42] hover:underline">
                Sign in here →
              </Link>
            </p>
          </motion.div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E6DFD3] bg-[#FAF7F2]/80 backdrop-blur-sm py-4 px-6 sm:px-10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#645D54]">
        <span>© {new Date().getFullYear()} Academic &amp; Career Engine. All rights reserved.</span>
        <div className="flex gap-4">
          <Link to="/" className="hover:text-[#1C1814]">Home</Link>
          <Link to="/login" className="hover:text-[#1C1814]">Student Login</Link>
        </div>
      </footer>
    </div>
  );
}

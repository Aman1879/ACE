import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Mail,
  Lock,
  Terminal,
  Flame,
  ShieldCheck,
  Sparkles,
  Code2,
  Cpu,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { EASE_PREMIUM, LeetCodeRing } from '../../components/common/MotionPrimitives';
import BrandLogo from '../../components/common/BrandLogo';
import ForgotPasswordModal from '../../components/auth/ForgotPasswordModal';
import heroWorkspace8k from '../../assets/hero-workspace-8k.webp';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const registeredEmail = queryParams.get('email') || '';
  const isJustRegistered = queryParams.get('registered') === 'true';

  const [formData, setFormData] = useState({
    email: registeredEmail || '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [previewTab, setPreviewTab] = useState('submission'); // 'submission' | 'mastery'
  const [showForgotModal, setShowForgotModal] = useState(false);

  const from = isJustRegistered
    ? '/onboarding'
    : location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.email || !formData.password) {
      setError('Please fill in both email and password.');
      return;
    }

    try {
      setLoading(true);
      const loggedUser = await login(formData.email, formData.password);
      const isSchoolUser = String(
        loggedUser?.studentType || loggedUser?.profile?.studentType || ''
      )
        .toLowerCase()
        .includes('school');
      const landingTarget = location.state?.from?.pathname
        ? location.state.from.pathname
        : isSchoolUser
        ? '/dashboard/school-practice?mode=problems'
        : isJustRegistered
        ? '/onboarding'
        : '/dashboard';
      toast.success('Welcome back to ACE!');
      navigate(landingTarget, { replace: true });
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
    setFormData({
      email: 'aman.kumar@iitd.ac.in',
      password: 'Password123!',
    });
    toast.success('Demo student credentials filled! Click Sign In.');
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col lg:flex-row">
      {/* ─── Left Column: Warm Architectural Espresso Studio matching Hero Room ── */}
      <div className="hidden lg:flex lg:w-[50%] bg-[#171310] text-[#F7F4EE] p-10 xl:p-14 flex-col justify-between relative overflow-hidden border-r border-[#2B231C]">
        {/* Atmospheric Subtle Backdrop of the Studio Room */}
        <img
          src={heroWorkspace8k}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-[0.14] pointer-events-none select-none"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 75% 75% at 62% 28%, rgba(216,182,146,0.12) 0%, rgba(23,19,16,0.88) 65%, rgba(16,13,10,0.96) 100%)',
          }}
        />

        {/* Top Branding Bar */}
        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" className="flex items-center group">
            <BrandLogo
              variant="horizontal"
              theme="dark"
              size="lg"
              className="group-hover:scale-105 transition-transform"
            />
          </Link>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-[11px] font-mono text-[#D4CCC2]">
            <span className="w-2 h-2 rounded-full bg-[#57C76F] animate-pulse" />
            <span>Live Cloud Sync</span>
          </div>
        </div>

        {/* Center Interactive Coding Telemetry Preview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_PREMIUM }}
          className="relative z-10 max-w-lg mx-auto w-full space-y-6 my-auto py-8"
        >
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#9F8566]/20 border border-[#D8B692]/30 text-[11px] font-bold text-[#E1B683]">
              <Terminal className="w-3.5 h-3.5" />
              <span>ARCHITECTURAL STUDY STUDIO</span>
            </div>
            <h2 className="font-serif text-3xl xl:text-4xl font-semibold tracking-tight leading-[1.14] text-[#F7F4EE]">
              Code. Ship.{' '}
              <span className="text-[#D8B692]">Verify Your Proof.</span>
            </h2>
            <p className="text-sm text-[#C4BCB2] leading-relaxed">
              Sign in to sync your LeetCode progress, track GitHub commit streaks, and share a calm, recruiter-ready portfolio.
            </p>
          </div>

          {/* Interactive Espresso-Themed Studio Card */}
          <div className="rounded-2xl bg-[#1F1A15]/95 border border-[#362D24] shadow-studio overflow-hidden backdrop-blur-xl">
            {/* Window Header + Tabs */}
            <div className="flex items-center justify-between px-4 py-3 bg-[#15110E] border-b border-white/10">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                <span className="ml-2 text-[11px] font-mono text-[#A89E92]">
                  ace_workspace.studio
                </span>
              </div>

              <div className="flex items-center bg-[#241E19] p-0.5 rounded-lg border border-white/5">
                {[
                  { id: 'submission', label: 'Submission', icon: Code2 },
                  { id: 'mastery', label: 'Mastery Ring', icon: Cpu },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = previewTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPreviewTab(tab.id)}
                      className={`relative px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1.5 transition-colors ${
                        active ? 'text-[#F7F4EE]' : 'text-[#9E9488] hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="loginStudioTab"
                          className="absolute inset-0 bg-[#9F8566]/35 border border-[#D8B692]/25 rounded-md"
                          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                        />
                      )}
                      <Icon className="w-3 h-3 relative z-10 text-[#E1B683]" />
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Body */}
            <div className="p-5">
              <AnimatePresence mode="wait">
                {previewTab === 'submission' ? (
                  <motion.div
                    key="submission"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#57C76F]/15 text-[#57C76F] border border-[#57C76F]/30 text-xs font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Accepted
                        </span>
                        <span className="text-xs font-mono text-gray-300">
                          #42 Trapping Rain Water
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-[#FFA116]">Hard · Go 1.22</span>
                    </div>

                    {/* Code snippet */}
                    <div className="rounded-xl bg-[#15110E] border border-white/5 p-3.5 font-mono text-[11px] leading-relaxed text-gray-300 space-y-0.5">
                      <div>
                        <span className="text-gray-600 select-none mr-3">01</span>
                        <span className="text-purple-400">func</span>{' '}
                        <span className="text-blue-400">trap</span>(height []
                        <span className="text-amber-300">int</span>){' '}
                        <span className="text-amber-300">int</span> {'{'}
                      </div>
                      <div>
                        <span className="text-gray-600 select-none mr-3">02</span>
                        {'  '}l, r, res := <span className="text-emerald-400">0</span>,{' '}
                        <span className="text-blue-300">len</span>(height)-
                        <span className="text-emerald-400">1</span>,{' '}
                        <span className="text-emerald-400">0</span>
                      </div>
                      <div>
                        <span className="text-gray-600 select-none mr-3">03</span>
                        {'  '}
                        <span className="text-purple-400">for</span> l &lt; r {'{'}
                      </div>
                      <div>
                        <span className="text-gray-600 select-none mr-3">04</span>
                        {'    '}res += <span className="text-blue-300">maxWaterAtPointer</span>(&amp;l, &amp;r)
                      </div>
                      <div>
                        <span className="text-gray-600 select-none mr-3">05</span>
                        {'  '}
                        {'}'}
                      </div>
                      <div>
                        <span className="text-gray-600 select-none mr-3">06</span>
                        {'  '}
                        <span className="text-purple-400">return</span> res
                      </div>
                    </div>

                    {/* Metrics Strip */}
                    <div className="grid grid-cols-3 gap-2.5 text-center">
                      <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5">
                        <span className="text-[10px] text-gray-400 block">Runtime</span>
                        <span className="text-xs font-mono font-bold text-[#57C76F]">
                          3 ms (98.4%)
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5">
                        <span className="text-[10px] text-gray-400 block">Streak</span>
                        <span className="text-xs font-mono font-bold text-[#FFA116]">
                          Day 27 🔥
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5">
                        <span className="text-[10px] text-gray-400 block">Reward</span>
                        <span className="text-xs font-mono font-bold text-white">
                          +18 XP · +4 ACE Coins
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="mastery"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="flex items-center gap-6 py-1"
                  >
                    <LeetCodeRing
                      easy={182}
                      medium={214}
                      hard={42}
                      total={438}
                      size={128}
                      strokeWidth={9}
                      dark
                      label="Solved"
                    />
                    <div className="flex-1 space-y-2.5">
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-[#57C76F] font-semibold">Easy</span>
                          <span className="font-mono text-gray-300">182 / 830</span>
                        </div>
                        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full bg-[#57C76F] w-[62%] rounded-full" />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-[#FFA116] font-semibold">Medium</span>
                          <span className="font-mono text-gray-300">214 / 1720</span>
                        </div>
                        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full bg-[#FFA116] w-[48%] rounded-full" />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-red-400 font-semibold">Hard</span>
                          <span className="font-mono text-gray-300">42 / 750</span>
                        </div>
                        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full bg-red-400 w-[26%] rounded-full" />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Feature Checks */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            {[
              'Automatic LeetCode, GitHub & Codeforces sync',
              'Daily streak & XP reward ledger',
              'One-click ATS resume exports',
              'Shareable recruiter URL (/u/you)',
            ].map((item, idx) => (
              <div key={idx} className="flex items-center gap-2 text-xs text-gray-300">
                <CheckCircle2 className="w-4 h-4 text-[#57C76F] shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Bottom Copyright */}
        <div className="relative z-10 flex items-center justify-between text-xs text-gray-500">
          <span>© {new Date().getFullYear()} ACE Engine</span>
          <span className="font-mono text-[11px] flex items-center gap-1.5 text-gray-400">
            <ShieldCheck className="w-3.5 h-3.5 text-[#57C76F]" />
            JWT + Bcrypt Secured
          </span>
        </div>
      </div>

      {/* ─── Right Column: Warm Parchment Auth Workspace ─────────────────────── */}
      <div className="w-full lg:w-[50%] bg-[#FAF7F2] bg-studio-grid flex flex-col justify-between p-5 sm:p-10 relative">
        {/* Top bar */}
        <div className="flex items-center justify-between max-w-md mx-auto w-full">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#645D54] hover:text-[#1C1814] px-3 py-1.5 rounded-full bg-white border border-[#E6DFD3] shadow-sm transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>

          <Link
            to="/register"
            className="text-xs font-bold text-[#9F8566] hover:text-[#785F42] hover:underline flex items-center gap-1"
          >
            <span>New Student?</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Center Card */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_PREMIUM }}
          className="w-full max-w-md mx-auto my-8 bg-[#FFFEFC] backdrop-blur-xl rounded-3xl border border-[#E6DFD3] shadow-studio p-7 sm:p-10 space-y-6"
        >
          <div>
            <Link to="/" className="inline-flex lg:hidden items-center gap-2 mb-5">
              <BrandLogo size="md" />
              <span className="font-serif font-semibold text-xl text-[#1C1814] tracking-tight">ACE</span>
            </Link>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF3E8] border border-[#E1C29B] text-[10px] font-extrabold text-[#8A6E4E] uppercase tracking-wider mb-3">
              <Flame className="w-3 h-3 text-[#FF6B00] fill-[#FF6B00]" />
              <span>Student Access Portal</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-[2rem] font-semibold text-[#1C1814] tracking-tight">
              Welcome back
            </h1>
            <p className="text-sm text-[#645D54] mt-1.5">
              Sign in to continue your streak and enter your ACE studio.
            </p>
          </div>

          <AnimatePresence>
            {isJustRegistered && (
              <motion.div
                initial={{ opacity: 0, height: 0, scale: 0.96 }}
                animate={{ opacity: 1, height: 'auto', scale: 1 }}
                exit={{ opacity: 0, height: 0 }}
                className="p-4 rounded-2xl bg-[#F3FBF3] border border-[#57C76F]/40 text-emerald-900 text-xs font-semibold flex items-start gap-3 shadow-2xs"
              >
                <CheckCircle2 className="w-5 h-5 text-[#57C76F] shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold text-sm block text-emerald-950">
                    Registration Complete! 🎉
                  </span>
                  <span className="text-emerald-800 leading-relaxed block mt-0.5">
                    Your ACE student account &amp; Genesis Kit (+100 XP, 50 ACE Coins) are ready. Enter your password to sign in and activate Day 1.
                  </span>
                </div>
              </motion.div>
            )}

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

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">College / Student Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="aman.kumar@iitd.ac.in"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="label !mb-0">Password</label>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(true)}
                  className="text-xs font-bold text-[#FF6B00] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="Enter your password"
                  className="input-field pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#1B1B1B] transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full !py-3.5 text-sm font-semibold group"
            >
              <span>{loading ? 'Authenticating...' : 'Sign In to Studio'}</span>
              {!loading && (
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              )}
            </button>
          </form>

          {/* Quick Demo Fill */}
          <div className="pt-4 border-t border-[#E6DFD3] space-y-3">
            <div className="flex items-center justify-between text-[11px] text-[#645D54]">
              <span className="font-semibold">Instant Preview Account</span>
              <button
                type="button"
                onClick={fillDemoStudent}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF7F2] border border-[#E6DFD3] hover:bg-[#FAF3E8] hover:border-[#9F8566] hover:text-[#785F42] font-bold text-[#1C1814] transition-colors"
              >
                <Sparkles className="w-3 h-3 text-[#9F8566]" />
                <span>Fill Demo Student</span>
              </button>
            </div>

            <p className="text-center text-xs text-[#645D54]">
              Don't have an account yet?{' '}
              <Link to="/register" className="font-bold text-[#9F8566] hover:text-[#785F42] hover:underline">
                Create free account →
              </Link>
            </p>
          </div>
        </motion.div>

        <div className="text-center text-[11px] text-gray-400">
          Protected by ACE Academic Integrity &amp; 256-bit JWT Encryption
        </div>
      </div>

      <ForgotPasswordModal
        isOpen={showForgotModal}
        onClose={() => setShowForgotModal(false)}
        initialEmail={formData.email}
        onSuccessEmail={(recoveredEmail) =>
          setFormData((prev) => ({
            ...prev,
            email: recoveredEmail || prev.email,
            password: '',
          }))
        }
      />
    </div>
  );
}

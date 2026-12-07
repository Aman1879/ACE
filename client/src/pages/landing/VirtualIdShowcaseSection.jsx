import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  useAnimationControls,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import QRCode from 'qrcode';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  GraduationCap,
  QrCode,
  ScanLine,
  School,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import Avatar from '../../components/common/Avatar';
import { FadeIn } from '../../components/common/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useAuthModal } from '../../context/AuthModalContext';

const EXAMPLE_PASSES = {
  college: {
    key: 'college',
    label: 'College Pass',
    trackBadge: 'Engineering & Career Track',
    name: 'Aarav Verma',
    role: 'B.Tech Computer Science · AI/ML',
    aceId: '1260001',
    batch: 'Batch 2027',
    institutionLabel: 'College',
    institution: 'IIT Delhi',
    username: 'aarav-verma',
    streak: '42d Streak',
  },
  school: {
    key: 'school',
    label: 'School Pass',
    trackBadge: 'School Foundation Track',
    name: 'Ananya Sharma',
    role: 'Class 10 CBSE · STEM Olympiad',
    aceId: '1260002',
    batch: 'Batch 2026-27',
    institutionLabel: 'School',
    institution: 'Delhi Public School, R.K. Puram',
    username: 'ananya-sharma',
    streak: '28d Streak',
  },
};

export default function VirtualIdShowcaseSection({ track = 'college' }) {
  const { user, isAuthenticated } = useAuth();
  const { openRegister } = useAuthModal();
  const isSchoolTrack = track === 'school';
  const [selectedPreset, setSelectedPreset] = useState(() =>
    isAuthenticated && user ? 'live' : track
  );
  const [qrUrl, setQrUrl] = useState('');
  const [isHovered, setIsHovered] = useState(false);

  const pendulumControls = useAnimationControls();
  const sectionRef = useRef(null);
  const stageRef = useRef(null);

  const isLiveUserSchool = String(
    user?.studentType || user?.profile?.studentType || ''
  )
    .toLowerCase()
    .includes('school');

  const liveUserPass =
    isAuthenticated && user
      ? {
          key: 'live',
          label: 'Your Live Pass',
          trackBadge: isLiveUserSchool
            ? 'School Foundation Track'
            : 'Engineering & Career Track',
          name: user.name || 'ACE Student',
          role:
            user.profile?.headline ||
            (isLiveUserSchool
              ? 'School Explorer · Daily Growth'
              : 'Software & Engineering Scholar'),
          aceId: user.aceId || '1260001',
          batch: user.graduationYear ? `Batch ${user.graduationYear}` : 'Batch 2027',
          institutionLabel: isLiveUserSchool ? 'School' : 'College',
          institution: user.college || 'ACE Partner Campus',
          username: user.username || 'student',
          avatar: user.avatar,
          streak: `${user.streak?.current || 1}d Streak`,
        }
      : null;

  const activePass =
    selectedPreset === 'live' && liveUserPass
      ? liveUserPass
      : EXAMPLE_PASSES[selectedPreset] || EXAMPLE_PASSES.college;

  useEffect(() => {
    const liveTrack = isLiveUserSchool ? 'school' : 'college';
    if (liveUserPass && liveTrack === track) {
      setSelectedPreset('live');
    } else {
      setSelectedPreset(track);
    }
  }, [track, Boolean(liveUserPass), isLiveUserSchool]);

  useEffect(() => {
    let cancelled = false;
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://ace-engine.app';
    const targetUrl = `${origin}/u/${activePass.username}?aceId=${activePass.aceId}`;

    QRCode.toDataURL(targetUrl, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#1C1814',
        light: '#FAF7F2',
      },
    })
      .then((dataUrl) => {
        if (!cancelled) setQrUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setQrUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [activePass.username, activePass.aceId]);

  // Continuous smooth scroll-linked lanyard & pendulum motion
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 95,
    damping: 20,
    mass: 0.85,
  });

  // Gentle scroll swing around the top clasp anchor attached to Discover box
  const scrollPendulumZ = useTransform(smoothScroll, [0, 0.35, 0.55, 1], [-5.5, 1.8, -1.2, 3.8]);
  const glossTranslateX = useTransform(smoothScroll, [0.1, 0.9], ['-45%', '45%']);
  const strapSlightStretch = useTransform(smoothScroll, [0, 0.5, 1], [0.985, 1.02, 0.995]);

  // Interactive pointer / hover tilt around clasp pivot
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const smoothX = useSpring(pointerX, { stiffness: 165, damping: 16, mass: 0.8 });
  const smoothY = useSpring(pointerY, { stiffness: 165, damping: 16, mass: 0.8 });

  const hoverRotateY = useTransform(smoothX, [-1, 1], [-13, 13]);
  const hoverRotateX = useTransform(smoothY, [-1, 1], [9, -9]);
  const hoverSwingZ = useTransform(smoothX, [-1, 1], [-4.5, 4.5]);
  const shadowScale = useTransform(smoothY, [-1, 1], [0.92, 1.08]);

  const handlePointerMove = (e) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerX.set(Math.max(-1, Math.min(1, nx)));
    pointerY.set(Math.max(-1, Math.min(1, ny)));
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    pointerX.set(0);
    pointerY.set(0);
  };

  const triggerTouchShake = () => {
    pendulumControls.start({
      rotate: [0, 5.2, -4.4, 2.7, -1.3, 0],
      transition: { duration: 0.95, ease: 'easeOut' },
    });
  };

  const presetButtons = [
    ...(liveUserPass
      ? [{ key: 'live', label: 'Your Live Pass', icon: ShieldCheck }]
      : []),
    { key: 'college', label: 'College Example', icon: GraduationCap },
    { key: 'school', label: 'School Example', icon: School },
  ];

  return (
    <section
      ref={sectionRef}
      id="virtual-id"
      className="relative min-h-[calc(100vh-4rem)] pt-0 pb-20 sm:pb-28 bg-gradient-to-b from-[#FAF7F2] via-[#F4EEE4] to-[#FAF7F2] text-[#1C1814] border-b border-[#E8E2D8] overflow-x-clip"
    >
      {/* Subtle architectural warmth + grid continuing seamlessly from DiscoverSection */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.42]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 70% 52%, rgba(216,182,146,0.26), transparent 46%), radial-gradient(circle at 18% 72%, rgba(255,107,0,0.07), transparent 40%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(159,133,102,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(159,133,102,0.14) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />

      <div className="relative max-w-7xl mx-auto w-full px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-start">
          {/* Left Editorial Details & Controls (Order 2 on mobile so card clings straight to dark box above!) */}
          <div className="order-2 lg:order-1 lg:col-span-5 space-y-6 pt-2 lg:pt-24">
            <FadeIn inView>
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1C1814] text-[#D8B692] text-[11px] font-bold uppercase tracking-[0.18em]">
                <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
                Official ACE Virtual Credential
              </span>
            </FadeIn>

            <FadeIn inView delay={0.05}>
              <h2 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-black tracking-tight text-[#171310] leading-[1.09]">
                Directly anchored to your{' '}
                <span className="text-[#9F8566]">verifiable ACE ID</span> pass.
              </h2>
            </FadeIn>

            <FadeIn inView delay={0.1}>
              <p className="text-[15px] sm:text-base text-[#5C544B] leading-relaxed">
                {isSchoolTrack
                  ? 'Every Class 3–10 school scholar receives a scannable ACE School ID card anchored to solved problems, exam milestones, and daily study streaks.'
                  : 'Every student milestone flows straight from classroom effort into one scannable credential — stamped with your official ACE ID, institution batch, and live QR verification link.'}
              </p>
            </FadeIn>

            {/* Example Track Switcher */}
            <FadeIn inView delay={0.15}>
              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8E857B]">
                  Preview Pass Format
                </p>
                <div className="flex flex-wrap gap-2">
                  {presetButtons.map((btn) => {
                    const Icon = btn.icon;
                    const active = activePass.key === btn.key;
                    return (
                      <button
                        key={btn.key}
                        type="button"
                        onClick={() => {
                          setSelectedPreset(btn.key);
                          triggerTouchShake();
                        }}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                          active
                            ? 'bg-[#171310] text-[#FAF7F2] border-[#171310] shadow-md shadow-[#171310]/15'
                            : 'bg-white/85 text-[#5C544B] border-[#DDD3C5] hover:border-[#9F8566] hover:text-[#171310]'
                        }`}
                      >
                        <Icon
                          className={`w-3.5 h-3.5 ${
                            active ? 'text-[#FF6B00]' : 'text-[#9F8566]'
                          }`}
                        />
                        {btn.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </FadeIn>

            {/* Key Credential Highlights */}
            <FadeIn inView delay={0.2}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="rounded-2xl bg-white/85 backdrop-blur-sm border border-[#E6DDD0] p-4 shadow-sm">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#171310]">
                    <BadgeCheck className="w-4 h-4 text-[#57C76F]" />
                    Official ACE ID
                  </div>
                  <p className="text-xs text-[#6E655B] mt-1.5 leading-relaxed">
                    Uniquely issued for every student alongside your batch,
                    institution, and academic track.
                  </p>
                </div>

                <div className="rounded-2xl bg-white/85 backdrop-blur-sm border border-[#E6DDD0] p-4 shadow-sm">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#171310]">
                    <QrCode className="w-4 h-4 text-[#FF6B00]" />
                    Built-In QR Scanner
                  </div>
                  <p className="text-xs text-[#6E655B] mt-1.5 leading-relaxed">
                    Anyone scanning the badge opens your live profile, projects,
                    and verified skills.
                  </p>
                </div>
              </div>
            </FadeIn>

            <FadeIn inView delay={0.25}>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {isAuthenticated ? (
                  <Link
                    to="/dashboard/profile"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#171310] text-[#FAF7F2] text-sm font-bold hover:bg-[#2A221B] transition-all shadow-lg shadow-[#171310]/15 group"
                  >
                    View Your Live ID Card
                    <ArrowRight className="w-4 h-4 text-[#FF6B00] group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => openRegister()}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#171310] text-[#FAF7F2] text-sm font-bold hover:bg-[#2A221B] transition-all shadow-lg shadow-[#171310]/15 group cursor-pointer"
                  >
                    Claim Your ACE ID
                    <ArrowRight className="w-4 h-4 text-[#FF6B00] group-hover:translate-x-0.5 transition-transform" />
                  </button>
                )}
                <Link
                  to={`/u/${activePass.username}`}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white border border-[#DCD2C3] text-sm font-bold text-[#1C1814] hover:border-[#9F8566] transition-all"
                >
                  <ScanLine className="w-4 h-4 text-[#9F8566]" />
                  Preview Public Profile
                </Link>
              </div>
            </FadeIn>
          </div>

          {/* Right Hanging Lanyard & Laminated ID Card Attached Straight to Box Above (Order 1 on mobile) */}
          <div className="order-1 lg:order-2 lg:col-span-7 flex flex-col items-center">
            <div
              ref={stageRef}
              onPointerMove={handlePointerMove}
              onPointerEnter={() => setIsHovered(true)}
              onPointerLeave={handlePointerLeave}
              onClick={triggerTouchShake}
              style={{ perspective: 1400 }}
              className="relative w-full max-w-[480px] flex flex-col items-center select-none cursor-grab active:cursor-grabbing pb-12"
            >
              {/* TOP MOUNTING DOCK: Seated flush (-mt-[1px]) against bottom edge of DiscoverSection's dark box */}
              <div className="relative z-30 -mt-[1px] flex flex-col items-center pointer-events-none">
                {/* Dark anodized mounting bracket attached under "From Classroom Effort to Verifiable Proof" */}
                <div className="relative w-24 h-4 rounded-b-xl bg-gradient-to-b from-[#161310] via-[#261E18] to-[#3A2E24] border-x border-b border-white/15 shadow-[0_6px_14px_rgba(22,19,16,0.35)] flex items-center justify-between px-2.5">
                  {/* Left & right satin brass mounting bolts */}
                  <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-br from-[#F3DEC0] to-[#8C6D46] shadow-inner" />
                  <span className="w-9 h-1 rounded-full bg-[#120F0C] border-b border-white/15" />
                  <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-br from-[#F3DEC0] to-[#8C6D46] shadow-inner" />
                </div>
                {/* Brushed steel upper keeper ring emerging from the dark box mount */}
                <div className="w-12 h-2.5 -mt-0.5 rounded-b-md bg-gradient-to-r from-[#8E857B] via-[#F2EDE6] to-[#7A7168] border-x border-b border-[#5C544B]/70 shadow-sm" />
              </div>

              {/* CONTINUOUS PENDULUM ASSEMBLY (Scroll + Hover + Touch Shake anchored strictly at top dock) */}
              <motion.div
                style={{
                  rotate: scrollPendulumZ,
                  transformOrigin: '50% 0%',
                  transformStyle: 'preserve-3d',
                }}
                className="relative z-20 flex flex-col items-center -mt-1"
              >
                <motion.div
                  animate={pendulumControls}
                  style={{
                    transformOrigin: '50% 0%',
                    transformStyle: 'preserve-3d',
                  }}
                  className="flex flex-col items-center"
                >
                {/* Woven Double-Layer Satin Lanyard Strap Hanging Down */}
                <motion.div
                  style={{ scaleY: strapSlightStretch, transformOrigin: 'top center' }}
                  className="relative flex flex-col items-center pointer-events-none"
                >
                  {/* Subtle rear return ribbon behind primary strap for realistic draped depth */}
                  <div
                    aria-hidden="true"
                    className="absolute top-0 left-1/2 -translate-x-[36%] w-[44px] h-[142px] sm:h-[164px] rounded-b-sm bg-gradient-to-b from-[#3E2F23] via-[#5B4533] to-[#261D15] opacity-90 shadow-md"
                    style={{
                      transform: 'rotate(-5.5deg)',
                      transformOrigin: 'top center',
                    }}
                  />

                  {/* Primary Front Woven Lanyard Ribbon */}
                  <div
                    className="relative w-[48px] sm:w-[52px] h-[142px] sm:h-[164px] overflow-hidden shadow-[0_12px_24px_rgba(23,19,16,0.28)] border-x border-[#463628]"
                    style={{
                      background:
                        'linear-gradient(90deg, #171310 0%, #2B2119 18%, #3B2D21 50%, #2B2119 82%, #171310 100%)',
                    }}
                  >
                    {/* Fine Diagonal Nylon/Satin Twill Weave Texture */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 opacity-25"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(-45deg, rgba(216,182,146,0.35) 0px, rgba(216,182,146,0.35) 1px, transparent 1px, transparent 4px)',
                      }}
                    />
                    {/* Fine Stitched Gold Edge Piping */}
                    <div className="absolute inset-y-0 left-[3px] w-[1px] border-l border-dashed border-[#D8B692]/45" />
                    <div className="absolute inset-y-0 right-[3px] w-[1px] border-r border-dashed border-[#D8B692]/45" />

                    {/* Woven Slogan Text Along Strap */}
                    <div className="relative h-full flex items-center justify-center">
                      <span
                        className="text-[8.5px] sm:text-[9px] font-black uppercase tracking-[0.26em] text-[#E6C7A3] whitespace-nowrap drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]"
                        style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                      >
                        ACE • CAREER ENGINE
                      </span>
                    </div>

                    {/* Top Shadow Cast by Dark Box Overhang */}
                    <div className="absolute top-0 inset-x-0 h-5 bg-gradient-to-b from-black/55 to-transparent" />
                    {/* Bottom Taper Fold Shadow Above Crimp */}
                    <div className="absolute bottom-0 inset-x-0 h-6 bg-gradient-to-t from-black/60 to-transparent" />
                  </div>

                  {/* Sewn Folded Taper Loop + Horizontal Bar-Tack Stitch */}
                  <div className="relative z-10 -mt-1 w-[40px] sm:w-[44px] h-5 bg-gradient-to-b from-[#2A2018] to-[#171310] rounded-b-lg border border-[#4E3C2D] shadow-md flex items-center justify-center">
                    <div className="w-7 h-[1.5px] border-t border-dashed border-[#D8B692]/75" />
                  </div>
                </motion.div>

                {/* ATTACHED HARDWARE JOINT + FROSTED LAMINATED ACE CARD (3D Hover & Scroll Pivot) */}
                <motion.div
                  style={{
                    rotateX: hoverRotateX,
                    rotateY: hoverRotateY,
                    rotateZ: hoverSwingZ,
                    transformOrigin: '50% 6px',
                    transformStyle: 'preserve-3d',
                  }}
                  animate={{
                    y: isHovered ? -3 : 0,
                  }}
                  transition={{ type: 'spring', stiffness: 200, damping: 18 }}
                  className="relative z-20 -mt-1 flex flex-col items-center"
                >
                  {/* Realistic Brushed Steel D-Ring + Crimped Clamp + Swivel Lobster Clasp Hooking Card */}
                  <div className="relative z-30 -mb-6 flex flex-col items-center pointer-events-none">
                    {/* Upper D-Ring Loop */}
                    <div className="w-8 h-3.5 rounded-full border-[3px] border-[#CFC7BD] shadow-[0_2px_4px_rgba(0,0,0,0.35),inset_0_1px_1px_rgba(255,255,255,0.9)] bg-transparent" />

                    {/* Matte Charcoal Crimped Clamp with Brass Stud */}
                    <div className="relative -mt-1.5 w-11 h-7 rounded-md bg-gradient-to-b from-[#34302C] via-[#1C1814] to-[#120F0D] border border-white/15 shadow-[0_6px_12px_rgba(0,0,0,0.4)] flex items-center justify-center">
                      <div className="w-3 h-3 rounded-full bg-gradient-to-br from-[#F4E1C5] via-[#C19E72] to-[#5E482F] border border-white/40 shadow-inner" />
                    </div>

                    {/* Swivel Hook Jaw Entering the Card's Punched Slot */}
                    <svg
                      viewBox="0 0 48 34"
                      aria-hidden="true"
                      className="w-10 h-7 -mt-1 drop-shadow-[0_4px_6px_rgba(0,0,0,0.32)]"
                    >
                      <defs>
                        <linearGradient id="steelClaspGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#FFFFFF" />
                          <stop offset="35%" stopColor="#D6CFC7" />
                          <stop offset="75%" stopColor="#7A7168" />
                          <stop offset="100%" stopColor="#EAE4DC" />
                        </linearGradient>
                      </defs>
                      <rect x="19" y="0" width="10" height="6" rx="2" fill="url(#steelClaspGrad)" stroke="#524A42" strokeWidth="0.9" />
                      <path
                        d="M 24 6 C 32 6, 35 13, 33 20 C 31 27, 25 30, 21 29 C 16 28, 14 22, 16 17 L 20 18.5 C 19.5 21.5, 20.5 24, 23 24.5 C 26 25, 29 22.5, 29.5 18.5 C 30 14, 27.5 10.5, 23.5 10.5 C 20.5 10.5, 18.5 12, 18 14.5 L 14.5 13.5 C 15.5 9, 19.5 6, 24 6 Z"
                        fill="url(#steelClaspGrad)"
                        stroke="#524A42"
                        strokeWidth="1"
                      />
                    </svg>
                  </div>

                  {/* Frosted Polycarbonate Protective Card Holder Frame */}
                  <div className="relative p-2 sm:p-2.5 rounded-[28px] bg-gradient-to-b from-[#F1ECE3] via-[#E5DDD0] to-[#D8CEC0] border border-white/80 shadow-[0_32px_68px_-14px_rgba(23,19,16,0.34),0_8px_20px_rgba(159,133,102,0.18),inset_0_1px_1px_rgba(255,255,255,0.9)]">
                    {/* Top Lanyard Slot Punch & Two Flanking Pinholes (Realistic Holder Top Rim) */}
                    <div className="relative z-20 flex items-center justify-center gap-3 pb-2 pt-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#B9AFA2] shadow-inner" />
                      <div className="w-16 h-3.5 rounded-full bg-[#FAF7F2] border border-[#BEB4A6] shadow-[inset_0_2px_4px_rgba(23,19,16,0.22)]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#B9AFA2] shadow-inner" />
                    </div>

                    {/* Inner Crisp Printed White ACE ID Card */}
                    <div className="relative w-[280px] sm:w-[316px] rounded-[20px] bg-white border border-[#E4DACB] overflow-hidden shadow-sm">
                      {/* Smooth Scroll + Hover Specular Laminated Sheen */}
                      <motion.div
                        aria-hidden="true"
                        style={{ x: glossTranslateX }}
                        className={`pointer-events-none absolute -inset-y-10 -left-1/2 w-[200%] z-30 transition-opacity duration-300 ${
                          isHovered ? 'opacity-90' : 'opacity-45'
                        }`}
                      >
                        <div
                          className="w-full h-full"
                          style={{
                            background:
                              'linear-gradient(115deg, transparent 35%, rgba(255,255,255,0.52) 48%, rgba(216,182,146,0.16) 53%, transparent 64%)',
                          }}
                        />
                      </motion.div>

                      {/* Top Geometric ACE Header Strip */}
                      <div className="relative h-12 bg-gradient-to-r from-[#171310] via-[#463526] to-[#9F8566]">
                        <div
                          aria-hidden="true"
                          className="absolute bottom-0 left-0 w-9 h-5 bg-[#FF6B00]"
                          style={{ clipPath: 'polygon(0 100%, 0 0, 100% 100%)' }}
                        />
                        <div
                          aria-hidden="true"
                          className="absolute bottom-0 right-0 w-9 h-5 bg-[#D8B692]"
                          style={{ clipPath: 'polygon(100% 100%, 100% 0, 0 100%)' }}
                        />
                        <div
                          aria-hidden="true"
                          className="absolute -bottom-[1px] left-1/2 -translate-x-1/2 w-52 h-6 bg-white"
                          style={{ clipPath: 'polygon(0 100%, 50% 0, 100% 100%)' }}
                        />
                      </div>

                      {/* Printed Card Body */}
                      <div className="relative z-20 px-5 pt-0.5 pb-4 flex flex-col items-center text-center">
                        <div className="flex flex-col items-center">
                          <BrandLogo variant="horizontal" theme="light" size="sm" />
                          <span className="mt-1 text-[8.5px] font-extrabold uppercase tracking-[0.2em] text-[#9F8566]">
                            {activePass.trackBadge}
                          </span>
                        </div>

                        {/* Centered Circular Photo Frame */}
                        <div className="relative mt-3 mb-2.5">
                          <div className="w-[92px] h-[92px] sm:w-[100px] sm:h-[100px] rounded-full p-1 bg-gradient-to-tr from-[#171310] via-[#9F8566] to-[#FF6B00] shadow-md">
                            <div className="w-full h-full rounded-full bg-[#FAF7F2] p-0.5 flex items-center justify-center overflow-hidden">
                              <Avatar
                                src={activePass.avatar}
                                name={activePass.name}
                                size="2xl"
                                className="!w-full !h-full !border-0 text-2xl"
                              />
                            </div>
                          </div>
                          <span
                            title="Verified Student Pass"
                            className="absolute -bottom-1 -right-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#171310] text-[#57C76F] text-[8.5px] font-black uppercase tracking-wider border-2 border-white shadow"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-[#57C76F]" />
                            Active
                          </span>
                        </div>

                        {/* Student Name & Track */}
                        <h3 className="text-lg sm:text-[21px] font-black tracking-tight text-[#171310] uppercase leading-tight">
                          {activePass.name}
                        </h3>
                        <p className="text-[11px] font-bold text-[#9F8566] tracking-wide mt-0.5">
                          {activePass.role}
                        </p>

                        <div className="w-24 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#9F8566] to-transparent my-2.5" />

                        {/* Info Block + Integrated Real Scannable QR Code */}
                        <div className="w-full grid grid-cols-12 gap-2.5 items-center text-left bg-[#FAF7F2] border border-[#EAE1D3] rounded-2xl p-2.5 sm:p-3">
                          <div className="col-span-7 space-y-1.5 text-[11px]">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-[#8E857B] font-semibold">ACE ID</span>
                              <span className="font-mono font-black text-[#171310] tracking-wider bg-[#EFE7DB] px-1.5 py-0.5 rounded">
                                {activePass.aceId}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-[#8E8566] font-semibold">Batch</span>
                              <span className="font-bold text-[#171310]">
                                {activePass.batch}
                              </span>
                            </div>
                            <div className="pt-0.5">
                              <span className="flex items-center gap-1 text-[9.5px] text-[#8E857B] font-semibold uppercase tracking-wider">
                                <Building2 className="w-3 h-3 text-[#9F8566]" />
                                {activePass.institutionLabel}
                              </span>
                              <p className="text-[11px] font-extrabold text-[#171310] leading-snug line-clamp-2 mt-0.5">
                                {activePass.institution}
                              </p>
                            </div>
                          </div>

                          {/* Real Scannable QR Code */}
                          <div className="col-span-5 flex flex-col items-center justify-center pl-2 border-l border-[#E6DDD0]">
                            <div className="w-[70px] h-[70px] sm:w-[78px] sm:h-[78px] rounded-xl bg-white p-1.5 border border-[#DDD3C5] shadow-sm flex items-center justify-center">
                              {qrUrl ? (
                                <img
                                  src={qrUrl}
                                  alt={`QR Scanner for ${activePass.name}`}
                                  className="w-full h-full object-contain rounded"
                                />
                              ) : (
                                <QrCode className="w-9 h-9 text-[#171310]" />
                              )}
                            </div>
                            <span className="mt-1 text-[8px] font-extrabold uppercase tracking-[0.14em] text-[#7A7168]">
                              Scan Profile
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Bottom Geometric ACE Accent Strip */}
                      <div className="relative h-8 bg-gradient-to-r from-[#9F8566] via-[#463526] to-[#171310]">
                        <div
                          aria-hidden="true"
                          className="w-full h-4 bg-white"
                          style={{ clipPath: 'polygon(0 0, 50% 100%, 100% 0)' }}
                        />
                        <div
                          aria-hidden="true"
                          className="absolute top-0 left-0 w-8 h-4 bg-[#FF6B00]"
                          style={{ clipPath: 'polygon(0 0, 0 100%, 100% 0)' }}
                        />
                        <div
                          aria-hidden="true"
                          className="absolute top-0 right-0 w-8 h-4 bg-[#D8B692]"
                          style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 0)' }}
                        />
                        <div className="absolute bottom-1.5 inset-x-0 flex items-center justify-center">
                          <span className="text-[8px] font-bold uppercase tracking-[0.22em] text-[#FAF7F2]/85">
                            Verified Student Credential • {activePass.streak}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
                </motion.div>
              </motion.div>

              {/* Dynamic Studio Floor Shadow Directly Below Hanging Card */}
              <motion.div
                style={{ scale: shadowScale }}
                aria-hidden="true"
                className="pointer-events-none mt-5 w-60 sm:w-68 h-6 rounded-full bg-[#171310]/18 blur-xl"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

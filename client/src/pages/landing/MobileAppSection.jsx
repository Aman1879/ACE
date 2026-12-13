import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  Briefcase,
  CalendarCheck2,
  Check,
  ClipboardCheck,
  Code2,
  Coins,
  Compass,
  Download,
  Flame,
  FolderOpen,
  Gamepad2,
  GraduationCap,
  Home,
  Plus,
  RotateCcw,
  Smartphone,
  Sparkles,
  Star,
  Target,
  Trophy,
  User as UserIcon,
  X,
} from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import { FadeIn } from '../../components/common/MotionPrimitives';
import {
  BuildFutureVisual,
  ProgressCelebrateVisual,
  SlideOneWatermark,
  StudyResourcesVisual,
} from '../../mobile/components/OnboardingIllustrations';
import welcomeCampusImg from '../../mobile/assets/welcome-campus.webp';

const APK_PUBLIC_PATH = '/downloads/ACE-Android.apk';

const PHONE_SCREENS = [
  { id: 'slide-1', label: '1 · Journey' },
  { id: 'slide-2', label: '2 · Study' },
  { id: 'slide-3', label: '3 · Progress' },
  { id: 'slide-4', label: '4 · Future' },
  { id: 'welcome', label: 'Welcome' },
  { id: 'app', label: 'App UI' },
];

export default function MobileAppSection({ track = 'college' }) {
  const isSchool = track === 'school';
  const [qrDataUrl, setQrDataUrl] = useState('');

  // Interactive phone screen state (0..3: Onboarding, 4: Welcome, 5: Dashboard UI)
  const [screenIdx, setScreenIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const [simTrack, setSimTrack] = useState(track);
  const [simTab, setSimTab] = useState('home'); // 'home' | 'explore' | 'notifications' | 'profile'
  const [simActionSheet, setSimActionSheet] = useState(false);
  const [simPresentToday, setSimPresentToday] = useState(false);

  const dragStartRef = useRef({ x: null, y: null });

  useEffect(() => {
    setSimTrack(track);
  }, [track]);

  useEffect(() => {
    let active = true;
    const targetUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${APK_PUBLIC_PATH}`
        : `https://acecarrer.netlify.app${APK_PUBLIC_PATH}`;

    QRCode.toDataURL(targetUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#1B1B1B', light: '#FFFDF8' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const goToScreen = (nextIdx) => {
    const clamped = Math.max(0, Math.min(PHONE_SCREENS.length - 1, nextIdx));
    if (clamped === screenIdx) return;
    setDirection(clamped > screenIdx ? 1 : -1);
    setSimActionSheet(false);
    setScreenIdx(clamped);
  };

  // Unified Pointer + Touch swipe handling so both mobile fingers and desktop mice can drag slides
  const handlePointerDown = (e) => {
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e) => {
    const { x, y } = dragStartRef.current;
    dragStartRef.current = { x: null, y: null };
    if (x === null || y === null) return;
    const dx = e.clientX - x;
    const dy = e.clientY - y;
    if (Math.abs(dx) < 38 || Math.abs(dx) < Math.abs(dy)) return;
    if (dx < 0 && screenIdx < PHONE_SCREENS.length - 1) {
      goToScreen(screenIdx + 1);
    } else if (dx > 0 && screenIdx > 0) {
      goToScreen(screenIdx - 1);
    }
  };

  const handleTouchStart = (e) => {
    const t = e.touches?.[0];
    if (t) dragStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e) => {
    const t = e.changedTouches?.[0];
    const { x, y } = dragStartRef.current;
    dragStartRef.current = { x: null, y: null };
    if (!t || x === null || y === null) return;
    const dx = t.clientX - x;
    const dy = t.clientY - y;
    if (Math.abs(dx) < 38 || Math.abs(dx) < Math.abs(dy)) return;
    if (dx < 0 && screenIdx < PHONE_SCREENS.length - 1) {
      goToScreen(screenIdx + 1);
    } else if (dx > 0 && screenIdx > 0) {
      goToScreen(screenIdx - 1);
    }
  };

  const renderPhoneContent = () => {
    // SLIDE 1: Empower Your Learning Journey
    if (screenIdx === 0) {
      return (
        <div className="relative flex-1 flex flex-col justify-between px-4 pt-2.5 pb-4 overflow-hidden bg-[#FFFDF8]">
          <SlideOneWatermark />
          <header className="relative z-10 flex items-center justify-between min-h-[32px]">
            <BrandLogo variant="horizontal" size="xs" />
            <span className="text-[10px] font-mono font-bold text-[#9F8566] px-2 py-0.5 rounded-full bg-[#FAF3E8] border border-[#EADBC8]">
              1 / 4
            </span>
          </header>

          <div className="relative z-10 my-auto py-3 space-y-3 text-left">
            <h3 className="font-serif text-[27px] leading-[1.08] font-bold tracking-tight text-[#1B1B1B]">
              <span className="block">Empower</span>
              <span className="block">
                Your <span className="text-[#9F8566]">Learning</span>
              </span>
              <span className="block">Journey</span>
            </h3>
            <p className="text-[12px] leading-relaxed text-[#5F584F] max-w-[225px]">
              Build skills, ace exams, and achieve your goals with ACE.
            </p>
            <button
              type="button"
              onClick={() => goToScreen(1)}
              aria-label="Phone Preview Next Slide"
              className="w-11 h-11 rounded-full bg-[#FF6B00] hover:bg-[#E86100] text-white flex items-center justify-center shadow-[0_8px_20px_rgba(255,107,0,0.34)] active:scale-95 transition-transform cursor-pointer"
            >
              <ArrowRight className="w-4 h-4 stroke-[2.4]" />
            </button>
          </div>

          <footer className="relative z-10 flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => goToScreen(4)}
              className="text-xs font-semibold text-[#5F584F] hover:text-[#1B1B1B] py-1 cursor-pointer"
            >
              Skip
            </button>
            <div className="flex items-center gap-1.5">
              {[0, 1, 2, 3].map((dot) => (
                <button
                  key={dot}
                  type="button"
                  aria-label={`Phone slide ${dot + 1}`}
                  onClick={() => goToScreen(dot)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    dot === 0 ? 'w-5 bg-[#FF6B00]' : 'w-1.5 bg-[#DFD6C9]'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => goToScreen(1)}
              className="text-xs font-bold text-[#1B1B1B] hover:text-[#FF6B00] py-1 cursor-pointer"
            >
              Next
            </button>
          </footer>
        </div>
      );
    }

    // SLIDES 2–4: Orbital Visuals Matching Exact Mobile App
    if (screenIdx >= 1 && screenIdx <= 3) {
      const slideMeta = [
        {
          idx: 1,
          title1: 'Smart Study',
          title2: 'Resources',
          desc: 'Access NCERT, PYQs, notes and mind maps – all in one place.',
          Visual: StudyResourcesVisual,
        },
        {
          idx: 2,
          title1: 'Track Your',
          title2: 'Progress',
          desc: 'Set goals, take mock tests, and celebrate your achievements.',
          Visual: ProgressCelebrateVisual,
        },
        {
          idx: 3,
          title1: 'Build Your',
          title2: 'Future',
          desc: 'Build daily streaks, earn ACE Coins, showcase projects and unlock career opportunities.',
          Visual: BuildFutureVisual,
        },
      ][screenIdx - 1];

      const ActiveVisual = slideMeta.Visual;
      const isLastOnboarding = screenIdx === 3;

      return (
        <div className="relative flex-1 flex flex-col justify-between px-3.5 pt-2.5 pb-4 overflow-hidden bg-[#FFFDF8]">
          <header className="relative z-10 flex items-center justify-between min-h-[32px] px-0.5">
            <BrandLogo variant="horizontal" size="xs" />
            <span className="text-[10px] font-mono font-bold text-[#9F8566] px-2 py-0.5 rounded-full bg-[#FAF3E8] border border-[#EADBC8]">
              {screenIdx + 1} / 4
            </span>
          </header>

          <div className="my-auto flex flex-col justify-between gap-0.5">
            <div className="transform scale-[0.75] sm:scale-[0.78] origin-center -my-7 pointer-events-none">
              <ActiveVisual />
            </div>

            <div className="px-1 space-y-1 text-left">
              <h3 className="font-serif text-[22px] leading-[1.08] font-bold tracking-tight text-[#1B1B1B]">
                <span className="block">{slideMeta.title1}</span>
                <span className="block text-[#9F8566]">{slideMeta.title2}</span>
              </h3>
              <p className="text-[11.5px] leading-relaxed text-[#5F584F]">
                {slideMeta.desc}
              </p>
            </div>
          </div>

          <footer className="flex items-center justify-between gap-2 px-1 pt-2">
            <button
              type="button"
              onClick={() => goToScreen(screenIdx - 1)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5F584F] hover:text-[#1B1B1B] py-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            <div className="flex items-center gap-1.5">
              {[0, 1, 2, 3].map((dot) => (
                <button
                  key={dot}
                  type="button"
                  aria-label={`Phone slide ${dot + 1}`}
                  onClick={() => goToScreen(dot)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    dot === screenIdx ? 'w-5 bg-[#FF6B00]' : 'w-1.5 bg-[#DFD6C9]'
                  }`}
                />
              ))}
            </div>

            {isLastOnboarding ? (
              <button
                type="button"
                onClick={() => goToScreen(4)}
                className="h-9 px-3.5 rounded-full bg-[#1B1B1B] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform cursor-pointer"
              >
                <span>Get Started</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => goToScreen(screenIdx + 1)}
                aria-label="Next"
                className="w-10 h-10 rounded-full bg-[#FF6B00] text-white flex items-center justify-center shadow-[0_6px_16px_rgba(255,107,0,0.3)] active:scale-95 transition-transform cursor-pointer"
              >
                <ArrowRight className="w-4 h-4 stroke-[2.3]" />
              </button>
            )}
          </footer>
        </div>
      );
    }

    // SCREEN 5: Welcome to ACE
    if (screenIdx === 4) {
      return (
        <div className="relative flex-1 flex flex-col justify-between overflow-hidden px-4 pt-4 pb-5 bg-[#FFFDF8]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -left-10 w-28 h-28 rounded-br-[64px] bg-[#FF6B00]/16"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -right-8 w-32 h-28 rounded-tl-[64px] bg-[#57C76F]/20 z-10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] overflow-hidden"
          >
            <img
              src={welcomeCampusImg}
              alt=""
              className="w-full h-full object-cover object-bottom opacity-45"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#FFFDF8] via-[#FFFDF8]/72 to-[#FFFDF8]/90" />
          </div>

          <header className="relative z-20 flex items-center justify-between">
            <button
              type="button"
              onClick={() => goToScreen(0)}
              className="text-[11px] font-semibold text-[#5F584F] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Slides
            </button>
            <BrandLogo variant="horizontal" size="xs" />
            <span className="w-10" />
          </header>

          <div className="relative z-20 my-auto text-center space-y-5">
            <div className="space-y-1">
              <h3 className="font-serif text-[26px] font-bold text-[#1B1B1B] leading-tight">
                Welcome to ACE
              </h3>
              <p className="text-xs font-medium text-[#5F584F]">
                Your Academic &amp; Career Companion
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Learn &', sub: 'Practice', icon: BookOpen, cls: 'bg-[#1B1B1B] text-white' },
                { label: 'Track', sub: 'Medals', icon: Trophy, cls: 'bg-[#FFF1E6] text-[#FF6B00]' },
                { label: 'Explore', sub: 'Careers', icon: Briefcase, cls: 'bg-[#EEFBF1] text-[#2E8F43]' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.sub} className="flex flex-col items-center gap-1.5">
                    <span className={`w-10 h-10 rounded-full flex items-center justify-center shadow-sm ${item.cls}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-[10px] font-semibold text-[#3A3530] leading-tight">
                      {item.label}
                      <br />
                      {item.sub}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <footer className="relative z-20 space-y-2.5">
            <button
              type="button"
              onClick={() => goToScreen(5)}
              className="w-full h-11 rounded-full bg-[#FF6B00] hover:bg-[#E86100] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-[0_8px_18px_rgba(255,107,0,0.3)] active:scale-[0.98] transition-transform cursor-pointer"
            >
              <span>Preview Live App Interface</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <a
              href={APK_PUBLIC_PATH}
              download="ACE-Android.apk"
              className="w-full h-11 rounded-full bg-white/95 border border-[#DFD6C9] text-[#1B1B1B] font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Download className="w-3.5 h-3.5 text-[#FF6B00]" />
              <span>Download APK for Android</span>
            </a>
            <p className="text-center text-[10px] font-medium text-[#5F584F]">
              A Smarter Step Towards a Brighter Future
            </p>
          </footer>
        </div>
      );
    }

    // SCREEN 6: Interactive App UI Preview (School 3-10 / College Switcher + 5 Bottom Nav Tabs)
    const simSchool = simTrack === 'school';
    return (
      <div className="relative flex-1 flex flex-col justify-between bg-[#FFFDF8] overflow-hidden">
        {/* Compact App Header */}
        <header className="px-3.5 py-2.5 bg-white/95 border-b border-[#ECE4D7] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo variant="badge" size="xs" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#1B1B1B] truncate">
                {simTab === 'home'
                  ? simSchool
                    ? 'Hi, Class 5 Scholar'
                    : 'Hi, Engineering Student'
                  : simTab === 'explore'
                  ? 'Explore ACE'
                  : simTab === 'notifications'
                  ? 'Notifications'
                  : 'My Profile'}
              </p>
              <p className="text-[9px] font-semibold text-[#8B8175]">
                {simSchool ? 'ACE School · Interactive UI' : 'ACE Career · Interactive UI'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-[#FAF3E8] p-0.5 rounded-full border border-[#E6D7C3]">
            {[
              { id: 'school', label: 'School' },
              { id: 'college', label: 'College' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSimTrack(t.id)}
                className={`px-2 py-0.5 rounded-full text-[9px] font-bold transition-colors cursor-pointer ${
                  simTrack === t.id ? 'bg-[#1B1B1B] text-white' : 'text-[#6B7280]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </header>

        {/* Scrollable Interactive Screen Inside Phone */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5 text-left">
          {simTab === 'home' && (
            <>
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="rounded-xl bg-[#FFF6EE] border border-[#FFE0C2] p-2">
                  <Flame className="w-3.5 h-3.5 text-[#FF6B00] fill-[#FF6B00] mx-auto" />
                  <p className="text-[11px] font-extrabold text-[#1B1B1B] mt-0.5">
                    {simPresentToday ? '10d' : '9d'}
                  </p>
                  <p className="text-[9px] text-[#6B7280]">Streak</p>
                </div>
                <div className="rounded-xl bg-[#1B1B1B] text-white p-2">
                  <Coins className="w-3.5 h-3.5 text-[#F5D3A6] mx-auto" />
                  <p className="text-[11px] font-extrabold mt-0.5">
                    {simPresentToday ? '325' : '320'}
                  </p>
                  <p className="text-[9px] text-[#C4BCB2]">Coins</p>
                </div>
                <div className="rounded-xl bg-[#F3FBF3] border border-[#CBEFD2] p-2">
                  <Star className="w-3.5 h-3.5 text-[#2E8F43] fill-[#57C76F] mx-auto" />
                  <p className="text-[11px] font-extrabold text-[#1B1B1B] mt-0.5">Lvl 5</p>
                  <p className="text-[9px] text-[#2E8F43]">XP</p>
                </div>
              </div>

              {simSchool ? (
                <>
                  <div className="rounded-2xl bg-white border border-[#EAE2D6] p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#1B1B1B] flex items-center gap-1.5">
                        <CalendarCheck2 className="w-3.5 h-3.5 text-[#2E8F43]" />
                        Daily Attendance
                      </span>
                      <span className="text-[9px] font-bold text-[#2E8F43] bg-[#EEFBF1] px-2 py-0.5 rounded-full">
                        {simPresentToday ? 'Present ✓' : 'Pending'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSimPresentToday(true)}
                      className={`w-full h-8 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                        simPresentToday
                          ? 'bg-[#EEFBF1] text-[#2E8F43] border border-[#CBEFD2]'
                          : 'bg-[#FF6B00] text-white'
                      }`}
                    >
                      {simPresentToday ? 'Attendance Marked (+5 Coins)' : 'Tap to Mark Present (+5 Coins)'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-2xl bg-white border border-[#EAE2D6] p-2.5">
                      <BookOpen className="w-4 h-4 text-[#FF6B00] mb-1" />
                      <p className="text-[11px] font-bold text-[#1B1B1B]">Maths &amp; Science</p>
                      <p className="text-[9px] text-[#6B7280]">NCERT Chapters</p>
                    </div>
                    <div className="rounded-2xl bg-white border border-[#EAE2D6] p-2.5">
                      <Gamepad2 className="w-4 h-4 text-[#57C76F] mb-1" />
                      <p className="text-[11px] font-bold text-[#1B1B1B]">Brain Games</p>
                      <p className="text-[9px] text-[#6B7280]">Quizzes &amp; Rush</p>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-2xl bg-white border border-[#EAE2D6] p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#1B1B1B] flex items-center gap-1.5">
                        <Code2 className="w-3.5 h-3.5 text-[#FF6B00]" />
                        Coding Telemetry
                      </span>
                      <span className="text-[9px] font-bold text-[#FF6B00]">Live Sync</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                      <div className="rounded-xl bg-[#FFFDF8] border border-[#EFEAE2] p-2">
                        <p className="text-[#9F8566] font-bold">LEETCODE</p>
                        <p className="font-extrabold text-[#1B1B1B]">DSA Practice</p>
                      </div>
                      <div className="rounded-xl bg-[#FFFDF8] border border-[#EFEAE2] p-2">
                        <p className="text-[#9F8566] font-bold">GFG / GITHUB</p>
                        <p className="font-extrabold text-[#1B1B1B]">Commits &amp; Rank</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-2xl bg-white border border-[#EAE2D6] p-2.5">
                      <FolderOpen className="w-4 h-4 text-[#FF6B00] mb-1" />
                      <p className="text-[11px] font-bold text-[#1B1B1B]">Projects &amp; Certs</p>
                      <p className="text-[9px] text-[#6B7280]">Verified Portfolio</p>
                    </div>
                    <div className="rounded-2xl bg-white border border-[#EAE2D6] p-2.5">
                      <Briefcase className="w-4 h-4 text-[#2E8F43] mb-1" />
                      <p className="text-[11px] font-bold text-[#1B1B1B]">ATS Resume</p>
                      <p className="text-[9px] text-[#6B7280]">LaTeX &amp; PDF</p>
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {simTab === 'explore' && (
            <div className="space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#8B8175]">
                Tap Any Feature in App
              </p>
              {(simSchool
                ? [
                    { title: 'Chapters & Syllabus', sub: 'Class-wise NCERT topics', icon: BookOpen },
                    { title: '100 Practice Problems', sub: 'Instant feedback + XP', icon: Code2 },
                    { title: 'Mock Tests & Quizzes', sub: 'Timed chapter exams', icon: ClipboardCheck },
                  ]
                : [
                    { title: 'Coding Tracker', sub: 'LeetCode, GFG & GitHub', icon: Code2 },
                    { title: 'ATS Resume Builder', sub: 'Synced with your records', icon: Target },
                    { title: 'Internships & Placements', sub: 'Track offers & prep', icon: Briefcase },
                  ]
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-2.5 rounded-2xl bg-white border border-[#EAE2D6] flex items-center gap-2.5"
                  >
                    <span className="w-8 h-8 rounded-xl bg-[#FFF1E6] text-[#FF6B00] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold text-[#1B1B1B]">{item.title}</p>
                      <p className="text-[9px] text-[#6B7280]">{item.sub}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {simTab === 'notifications' && (
            <div className="space-y-2">
              <div className="p-2.5 rounded-2xl bg-[#FFF5EC] border border-[#FFD6B8]">
                <p className="text-[11px] font-bold text-[#1B1B1B]">Streak Milestone</p>
                <p className="text-[10px] text-[#5F584F] mt-0.5">
                  Daily study streak active — install the APK to sync with your real account.
                </p>
              </div>
              <div className="p-2.5 rounded-2xl bg-white border border-[#EAE2D6]">
                <p className="text-[11px] font-bold text-[#1B1B1B]">ACE Store Rewards</p>
                <p className="text-[10px] text-[#6B7280] mt-0.5">
                  Redeem ACE Coins for hoodies, backpacks, certificates &amp; more.
                </p>
              </div>
            </div>
          )}

          {simTab === 'profile' && (
            <div className="space-y-2.5">
              <div className="p-3 rounded-2xl bg-white border border-[#EAE2D6] flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-full bg-[#FF6B00] text-white font-bold text-xs flex items-center justify-center">
                  <GraduationCap className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-xs font-bold text-[#1B1B1B]">
                    {simSchool ? 'School Student (3–10)' : 'College Student'}
                  </p>
                  <p className="text-[10px] text-[#6B7280]">Sign in inside Android APK</p>
                </div>
              </div>
              <a
                href={APK_PUBLIC_PATH}
                download="ACE-Android.apk"
                className="w-full h-10 rounded-full bg-[#FF6B00] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                Install ACE Android APK
              </a>
            </div>
          )}
        </div>

        {/* Mini Bottom Sheet Overlay when + is tapped inside phone */}
        {simActionSheet && (
          <div className="absolute inset-0 z-30 bg-[#1B1B1B]/45 flex flex-col justify-end">
            <div className="bg-[#FFFDF8] rounded-t-2xl p-3 space-y-2 border-t border-[#E6DFD3]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1B1B1B]">Quick Actions</span>
                <button
                  type="button"
                  onClick={() => setSimActionSheet(false)}
                  aria-label="Close phone quick actions"
                  className="w-6 h-6 rounded-full bg-white border border-[#E6DFD3] flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSimPresentToday(true);
                  setSimActionSheet(false);
                  setSimTab('home');
                }}
                className="w-full p-2.5 rounded-xl bg-[#EEFBF1] border border-[#CBEFD2] text-left flex items-center gap-2 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5 text-[#2E8F43]" />
                <span className="text-[11px] font-bold text-[#1B1B1B]">
                  {simSchool ? 'Mark Today Present' : 'Check In Daily Streak'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimActionSheet(false);
                  goToScreen(0);
                }}
                className="w-full p-2.5 rounded-xl bg-white border border-[#EAE2D6] text-left flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#FF6B00]" />
                <span className="text-[11px] font-bold text-[#1B1B1B]">
                  Replay Onboarding Slides
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Fixed 5-Tab Bottom Navigation Bar */}
        <div className="bg-white border-t border-[#E6DFD3] px-1.5 py-2 grid grid-cols-5 items-center text-center">
          {[
            { id: 'home', label: 'Home', icon: Home },
            { id: 'explore', label: 'Explore', icon: Compass },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = simTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSimTab(tab.id)}
                className={`flex flex-col items-center cursor-pointer ${
                  active ? 'text-[#FF6B00]' : 'text-[#6B7280]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[8.5px] font-bold mt-0.5">{tab.label}</span>
              </button>
            );
          })}

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setSimActionSheet(true)}
              aria-label="Phone quick actions"
              className="w-9 h-9 -mt-3.5 rounded-full bg-[#FF6B00] text-white border-2 border-[#FFFDF8] flex items-center justify-center shadow cursor-pointer active:scale-95 transition-transform"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>

          {[
            { id: 'notifications', label: 'Notifications', icon: Bell },
            { id: 'profile', label: 'Profile', icon: UserIcon },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = simTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSimTab(tab.id)}
                className={`flex flex-col items-center cursor-pointer ${
                  active ? 'text-[#FF6B00]' : 'text-[#6B7280]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[8.5px] font-bold mt-0.5 truncate max-w-full">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <section
      id="mobile-app"
      className="py-20 sm:py-28 bg-[#FAF7F2] border-b border-[#E6DFD3] relative overflow-hidden"
    >
      {/* Subtle warm radial background highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 w-96 h-96 rounded-full bg-[#FF6B00]/10 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 -left-24 w-80 h-80 rounded-full bg-[#57C76F]/10 blur-[110px]"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-10 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
          {/* Left Download Column (Minimal Copy) */}
          <div className="lg:col-span-6 space-y-5">
            <FadeIn inView>
              <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-[#FF6B00] mb-3">
                <Smartphone className="w-3.5 h-3.5" />
                ACE ANDROID APP
              </span>

              <h2 className="font-serif font-semibold text-3xl sm:text-4xl lg:text-[2.75rem] text-[#1C1814] tracking-tight leading-[1.12]">
                Carry Your {isSchool ? 'School Studio' : 'ACE Studio'} Everywhere.
              </h2>

              <p className="text-sm sm:text-base text-[#5C564F] mt-3.5 leading-relaxed max-w-md">
                Swipe or tap the phone screen to explore the app, then download the APK directly to your Android phone.
              </p>

              {/* Direct Download CTA + Scan QR */}
              <div className="pt-6 flex flex-wrap items-center gap-4">
                <a
                  href={APK_PUBLIC_PATH}
                  download="ACE-Android.apk"
                  className="inline-flex items-center justify-center gap-3 px-7 py-4 rounded-xl bg-[#FF6B00] hover:bg-[#E86100] text-white font-bold text-sm shadow-[0_12px_28px_rgba(255,107,0,0.28)] hover:-translate-y-0.5 transition-all duration-300"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Download Android APK</span>
                </a>

                {qrDataUrl && (
                  <div className="rounded-2xl bg-white border border-[#E6DFD3] px-4 py-3 shadow-sm flex items-center gap-3.5">
                    <img
                      src={qrDataUrl}
                      alt="Scan QR code to download ACE Android APK on your phone"
                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl border border-[#EFEAE2] shrink-0"
                    />
                    <div className="text-left">
                      <span className="text-xs sm:text-[13px] font-bold text-[#1B1B1B] block">
                        Scan on Phone
                      </span>
                      <span className="text-[11px] text-[#6B7280] block mt-0.5">
                        Direct APK link
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </FadeIn>
          </div>

          {/* Right Compact Touch-Interactive Phone Column */}
          <div className="lg:col-span-6 flex flex-col items-center gap-3.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E6DFD3] shadow-sm text-[11px] font-semibold text-[#5C544B]">
              <Sparkles className="w-3 h-3 text-[#FF6B00]" />
              <span>Swipe or Tap Screen</span>
            </div>

            {/* Compact Realistic Phone Hardware Chassis */}
            <div className="relative w-full max-w-[292px] sm:max-w-[304px] mx-auto">
              {/* Hardware Side Power & Volume Buttons */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -right-[3px] top-32 w-[3px] h-12 rounded-r bg-[#3B332D]"
              />
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -left-[3px] top-24 w-[3px] h-8 rounded-l bg-[#3B332D]"
              />
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -left-[3px] top-36 w-[3px] h-8 rounded-l bg-[#3B332D]"
              />

              {/* Outer Bezel */}
              <div className="rounded-[40px] p-[8px] bg-gradient-to-b from-[#2C2621] via-[#171310] to-[#231E1A] shadow-[0_28px_60px_-14px_rgba(20,16,13,0.40)] ring-1 ring-black/15">
                {/* Interactive Glass Display */}
                <div
                  role="region"
                  aria-label="Interactive ACE Android app preview"
                  onPointerDown={handlePointerDown}
                  onPointerUp={handlePointerUp}
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                  className="rounded-[32px] bg-[#FFFDF8] text-[#1B1B1B] overflow-hidden flex flex-col h-[525px] sm:h-[550px] select-none touch-pan-y cursor-grab active:cursor-grabbing relative"
                >
                  {/* Simulated Phone Status Bar */}
                  <div className="h-9 px-5 pt-1.5 flex items-center justify-between text-[11px] font-bold text-[#1B1B1B] shrink-0 bg-transparent z-30">
                    <span>9:41</span>
                    <div className="w-20 h-4 rounded-full bg-[#1B1B1B] mx-auto flex items-center justify-end pr-2">
                      <span className="w-2 h-2 rounded-full bg-[#2E2A27]" />
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="inline-flex items-end gap-[1.5px] h-2.5">
                        <span className="w-[2px] h-1 bg-[#1B1B1B] rounded-full" />
                        <span className="w-[2px] h-1.5 bg-[#1B1B1B] rounded-full" />
                        <span className="w-[2px] h-2 bg-[#1B1B1B] rounded-full" />
                        <span className="w-[2px] h-2.5 bg-[#1B1B1B] rounded-full" />
                      </span>
                      <span className="w-4 h-2.5 rounded-[3px] border border-[#1B1B1B] p-[1px] flex items-center">
                        <span className="w-full h-full bg-[#1B1B1B] rounded-[1px]" />
                      </span>
                    </div>
                  </div>

                  {/* Animated Screen Stage */}
                  <div className="flex-1 flex flex-col overflow-hidden relative">
                    <AnimatePresence mode="wait" custom={direction}>
                      <motion.div
                        key={PHONE_SCREENS[screenIdx].id}
                        custom={direction}
                        initial={{ opacity: 0, x: direction > 0 ? 28 : -28 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: direction > 0 ? -28 : 28 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="flex-1 flex flex-col overflow-hidden"
                      >
                        {renderPhoneContent()}
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {/* Android System Gesture Handle Pill */}
                  <div className="h-4 bg-transparent flex items-center justify-center shrink-0">
                    <span className="w-24 h-1 rounded-full bg-[#1B1B1B]/25" />
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Quick-Jump Bar Under Phone */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-sm">
              {PHONE_SCREENS.map((scr, idx) => {
                const active = idx === screenIdx;
                return (
                  <button
                    key={scr.id}
                    type="button"
                    onClick={() => goToScreen(idx)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#1B1B1B] text-white border-[#1B1B1B] shadow-sm'
                        : 'bg-white text-[#5C544B] border-[#E6DFD3] hover:border-[#FF6B00]'
                    }`}
                  >
                    {scr.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  FolderGit2,
  Award,
  Trophy,
  Code2,
  FileText,
  Globe,
  Briefcase,
  Target,
  CheckSquare,
  Flame,
  ShoppingBag,
  BarChart3,
  StickyNote,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  BookOpen,
  Gamepad2,
  MessageSquare,
  Calendar,
  Crown,
  Bookmark,
} from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import { FadeIn } from '../../components/common/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useAuthModal } from '../../context/AuthModalContext';
import heroWorkspace8k from '../../assets/hero-workspace-8k.webp';

const COLLEGE_FEATURES = [
  { icon: LayoutDashboard, title: 'Student Command Hub', desc: 'Unified overview with streaks, readiness rings, and daily sprints.', cat: 'Coding & Tech', accent: 'text-[#FF6B00]', bg: 'bg-[#FFF1E6]', topBar: 'border-t-[#FF6B00]' },
  { icon: Code2, title: 'Live Coding Sync', desc: 'Automatic progress syncing from LeetCode, GitHub & Codeforces.', cat: 'Coding & Tech', accent: 'text-[#FF6B00]', bg: 'bg-[#FFF1E6]', topBar: 'border-t-[#FF6B00]' },
  { icon: FolderGit2, title: 'Project Showcase', desc: 'Publish tech stacks, GitHub links, and engineering impact notes.', cat: 'Portfolio & Resume', accent: 'text-[#57C76F]', bg: 'bg-[#F3FBF3]', topBar: 'border-t-[#57C76F]' },
  { icon: Award, title: 'Certificate Vault', desc: 'Store credentials, issuing institutions, and verification links cleanly.', cat: 'Portfolio & Resume', accent: 'text-[#57C76F]', bg: 'bg-[#F3FBF3]', topBar: 'border-t-[#57C76F]' },
  { icon: FileText, title: 'ATS Resume Builder', desc: 'Generate crisp, recruiter-tested resumes directly from workspace data.', cat: 'Portfolio & Resume', accent: 'text-[#1B1B1B]', bg: 'bg-gray-100', topBar: 'border-t-[#9F8566]' },
  { icon: Globe, title: 'Public Recruiter Link', desc: 'Permanent URL (/u/username) showcasing verified stats and badges.', cat: 'Portfolio & Resume', accent: 'text-[#FF6B00]', bg: 'bg-[#FFF1E6]', topBar: 'border-t-[#FF6B00]' },
  { icon: Briefcase, title: 'Internship Ledger', desc: 'Track internships, stipends, team roles, and work artifacts.', cat: 'Coding & Tech', accent: 'text-[#57C76F]', bg: 'bg-[#F3FBF3]', topBar: 'border-t-[#57C76F]' },
  { icon: Target, title: 'Placement Pipeline', desc: 'Track company rounds from application and OAs to final offers.', cat: 'Coding & Tech', accent: 'text-[#1B1B1B]', bg: 'bg-gray-100', topBar: 'border-t-[#9F8566]' },
  { icon: Flame, title: 'Dynamic Daily Streak', desc: 'Day 1 start, consecutive progression, and milestone streak shields.', cat: 'Growth & Rewards', accent: 'text-[#FF6B00]', bg: 'bg-[#FFF1E6]', topBar: 'border-t-[#FF6B00]' },
  { icon: Trophy, title: 'Honors & Badges Vault', desc: 'Automatic badge unlocks for coding solves, projects, and streaks.', cat: 'Growth & Rewards', accent: 'text-[#57C76F]', bg: 'bg-[#F3FBF3]', topBar: 'border-t-[#57C76F]' },
  { icon: ShoppingBag, title: 'ACE Coin Store', desc: 'Redeem earned ACE Coins for merchandise, flasks, and pro skins.', cat: 'Growth & Rewards', accent: 'text-[#FF6B00]', bg: 'bg-[#FFF1E6]', topBar: 'border-t-[#FF6B00]' },
  { icon: CheckSquare, title: 'Daily Sprint Goals', desc: 'Break roadmaps into focused daily checkboxes yielding instant XP.', cat: 'Growth & Rewards', accent: 'text-[#57C76F]', bg: 'bg-[#F3FBF3]', topBar: 'border-t-[#57C76F]' },
  { icon: BarChart3, title: 'Network Leaderboard', desc: 'Compare consistency across XP tiers, streak length, and builds.', cat: 'Growth & Rewards', accent: 'text-[#1B1B1B]', bg: 'bg-gray-100', topBar: 'border-t-[#9F8566]' },
  { icon: StickyNote, title: 'Prep & Study Notes', desc: 'Private workspace notes for DSA patterns, classes, and revisions.', cat: 'Coding & Tech', accent: 'text-[#57C76F]', bg: 'bg-[#F3FBF3]', topBar: 'border-t-[#57C76F]' },
];

const SCHOOL_FEATURES = [
  { icon: BookOpen, title: 'Class-Locked Problems', desc: '100 NCERT/CBSE syllabus questions calibrated exclusively to your class (3–10).', cat: 'Practice & Exams', accent: 'text-[#FF6B00]', bg: 'bg-[#FFF1E6]', topBar: 'border-t-[#FF6B00]' },
  { icon: Gamepad2, title: 'Brain Games Arcade', desc: 'Mental math sprints and focus puzzles earning +1 ACE Coin per round.', cat: 'Practice & Exams', accent: 'text-[#57C76F]', bg: 'bg-[#F3FBF3]', topBar: 'border-t-[#57C76F]' },
  { icon: Calendar, title: 'Guided Study Plans', desc: 'Structured syllabus playlists across Maths, Science, English, SST & CS.', cat: 'Practice & Exams', accent: 'text-[#1B1B1B]', bg: 'bg-gray-100', topBar: 'border-t-[#9F8566]' },
  { icon: ShieldCheck, title: 'Proctored Assessments', desc: 'Fullscreen camera-monitored exams with strict tab/back-exit submission.', cat: 'Practice & Exams', accent: 'text-[#FF6B00]', bg: 'bg-[#FFF1E6]', topBar: 'border-t-[#FF6B00]' },
  { icon: MessageSquare, title: 'Class Discuss Board', desc: 'Post thoughts, tricks, and solutions right inside any syllabus problem.', cat: 'Study & Community', accent: 'text-[#57C76F]', bg: 'bg-[#F3FBF3]', topBar: 'border-t-[#57C76F]' },
  { icon: Bookmark, title: 'My Lists (Fav & Best)', desc: 'Save Favorite and Best Questions into personalized revision lists.', cat: 'Study & Community', accent: 'text-[#FF6B00]', bg: 'bg-[#FFF1E6]', topBar: 'border-t-[#FF6B00]' },
  { icon: Crown, title: 'ACE Premium & Cheatsheets', desc: 'Unlock locked challenge sets, exam mocks, and printable study cheatsheets.', cat: 'Study & Community', accent: 'text-[#1B1B1B]', bg: 'bg-gray-100', topBar: 'border-t-[#9F8566]' },
  { icon: BarChart3, title: '3-Scope Leaderboard', desc: 'Compare ranks across Same Class, All School Classes, or All ACE Users.', cat: 'Study & Community', accent: 'text-[#57C76F]', bg: 'bg-[#F3FBF3]', topBar: 'border-t-[#57C76F]' },
  { icon: StickyNote, title: '5-Subject NCERT Mix', desc: 'Balanced chapter practice across Mathematics, Science, English, SST & CS.', cat: 'Practice & Exams', accent: 'text-[#1B1B1B]', bg: 'bg-gray-100', topBar: 'border-t-[#9F8566]' },
  { icon: Flame, title: 'Sticky Attendance Calendar', desc: 'Monthly problem calendar anchored cleanly beside the scrolling question bank.', cat: 'Rewards & ID', accent: 'text-[#FF6B00]', bg: 'bg-[#FFF1E6]', topBar: 'border-t-[#FF6B00]' },
  { icon: CheckSquare, title: 'Daily Study Checklists', desc: 'Clear daily homework targets and chapter drills to keep streaks alive.', cat: 'Rewards & ID', accent: 'text-[#57C76F]', bg: 'bg-[#F3FBF3]', topBar: 'border-t-[#57C76F]' },
  { icon: Trophy, title: 'Difficulty Coin Rewards', desc: 'Earn +1 Easy, +2 Medium, and +3 Hard ACE Coins on every accepted answer.', cat: 'Rewards & ID', accent: 'text-[#FF6B00]', bg: 'bg-[#FFF1E6]', topBar: 'border-t-[#FF6B00]' },
  { icon: ShoppingBag, title: 'ACE School Store', desc: 'Redeem ACE Coins for ACE Caps, Explorer Bags, Sticker Packs & 30-Day Pro.', cat: 'Rewards & ID', accent: 'text-[#57C76F]', bg: 'bg-[#F3FBF3]', topBar: 'border-t-[#57C76F]' },
  { icon: LayoutDashboard, title: 'Avatar Studio & School ID', desc: 'Crop your student photo cleanly alongside a scannable Virtual School ID.', cat: 'Rewards & ID', accent: 'text-[#1B1B1B]', bg: 'bg-gray-100', topBar: 'border-t-[#9F8566]' },
];

const COLLEGE_CATEGORIES = ['All', 'Coding & Tech', 'Portfolio & Resume', 'Growth & Rewards'];
const SCHOOL_CATEGORIES = ['All', 'Practice & Exams', 'Study & Community', 'Rewards & ID'];

function getVisibleCount(width) {
  if (width >= 1200) return 4;
  if (width >= 880) return 3;
  if (width >= 580) return 2;
  return 1;
}

export default function FeaturesSection({ track = 'college' }) {
  const isSchool = track === 'school';
  const FEATURES = isSchool ? SCHOOL_FEATURES : COLLEGE_FEATURES;
  const CATEGORIES = isSchool ? SCHOOL_CATEGORIES : COLLEGE_CATEGORIES;

  const { isAuthenticated } = useAuth();
  const { openRegister } = useAuthModal();
  const [activeFilter, setActiveFilter] = useState('All');
  const [visibleCount, setVisibleCount] = useState(() =>
    typeof window !== 'undefined' ? getVisibleCount(window.innerWidth) : 4
  );
  const [slideIndex, setSlideIndex] = useState(0);
  const [instantReset, setInstantReset] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    setActiveFilter('All');
    setInstantReset(true);
    setSlideIndex(0);
  }, [track]);

  useEffect(() => {
    const onResize = () => setVisibleCount(getVisibleCount(window.innerWidth));
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const filtered = useMemo(
    () => (activeFilter === 'All' ? FEATURES : FEATURES.filter((f) => f.cat === activeFilter)),
    [activeFilter, FEATURES]
  );

  const canSlide = filtered.length > visibleCount;

  const trackItems = useMemo(() => {
    if (!canSlide) return filtered;
    return [...filtered, ...filtered.slice(0, visibleCount)];
  }, [filtered, canSlide, visibleCount]);

  useEffect(() => {
    setInstantReset(true);
    setSlideIndex(0);
  }, [activeFilter, visibleCount]);

  useEffect(() => {
    if (!instantReset) return undefined;
    const raf = requestAnimationFrame(() => setInstantReset(false));
    return () => cancelAnimationFrame(raf);
  }, [instantReset]);

  useEffect(() => {
    if (!canSlide || isPaused) return undefined;
    const interval = setInterval(() => {
      setSlideIndex((prev) => (prev >= filtered.length ? prev : prev + 1));
    }, 2800);
    return () => clearInterval(interval);
  }, [canSlide, isPaused, filtered.length]);

  const handleTransitionEnd = () => {
    if (canSlide && slideIndex >= filtered.length) {
      setInstantReset(true);
      setSlideIndex(0);
    }
  };

  const handleNext = () => {
    if (!canSlide) return;
    setInstantReset(false);
    setSlideIndex((prev) => (prev >= filtered.length ? 0 : prev + 1));
  };

  const handlePrev = () => {
    if (!canSlide) return;
    if (slideIndex === 0) {
      setInstantReset(true);
      setSlideIndex(filtered.length);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setInstantReset(false);
          setSlideIndex(filtered.length - 1);
        });
      });
      return;
    }
    setInstantReset(false);
    setSlideIndex((prev) => prev - 1);
  };

  return (
    <section id="features" className="py-24 sm:py-28 bg-white border-b border-[#EAEAEA] overflow-x-clip">
      <style>{`
        @media (min-width: 1024px) {
          .ace-studio-monitor-3d {
            transform: perspective(2100px) rotateY(-4.5deg) rotateX(1.2deg);
            transition: transform 650ms cubic-bezier(0.22, 1, 0.36, 1);
          }
          .ace-studio-monitor-3d:hover {
            transform: perspective(2100px) rotateY(0deg) rotateX(0deg);
          }
        }
      `}</style>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        {/* Section Header */}
        <FadeIn inView className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
          <div className="max-w-2xl">
            <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#57C76F] block mb-3">
              {isSchool ? '02 · SCHOOL LEARNING SUITE' : '02 · WORKSPACE SUITE'}
            </span>
            <h2 className="font-serif font-semibold text-3xl sm:text-4xl lg:text-5xl text-[#1B1B1B] tracking-tight leading-[1.14]">
              {isSchool ? 'School Modules' : 'Modules'}
            </h2>
            <p className="text-sm sm:text-base text-[#5C564F] mt-3 leading-relaxed">
              {isSchool
                ? 'Designed specifically for Classes 3–10 to unite NCERT syllabus problems, proctored assessments, cheatsheets, and daily practice streaks in one calm workspace.'
                : 'Designed to replace fragmented notes, spreadsheets, and disconnected coding profiles with one cohesive environment.'}
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 bg-[#FAF7F2] p-1.5 rounded-xl border border-[#E8E2D8] self-start lg:self-auto">
            {CATEGORIES.map((cat) => {
              const active = activeFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveFilter(cat)}
                  className={`relative px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active ? 'text-white' : 'text-[#5C564F] hover:text-[#1B1B1B]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="landingCatTab"
                      className="absolute inset-0 bg-[#1B1B1B] rounded-lg"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>
        </FadeIn>

        {/* Silver Aluminum 3D Studio Monitor Assembly (Matching Reference Silhouette) */}
        <FadeIn inView delay={0.08}>
          <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="ace-studio-monitor-3d relative max-w-[1080px] mx-auto flex flex-col items-center"
          >
            {/* Outer Silver Aluminum Bezel + Realistic Right-Side Depth Thickness */}
            <div className="relative w-full rounded-[18px] sm:rounded-[22px] p-[4px] sm:p-[5px] bg-gradient-to-br from-[#F4F5F7] via-[#D8DCE2] to-[#A6ACB5] shadow-[14px_30px_65px_-16px_rgba(23,19,16,0.34),5px_3px_0_0_#C2C6CE,7px_5px_0_0_#9BA1AA]">
              {/* Inner Uniform Slim Black Glass Display Bezel */}
              <div className="relative rounded-[14px] sm:rounded-[18px] bg-[#0B0B0D] p-2.5 sm:p-3.5 border border-black/85">
                {/* Centered Top Camera Lens Pin */}
                <div className="flex justify-center pb-1.5 sm:pb-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#24262D] ring-1 ring-white/10" />
                </div>

                {/* Inner High-Resolution Display Website Viewport */}
                <div className="relative rounded-[8px] sm:rounded-[10px] bg-white overflow-hidden border border-black/30">
                  {/* Monitor Top Site Header Bar (Clean white website navbar like reference) */}
                  <div className="bg-white border-b border-[#EAE5DC] px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                      <BrandLogo variant="horizontal" theme="light" size="xs" />
                    </div>

                    <div className="hidden md:flex items-center gap-5 text-[11px] font-semibold text-[#4B453E]">
                      {CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setActiveFilter(cat)}
                          className={`transition-colors cursor-pointer ${
                            activeFilter === cat
                              ? 'text-[#FF6B00] font-bold'
                              : 'hover:text-[#171310]'
                          }`}
                        >
                          {cat === 'All' ? 'All Modules' : cat}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-3 text-[10px] font-bold text-[#6E655B]">
                      <span className="hidden sm:inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#57C76F]" />
                        Verified
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#171310]">
                        <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
                        {filtered.length} Tools
                      </span>
                    </div>
                  </div>

                  {/* Upper Dark Studio Stage Banner Inside Monitor */}
                  <div className="relative bg-[#15120F] text-[#F7F4EE] px-4 sm:px-7 pt-6 sm:pt-8 pb-16 sm:pb-20 overflow-hidden">
                    <img
                      src={heroWorkspace8k}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none select-none"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          'linear-gradient(95deg, rgba(21,18,15,0.94) 0%, rgba(28,22,17,0.82) 55%, rgba(21,18,15,0.88) 100%)',
                      }}
                    />

                    <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                      {/* Left Accent Workspace Card (Inspired by reference left panel) */}
                      <div className="md:col-span-4 rounded-xl bg-gradient-to-b from-[#2A2018]/95 to-[#1B1510]/95 border border-[#9F8566]/45 p-4 shadow-lg">
                        <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#D8B692] block mb-1.5">
                          Active Suite
                        </span>
                        <p className="text-sm font-bold text-white leading-snug mb-3">
                          {activeFilter === 'All'
                            ? isSchool
                              ? 'Complete School Learning Suite'
                              : 'Complete Student Growth Suite'
                            : activeFilter}
                        </p>
                        <div className="flex items-center justify-between text-[11px] bg-white/[0.06] border border-white/10 rounded-lg px-3 py-2 text-[#E6DDD0] mb-3">
                          <span>Modules Ready</span>
                          <span className="font-mono font-bold text-[#57C76F]">
                            {filtered.length}
                          </span>
                        </div>
                        {isAuthenticated ? (
                          <Link
                            to="/dashboard"
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#FF6B00] hover:bg-[#e86200] text-white text-xs font-bold transition-colors"
                          >
                            <span>OPEN WORKSPACE</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openRegister()}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#FF6B00] hover:bg-[#e86200] text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            <span>OPEN WORKSPACE</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Center/Right Showcase Copy & Circular Navigation Arrows */}
                      <div className="md:col-span-8 flex flex-col items-start md:pl-4 space-y-3">
                        <h3 className="font-serif text-xl sm:text-2xl lg:text-[1.85rem] font-semibold leading-tight text-white">
                          {isSchool ? (
                            <>
                              Every school study tool built into{' '}
                              <span className="text-[#D8B692]">one calm studio.</span>
                            </>
                          ) : (
                            <>
                              Every student tool built into{' '}
                              <span className="text-[#D8B692]">one calm studio.</span>
                            </>
                          )}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#C7BFB5] max-w-xl leading-relaxed">
                          {isSchool
                            ? 'Solve class-locked NCERT problems, join discussions, attempt camera-proctored assessments, and redeem ACE Coins for stickers, bags & caps.'
                            : 'Track coding platforms, store verified projects and certificates, build resumes, and earn ACE Coins across every daily milestone.'}
                        </p>
                        <div className="pt-1 flex items-center gap-3">
                          {isAuthenticated ? (
                            <Link
                              to="/dashboard"
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF6B00] hover:bg-[#e86200] text-white text-xs font-bold tracking-wide shadow transition-colors"
                            >
                              EXPLORE NOW
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openRegister()}
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF6B00] hover:bg-[#e86200] text-white text-xs font-bold tracking-wide shadow transition-colors cursor-pointer"
                            >
                              EXPLORE NOW
                            </button>
                          )}
                          <span className="text-[11px] font-mono text-[#A89E92]">
                            {String((slideIndex % filtered.length) + 1).padStart(2, '0')} /{' '}
                            {String(filtered.length).padStart(2, '0')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Reference-style Circular Left/Right Slider Arrows Along Lower Screen Edges */}
                    {canSlide && (
                      <>
                        <button
                          type="button"
                          onClick={handlePrev}
                          aria-label="Previous module"
                          className="absolute left-3 sm:left-5 bottom-16 sm:bottom-20 z-20 w-8 h-8 rounded-full bg-black/45 hover:bg-black/75 border border-white/30 text-white flex items-center justify-center transition-colors cursor-pointer backdrop-blur-sm"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={handleNext}
                          aria-label="Next module"
                          className="absolute right-3 sm:right-5 bottom-16 sm:bottom-20 z-20 w-8 h-8 rounded-full bg-black/45 hover:bg-black/75 border border-white/30 text-white flex items-center justify-center transition-colors cursor-pointer backdrop-blur-sm"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* Floating Overlapping White Cards (3-4 Modules Shown Together, Sliding 1-by-1) */}
                  <div className="relative z-20 -mt-10 sm:-mt-12 px-3 sm:px-6 pb-5 sm:pb-6 bg-gradient-to-b from-transparent via-white to-white">
                    <div className="overflow-hidden py-1">
                      <div
                        onTransitionEnd={handleTransitionEnd}
                        className="flex"
                        style={{
                          transform: `translate3d(-${(slideIndex * 100) / visibleCount}%, 0, 0)`,
                          transition: instantReset
                            ? 'none'
                            : 'transform 850ms cubic-bezier(0.25, 0.85, 0.25, 1)',
                          willChange: 'transform',
                        }}
                      >
                        {trackItems.map((f, idx) => {
                          const Icon = f.icon;
                          return (
                            <div
                              key={`${f.title}-${idx}`}
                              className="px-1.5 sm:px-2 shrink-0"
                              style={{ flex: `0 0 ${100 / visibleCount}%` }}
                            >
                              <div
                                className={`h-full min-h-[168px] p-4 sm:p-5 rounded-xl bg-white border border-[#E6DFD3] border-t-[3px] ${f.topBar} shadow-[0_12px_26px_-10px_rgba(23,19,16,0.16)] hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-10px_rgba(23,19,16,0.22)] transition-all duration-300 flex flex-col justify-between`}
                              >
                                <div>
                                  <div className="flex items-start gap-3 mb-2.5">
                                    <div
                                      className={`w-9 h-9 rounded-lg ${f.bg} ${f.accent} flex items-center justify-center shrink-0`}
                                    >
                                      <Icon className="w-4 h-4" />
                                    </div>
                                    <div>
                                      <h4 className="text-[13px] sm:text-sm font-bold text-[#1B1B1B] leading-snug">
                                        {f.title}
                                      </h4>
                                      <span className="text-[9.5px] font-medium text-[#8E857B]">
                                        {f.cat.split(' ')[0]}
                                      </span>
                                    </div>
                                  </div>
                                  <p className="text-[11.5px] text-[#5C564F] leading-relaxed">
                                    {f.desc}
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Subtle Clean Bottom Indicator Strip Inside Monitor */}
                    {canSlide && (
                      <div className="flex items-center justify-center gap-1.5 pt-3.5">
                        {filtered.map((item, idx) => {
                          const isActive = idx === slideIndex % filtered.length;
                          return (
                            <button
                              key={item.title}
                              type="button"
                              aria-label={`View ${item.title}`}
                              onClick={() => {
                                setInstantReset(false);
                                setSlideIndex(idx);
                              }}
                              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                                isActive
                                  ? 'w-5 bg-[#FF6B00]'
                                  : 'w-1.5 bg-[#D4CBBF] hover:bg-[#9F8566]'
                              }`}
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Iconic Tapered Brushed-Silver Monitor Stand with Circular Hole Cutout (Matching Reference) */}
            <div aria-hidden="true" className="relative z-10 flex flex-col items-center pointer-events-none -mt-[2px]">
              <svg
                viewBox="0 0 360 128"
                className="w-60 sm:w-76 md:w-80 h-auto drop-shadow-[0_14px_18px_rgba(23,19,16,0.18)]"
              >
                <defs>
                  <linearGradient id="silverStandArm" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#CFD3D9" />
                    <stop offset="28%" stopColor="#ECEEF1" />
                    <stop offset="55%" stopColor="#D7DBE1" />
                    <stop offset="85%" stopColor="#B8BDC5" />
                    <stop offset="100%" stopColor="#DFE2E6" />
                  </linearGradient>
                  <linearGradient id="silverStandShadow" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#8F96A0" stopOpacity="0.65" />
                    <stop offset="35%" stopColor="#D1D5DC" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="silverFoot" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#AEB3BC" />
                    <stop offset="30%" stopColor="#ECEEF1" />
                    <stop offset="70%" stopColor="#D6DAE0" />
                    <stop offset="100%" stopColor="#9FA5AF" />
                  </linearGradient>
                </defs>

                {/* Tapered Aluminum Neck with Circular Cable Pass-Through Hole */}
                <path
                  fillRule="evenodd"
                  d="M 102 0 L 258 0 L 268 112 L 92 112 Z M 180 12 A 14 14 0 1 0 180 40 A 14 14 0 1 0 180 12 Z"
                  fill="url(#silverStandArm)"
                />
                {/* Subtle Cast Shadow Under Display Chin */}
                <path
                  d="M 102 0 L 258 0 L 260 22 L 100 22 Z"
                  fill="url(#silverStandShadow)"
                />
                {/* Subtle Rim Highlight Inside Cutout Circle */}
                <circle
                  cx="180"
                  cy="26"
                  r="14.5"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.55"
                  strokeWidth="1"
                />

                {/* Flat Chamfered Aluminum Base Foot Plate */}
                <path
                  d="M 74 111 L 286 111 L 296 121 L 64 121 Z"
                  fill="url(#silverFoot)"
                />
                <rect x="64" y="121" width="232" height="4" rx="1.5" fill="#9DA3AC" />
              </svg>

              {/* Soft Studio Ground Shadow */}
              <div className="w-72 sm:w-96 h-3.5 -mt-1.5 rounded-full bg-[#171310]/16 blur-md" />
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

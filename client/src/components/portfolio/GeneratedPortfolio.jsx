import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Home,
  User as UserIcon,
  FolderOpen,
  Code2,
  Mail,
  Sun,
  Moon,
  ArrowRight,
  Download,
  Github,
  Linkedin,
  Globe,
  Twitter,
  GraduationCap,
  Calendar,
  MapPin,
  Award,
  Trophy,
  Briefcase,
  ExternalLink,
  ChevronUp,
  Check,
  X,
  QrCode,
  ShieldCheck,
  Flame,
  Star,
  Sparkles,
  Copy,
} from 'lucide-react';
import { sendPortfolioContact } from '../../services/profileService';
import BrandLogo from '../common/BrandLogo';
import toast from 'react-hot-toast';

export default function GeneratedPortfolio({
  data,
  isOwner = false,
  embedded = false,
  onOpenSettings = null,
}) {
  const {
    user = {},
    profile = {},
    streak = null,
    projects = [],
    certificates = [],
    achievements = [],
    internships = [],
    codingProfiles = [],
    skills = [],
    badges = [],
  } = data || {};

  const [isDark, setIsDark] = useState(() => {
    try {
      const saved = localStorage.getItem('ace_portfolio_theme');
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });
  const [activeNav, setActiveNav] = useState('home');
  const [projectFilter, setProjectFilter] = useState('All');
  const [showBackTop, setShowBackTop] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');

  // Typewriter state
  const [typedText, setTypedText] = useState('');
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  // Contact form state
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [sendingMsg, setSendingMsg] = useState(false);
  const [msgSuccess, setMsgSuccess] = useState(false);
  const [msgError, setMsgError] = useState('');

  const isSchoolStudent = String(profile?.studentType || user?.studentType || '')
    .toLowerCase()
    .includes('school');

  const displayName = user?.name || 'ACE Student';
  const username = user?.username || user?.aceId || 'student';
  const publicUrl = `${window.location.origin}/u/${username}`;

  useEffect(() => {
    try {
      localStorage.setItem('ace_portfolio_theme', JSON.stringify(isDark));
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    QRCode.toDataURL(publicUrl, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: { dark: '#171310', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [publicUrl]);

  // Dynamic typewriter roles from student's careerInterests / skills / track
  const typingPhrases = useMemo(() => {
    const interests = Array.isArray(profile?.careerInterests)
      ? profile.careerInterests.filter(Boolean)
      : [];
    if (interests.length >= 2) return interests.slice(0, 4);

    if (isSchoolStudent) {
      return [
        `${profile?.grade ? `Class ${String(profile.grade).replace(/class\s*/i, '')}` : 'School'} Scholar`,
        `${profile?.board || 'CBSE'} Student`,
        'Olympiad & Project Builder',
      ];
    }

    const custom = [...interests];
    if (skills?.length > 0) {
      custom.push(`${skills[0].name} Developer`);
    }
    const defaults = ['Software Developer', 'Full-Stack Builder', 'Problem Solver'];
    return Array.from(new Set([...custom, ...defaults])).slice(0, 3);
  }, [profile?.careerInterests, profile?.grade, profile?.board, isSchoolStudent, skills]);

  useEffect(() => {
    const currentPhrase = typingPhrases[phraseIndex % typingPhrases.length] || 'Software Developer';
    const timer = setTimeout(
      () => {
        if (!isDeleting) {
          const next = currentPhrase.substring(0, charIndex + 1);
          setTypedText(next);
          setCharIndex(charIndex + 1);
          if (charIndex + 1 === currentPhrase.length) {
            setTimeout(() => setIsDeleting(true), 1400);
          }
        } else {
          const next = currentPhrase.substring(0, Math.max(0, charIndex - 1));
          setTypedText(next);
          setCharIndex(Math.max(0, charIndex - 1));
          if (charIndex - 1 <= 0) {
            setIsDeleting(false);
            setPhraseIndex((prev) => (prev + 1) % typingPhrases.length);
          }
        }
      },
      isDeleting ? 48 : 95
    );
    return () => clearTimeout(timer);
  }, [charIndex, isDeleting, phraseIndex, typingPhrases]);

  // Scroll spy & Back-to-top visibility
  useEffect(() => {
    if (embedded) return;
    const onScroll = () => {
      setShowBackTop(window.scrollY > 450);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [embedded]);

  const scrollToSection = (id) => {
    setActiveNav(id);
    const el = document.getElementById(`gp-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Merge Skill model items + Profile.skills strings cleanly grouped by category
  const skillGroups = useMemo(() => {
    const groupMap = new Map();
    const seenNames = new Set();

    (skills || []).forEach((s) => {
      if (!s?.name) return;
      const cat = s.category || 'Core Skills';
      if (!groupMap.has(cat)) groupMap.set(cat, []);
      groupMap.get(cat).push(s.name);
      seenNames.add(s.name.toLowerCase());
    });

    (profile?.skills || []).forEach((name) => {
      if (!name) return;
      if (seenNames.has(name.toLowerCase())) return;
      const cat = isSchoolStudent ? 'Subjects & Strengths' : 'Core Technologies';
      if (!groupMap.has(cat)) groupMap.set(cat, []);
      groupMap.get(cat).push(name);
      seenNames.add(name.toLowerCase());
    });

    return Array.from(groupMap.entries()).map(([category, items]) => ({
      category,
      skills: items,
    }));
  }, [skills, profile?.skills, isSchoolStudent]);

  // Dynamic project categories matching reference filter bar
  const projectCategories = useMemo(() => {
    const cats = Array.from(
      new Set((projects || []).map((p) => p.category || 'Web').filter(Boolean))
    );
    return ['All', ...cats];
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (projectFilter === 'All') return projects || [];
    return (projects || []).filter((p) => (p.category || 'Web') === projectFilter);
  }, [projects, projectFilter]);

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setSendingMsg(true);
    setMsgError('');
    setMsgSuccess(false);
    try {
      await sendPortfolioContact(username, contactForm);
      setMsgSuccess(true);
      setContactForm({ name: '', email: '', message: '' });
      toast.success(`Message sent to ${displayName}'s ACE inbox!`);
      setTimeout(() => setMsgSuccess(false), 5000);
    } catch (err) {
      setMsgError(err.response?.data?.message || 'Failed to send message. Please try again.');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleCopyShareLink = () => {
    navigator.clipboard.writeText(publicUrl);
    toast.success('Portfolio link copied!');
  };

  const educationSummary = isSchoolStudent
    ? `${profile?.grade ? `Class ${String(profile.grade).replace(/class\s*/i, '')}` : 'Class 6-10'} (${
        profile?.board || 'CBSE'
      })${profile?.college ? ` · ${profile.college}` : ''}${
        profile?.academicMarks ? ` · ${profile.academicMarks}` : ''
      }`
    : `${profile?.degree || 'B.Tech'}${profile?.branch ? ` in ${profile.branch}` : ''}${
        profile?.college ? ` · ${profile.college}` : ''
      }${profile?.graduationYear ? ` (Batch ${profile.graduationYear})` : ''}`;

  const topSkillsFlat = skillGroups.flatMap((g) => g.skills);

  const palette = isDark
    ? {
        bg: '#14151a',
        surface: '#1e2028',
        surfaceAlt: '#242731',
        border: '#323646',
        text: '#f3f4f6',
        textMuted: '#a1a7b8',
        primary: '#6366f1',
        primaryDark: '#4f46e5',
        accent: '#10b981',
        footerBg: '#0c0d11',
      }
    : {
        bg: '#ffffff',
        surface: '#f8f9ff',
        surfaceAlt: '#ffffff',
        border: '#e2e5f1',
        text: '#1f232e',
        textMuted: '#5b6275',
        primary: '#474af0',
        primaryDark: '#3a3bb8',
        accent: '#10b981',
        footerBg: '#12141c',
      };

  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'about', label: 'About', icon: UserIcon },
    { id: 'project', label: 'Projects', icon: FolderOpen },
    { id: 'services', label: 'Skills', icon: Code2 },
    { id: 'contact', label: 'Contact', icon: Mail },
  ];

  const heroBadgeText =
    profile?.careerInterests?.[0] ||
    (isSchoolStudent
      ? `${profile?.board || 'CBSE'} Scholar · ${profile?.college || 'Student'}`
      : 'Aspiring Software Engineer');

  const bioLines = profile?.bio
    ? profile.bio.split(/\n+/).filter(Boolean)
    : isSchoolStudent
    ? [
        `I'm a dedicated student at ${profile?.college || 'my school'}, building strong foundations across academics, science, and real-world student projects.`,
        `I enjoy exploring new ideas, tracking my daily study consistency on ACE, and documenting my milestones.`,
      ]
    : [
        `I'm a dedicated student & developer passionate about software architecture, data structures, and building reliable real-world applications.`,
        `I focus on crafting clean, scalable digital solutions and showcasing verified engineering proof through ACE.`,
      ];

  return (
    <div
      style={{
        backgroundColor: palette.bg,
        color: palette.text,
      }}
      className="min-h-screen transition-colors duration-300 relative overflow-x-hidden font-sans"
    >
      <style>{`
        @keyframes gpFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-16px); }
        }
        .gp-float { animation: gpFloat 3.4s ease-in-out infinite; }
      `}</style>

      {/* ─── Centered Floating Pill Navbar (Reference EgamanPortfolio Header) ─── */}
      <header
        style={{
          background: isDark
            ? 'rgba(20, 21, 26, 0.84)'
            : 'rgba(255, 255, 255, 0.88)',
          borderColor: palette.border,
        }}
        className={`${
          embedded ? 'sticky top-0' : 'fixed top-0 left-0 right-0'
        } z-40 backdrop-blur-md border-b transition-colors duration-300`}
      >
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          {/* Left Identity Mark */}
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" />
            <div className="hidden sm:block leading-tight">
              <span
                className="font-serif font-bold text-sm block"
                style={{ color: palette.text }}
              >
                {displayName}
              </span>
              {user?.aceId && (
                <span
                  className="text-[10px] font-mono font-bold block"
                  style={{ color: palette.primary }}
                >
                  ACE ID · {user.aceId}
                </span>
              )}
            </div>
          </div>

          {/* Center Floating Pill Nav */}
          <nav
            style={{
              backgroundColor: palette.surfaceAlt,
              borderColor: palette.border,
            }}
            className="flex items-center flex-wrap gap-1 sm:gap-2 px-3 sm:px-5 py-1.5 rounded-full border shadow-md"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  style={
                    isActive
                      ? {
                          backgroundColor: palette.primary,
                          color: '#ffffff',
                          boxShadow: '0 4px 14px rgba(71,74,240,0.35)',
                        }
                      : { color: palette.text }
                  }
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all duration-200 hover:-translate-y-0.5"
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              style={{
                backgroundColor: palette.surface,
                color: palette.primary,
              }}
              className="w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 hover:rotate-12 ml-1"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </nav>

          {/* Right Owner / Visitor Action */}
          <div className="flex items-center gap-2">
            {isOwner ? (
              onOpenSettings ? (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  style={{
                    backgroundColor: palette.surface,
                    borderColor: palette.border,
                    color: palette.text,
                  }}
                  className="px-3 py-1.5 rounded-full border text-xs font-semibold hover:opacity-90 transition"
                >
                  Customize &amp; Share
                </button>
              ) : (
                <Link
                  to="/dashboard/profile"
                  style={{
                    backgroundColor: palette.surface,
                    borderColor: palette.border,
                    color: palette.text,
                  }}
                  className="px-3 py-1.5 rounded-full border text-xs font-semibold hover:opacity-90 transition"
                >
                  Edit Profile Data
                </Link>
              )
            ) : (
              <Link
                to="/register"
                style={{
                  background: `linear-gradient(135deg, ${palette.primary}, ${palette.accent})`,
                }}
                className="px-3.5 py-1.5 rounded-full text-xs font-bold text-white shadow-sm hover:opacity-95 transition"
              >
                Join ACE
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* ─── Main Portfolio Content ─── */}
      <main
        className={`max-w-6xl mx-auto px-5 sm:px-8 ${
          embedded ? 'pt-10' : 'pt-28 sm:pt-36'
        } pb-16 space-y-24`}
      >
        {/* 1. HERO SECTION (#home) */}
        <section id="gp-home" className="scroll-mt-24">
          <div className="flex flex-wrap items-center gap-2.5 mb-6">
            <span
              style={{
                background: isDark
                  ? 'linear-gradient(135deg, #242731 0%, rgba(99,102,241,0.18) 100%)'
                  : 'linear-gradient(135deg, #f8f9ff 0%, rgba(71,74,240,0.1) 100%)',
                borderColor: palette.border,
                color: palette.text,
              }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs sm:text-sm font-semibold"
            >
              <span style={{ color: palette.accent }}>●</span>
              <span>{heroBadgeText}</span>
            </span>

            {user?.aceId && (
              <span
                style={{
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                  color: palette.primary,
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-mono font-bold"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#10b981]" />
                ACE ID: {user.aceId}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Info */}
            <div className="lg:col-span-7 space-y-5">
              <h1
                style={{
                  background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
                className="font-serif text-4xl sm:text-6xl font-bold tracking-tight leading-[1.12]"
              >
                Hi, I&apos;m {displayName}
              </h1>

              <h3
                style={{ color: palette.primary }}
                className="font-serif text-2xl sm:text-3xl font-semibold min-h-[40px]"
              >
                {typedText}
                <span className="animate-pulse">|</span>
              </h3>

              <div
                style={{ color: palette.textMuted }}
                className="space-y-3 text-sm sm:text-base leading-relaxed max-w-2xl"
              >
                {bioLines.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>

              {/* Hero CTAs */}
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => scrollToSection('contact')}
                  style={{
                    background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.primaryDark} 100%)`,
                    boxShadow: '0 6px 20px rgba(71, 74, 240, 0.3)',
                  }}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-white text-sm font-semibold hover:-translate-y-0.5 transition-all"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>Contact Me</span>
                </button>

                {profile?.showResume && isOwner ? (
                  <Link
                    to="/dashboard/resume"
                    style={{
                      backgroundColor: palette.surface,
                      borderColor: palette.primary,
                      color: palette.primary,
                    }}
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl border-2 text-sm font-semibold hover:-translate-y-0.5 transition-all"
                  >
                    <Download className="w-4 h-4" />
                    <span>Open Resume / CV</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    style={{
                      backgroundColor: palette.surface,
                      borderColor: palette.primary,
                      color: palette.primary,
                    }}
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl border-2 text-sm font-semibold hover:-translate-y-0.5 transition-all"
                  >
                    <Download className="w-4 h-4" />
                    <span>Save Portfolio PDF</span>
                  </button>
                )}
              </div>

              {/* Gradient HR */}
              <div
                className="h-0.5 my-5"
                style={{
                  background: `linear-gradient(90deg, ${palette.primary} 0%, transparent 100%)`,
                }}
              />

              {/* Follow Me Socials */}
              <div className="flex flex-wrap items-center gap-4">
                <span className="text-sm font-semibold">Follow me:</span>
                <div className="flex items-center gap-3">
                  {profile?.github && (
                    <a
                      href={profile.github}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        backgroundColor: palette.surface,
                        color: palette.primary,
                        borderColor: palette.border,
                      }}
                      className="w-11 h-11 rounded-full border flex items-center justify-center hover:-translate-y-1 hover:scale-105 transition-all shadow-sm"
                      aria-label="GitHub"
                    >
                      <Github className="w-5 h-5" />
                    </a>
                  )}
                  {profile?.linkedin && (
                    <a
                      href={profile.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        backgroundColor: palette.surface,
                        color: palette.primary,
                        borderColor: palette.border,
                      }}
                      className="w-11 h-11 rounded-full border flex items-center justify-center hover:-translate-y-1 hover:scale-105 transition-all shadow-sm"
                      aria-label="LinkedIn"
                    >
                      <Linkedin className="w-5 h-5" />
                    </a>
                  )}
                  {profile?.portfolio && (
                    <a
                      href={profile.portfolio}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        backgroundColor: palette.surface,
                        color: palette.primary,
                        borderColor: palette.border,
                      }}
                      className="w-11 h-11 rounded-full border flex items-center justify-center hover:-translate-y-1 hover:scale-105 transition-all shadow-sm"
                      aria-label="Website"
                    >
                      <Globe className="w-5 h-5" />
                    </a>
                  )}
                  {profile?.twitter && (
                    <a
                      href={profile.twitter}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        backgroundColor: palette.surface,
                        color: palette.primary,
                        borderColor: palette.border,
                      }}
                      className="w-11 h-11 rounded-full border flex items-center justify-center hover:-translate-y-1 hover:scale-105 transition-all shadow-sm"
                      aria-label="Twitter"
                    >
                      <Twitter className="w-5 h-5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    style={{
                      backgroundColor: palette.surface,
                      color: palette.primary,
                      borderColor: palette.border,
                    }}
                    className="w-11 h-11 rounded-full border flex items-center justify-center hover:-translate-y-1 hover:scale-105 transition-all shadow-sm"
                    title="Copy Portfolio Link"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Floating Portrait Card */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="gp-float relative w-full max-w-[360px]">
                {profile?.avatar ? (
                  <img
                    src={profile.avatar}
                    alt={displayName}
                    style={{ borderColor: palette.border }}
                    className="w-full aspect-square rounded-[24px] object-cover border-2 shadow-2xl"
                  />
                ) : (
                  <div
                    style={{
                      background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
                    }}
                    className="w-full aspect-square rounded-[24px] shadow-2xl p-8 flex flex-col items-center justify-center text-white text-center relative overflow-hidden"
                  >
                    <div className="w-24 h-24 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center font-serif text-4xl font-bold mb-4 border-2 border-white/40">
                      {displayName
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <h3 className="font-serif text-2xl font-bold">{displayName}</h3>
                    <p className="text-xs font-mono text-white/85 mt-1">{educationSummary}</p>
                    {user?.aceId && (
                      <span className="mt-4 px-3 py-1 rounded-full bg-black/25 text-xs font-mono font-bold">
                        ACE ID · {user.aceId}
                      </span>
                    )}
                  </div>
                )}

                {/* Live Streak / Level Floating Pill */}
                <div
                  style={{
                    backgroundColor: palette.surfaceAlt,
                    borderColor: palette.border,
                    color: palette.text,
                  }}
                  className="absolute -bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-2xl border shadow-xl flex items-center gap-4 text-xs font-mono whitespace-nowrap"
                >
                  <span className="flex items-center gap-1 font-bold text-[#ff6b00]">
                    <Flame className="w-3.5 h-3.5 fill-[#ff6b00]" />
                    {streak?.currentStreak || 1}d Streak
                  </span>
                  <span className="flex items-center gap-1 font-bold text-[#10b981]">
                    <Star className="w-3.5 h-3.5 fill-[#10b981]" />
                    Lvl {user?.level || 1}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. ABOUT ME SECTION (#about) */}
        <section
          id="gp-about"
          style={{
            background: isDark
              ? 'linear-gradient(135deg, #1e2028 0%, #242731 100%)'
              : 'linear-gradient(135deg, #ffffff 0%, #f8f9ff 100%)',
            borderColor: palette.border,
          }}
          className="scroll-mt-24 rounded-3xl border p-6 sm:p-12 shadow-sm"
        >
          <p
            style={{ color: palette.primary }}
            className="text-xs font-bold uppercase tracking-[0.2em] mb-3"
          >
            ABOUT ME
          </p>
          <h2
            style={{
              background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
            className="font-serif text-3xl sm:text-5xl font-bold leading-tight"
          >
            {isSchoolStudent
              ? 'Learning, Creating & Growing Daily'
              : 'Building Meaningful Digital Experiences'}
          </h2>
          <div
            className="w-24 h-1 rounded-full my-6"
            style={{
              background: `linear-gradient(90deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
            }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div style={{ color: palette.textMuted }} className="space-y-3 text-sm sm:text-base leading-relaxed">
                {bioLines.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>

              <h3 className="font-serif text-xl sm:text-2xl font-bold pt-2">
                What Drives Me
              </h3>

              <div className="space-y-4">
                <div
                  style={{
                    backgroundColor: palette.surfaceAlt,
                    borderColor: palette.border,
                    borderLeftColor: palette.primary,
                  }}
                  className="p-5 rounded-2xl border border-l-4 shadow-sm hover:-translate-y-1 transition-transform"
                >
                  <h4 className="font-bold text-sm sm:text-base flex items-center gap-2.5 mb-1.5">
                    <Code2 className="w-5 h-5" style={{ color: palette.primary }} />
                    <span>{isSchoolStudent ? 'Subjects & Strengths' : 'Core Skills'}</span>
                  </h4>
                  <p style={{ color: palette.textMuted }} className="text-xs sm:text-sm">
                    {topSkillsFlat.length > 0
                      ? topSkillsFlat.slice(0, 12).join(', ')
                      : 'Add skills in your ACE Skills Matrix or Profile to highlight your core stack.'}
                  </p>
                </div>

                <div
                  style={{
                    backgroundColor: palette.surfaceAlt,
                    borderColor: palette.border,
                    borderLeftColor: palette.primary,
                  }}
                  className="p-5 rounded-2xl border border-l-4 shadow-sm hover:-translate-y-1 transition-transform"
                >
                  <h4 className="font-bold text-sm sm:text-base flex items-center gap-2.5 mb-1.5">
                    <GraduationCap className="w-5 h-5" style={{ color: palette.primary }} />
                    <span>Education</span>
                  </h4>
                  <p style={{ color: palette.textMuted }} className="text-xs sm:text-sm">
                    {educationSummary}
                  </p>
                </div>

                <div
                  style={{
                    backgroundColor: palette.surfaceAlt,
                    borderColor: palette.border,
                    borderLeftColor: palette.primary,
                  }}
                  className="p-5 rounded-2xl border border-l-4 shadow-sm hover:-translate-y-1 transition-transform"
                >
                  <h4 className="font-bold text-sm sm:text-base flex items-center gap-2.5 mb-1.5">
                    <FolderOpen className="w-5 h-5" style={{ color: palette.primary }} />
                    <span>Projects &amp; Verified Proof</span>
                  </h4>
                  <p style={{ color: palette.textMuted }} className="text-xs sm:text-sm">
                    Built {projects.length} Published Project{projects.length === 1 ? '' : 's'} ·{' '}
                    {achievements.length} Achievement{achievements.length === 1 ? '' : 's'} ·{' '}
                    {badges.length} Earned ACE Badge{badges.length === 1 ? '' : 's'}
                  </p>
                </div>
              </div>
            </div>

            {/* Right Identity Visual */}
            <div className="lg:col-span-5 flex flex-col items-center gap-4">
              {profile?.avatar ? (
                <img
                  src={profile.avatar}
                  alt={`${displayName} portrait`}
                  style={{ borderColor: palette.primary }}
                  className="w-full max-w-[340px] rounded-2xl border-2 object-cover shadow-xl hover:scale-[1.02] transition-transform"
                />
              ) : (
                <div
                  style={{
                    backgroundColor: palette.surfaceAlt,
                    borderColor: palette.border,
                  }}
                  className="w-full max-w-[340px] rounded-2xl border p-6 shadow-xl space-y-4 text-center"
                >
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-[#171310] flex items-center justify-center">
                    <BrandLogo size="md" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#10b981] block">
                      Verified ACE Identity
                    </span>
                    <h4 className="font-serif text-xl font-bold mt-1">{displayName}</h4>
                    <p style={{ color: palette.textMuted }} className="text-xs mt-1">
                      {educationSummary}
                    </p>
                  </div>
                  <div
                    style={{ backgroundColor: palette.surface, borderColor: palette.border }}
                    className="p-3 rounded-xl border grid grid-cols-3 text-center text-xs"
                  >
                    <div>
                      <div className="font-black font-mono">{projects.length}</div>
                      <div style={{ color: palette.textMuted }} className="text-[10px]">
                        Projects
                      </div>
                    </div>
                    <div>
                      <div className="font-black font-mono">{certificates.length}</div>
                      <div style={{ color: palette.textMuted }} className="text-[10px]">
                        Certs
                      </div>
                    </div>
                    <div>
                      <div className="font-black font-mono">{badges.length}</div>
                      <div style={{ color: palette.textMuted }} className="text-[10px]">
                        Badges
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 3. SKILLS SECTION (#services) */}
        <section id="gp-services" className="scroll-mt-24">
          <p
            style={{ color: palette.primary }}
            className="text-xs font-bold uppercase tracking-[0.2em] mb-3"
          >
            {isSchoolStudent ? 'ACADEMIC & TECHNICAL STRENGTHS' : 'TECHNICAL PROFICIENCY'}
          </p>
          <h2
            style={{
              background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
            className="font-serif text-3xl sm:text-5xl font-bold"
          >
            Skills
          </h2>
          <p style={{ color: palette.textMuted }} className="text-sm sm:text-base mt-2">
            Languages, frameworks, tools, and core competencies uploaded by {displayName}
          </p>
          <div
            className="w-24 h-1 rounded-full my-6"
            style={{
              background: `linear-gradient(90deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
            }}
          />

          {skillGroups.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {skillGroups.map((group) => (
                <div
                  key={group.category}
                  style={{
                    backgroundColor: palette.surface,
                    borderColor: palette.border,
                  }}
                  className="p-6 rounded-2xl border-2 shadow-sm hover:-translate-y-2 transition-all duration-300"
                >
                  <h3
                    style={{
                      color: palette.primary,
                      borderBottomColor: palette.primary,
                    }}
                    className="font-bold text-lg pb-2 mb-4 border-b-2 inline-block"
                  >
                    {group.category}
                  </h3>
                  <div className="flex flex-wrap gap-2.5">
                    {group.skills.map((sk) => (
                      <span
                        key={sk}
                        style={{
                          background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
                        }}
                        className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-white shadow-sm hover:-translate-y-1 transition-transform"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{ backgroundColor: palette.surface, borderColor: palette.border }}
              className="p-8 rounded-2xl border text-center space-y-3"
            >
              <p style={{ color: palette.textMuted }} className="text-sm">
                No skills uploaded yet. Add skills in your ACE Skills Matrix or Profile to render skill cards here automatically!
              </p>
              {isOwner && (
                <Link
                  to="/dashboard/skills"
                  style={{ backgroundColor: palette.primary }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white"
                >
                  + Add Skills
                </Link>
              )}
            </div>
          )}
        </section>

        {/* 4. FEATURED PROJECTS SECTION (#project) */}
        <section id="gp-project" className="scroll-mt-24">
          <p
            style={{ color: palette.primary }}
            className="text-xs font-bold uppercase tracking-[0.2em] mb-3"
          >
            MY WORK
          </p>
          <h2
            style={{
              background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
            className="font-serif text-3xl sm:text-5xl font-bold"
          >
            Featured Projects
          </h2>
          <p style={{ color: palette.textMuted }} className="text-sm sm:text-base mt-2 max-w-2xl">
            Live showcase of {displayName}&apos;s uploaded projects, architectures, and interactive builds.
          </p>
          <div
            className="w-24 h-1 rounded-full my-6"
            style={{
              background: `linear-gradient(90deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
            }}
          />

          {/* Dynamic Filter Pills */}
          {projects.length > 0 && (
            <div className="flex flex-wrap gap-2.5 mb-8">
              {projectCategories.map((cat) => {
                const count =
                  cat === 'All'
                    ? projects.length
                    : projects.filter((p) => (p.category || 'Web') === cat).length;
                const active = projectFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setProjectFilter(cat)}
                    style={
                      active
                        ? {
                            background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
                            color: '#ffffff',
                            borderColor: 'transparent',
                          }
                        : {
                            backgroundColor: palette.surface,
                            borderColor: palette.border,
                            color: palette.textMuted,
                          }
                    }
                    className="px-4 py-2 rounded-full border text-xs sm:text-sm font-semibold transition-all hover:-translate-y-0.5"
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {filteredProjects.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProjects.map((proj) => (
                <div
                  key={proj._id}
                  style={{
                    backgroundColor: palette.surface,
                    borderColor: palette.border,
                  }}
                  className="p-6 rounded-2xl border-2 shadow-sm hover:-translate-y-2 transition-all duration-300 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        style={{
                          color: palette.primary,
                          backgroundColor: isDark ? 'rgba(99,102,241,0.16)' : 'rgba(71,74,240,0.08)',
                        }}
                        className="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider"
                      >
                        {proj.category || 'Project'}
                      </span>
                      <span className="text-[11px] font-semibold text-[#10b981]">
                        {proj.status || 'Completed'}
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-3 mb-3">
                      <h3 className="font-bold text-lg leading-snug">{proj.title}</h3>
                      <div className="flex items-center gap-2 shrink-0">
                        {proj.githubUrl && (
                          <a
                            href={proj.githubUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
                            }}
                            className="w-8 h-8 rounded-lg text-white flex items-center justify-center hover:scale-110 transition-transform"
                            title="View Source Code"
                          >
                            <Github className="w-4 h-4" />
                          </a>
                        )}
                        {proj.liveUrl && (
                          <a
                            href={proj.liveUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
                            }}
                            className="w-8 h-8 rounded-lg text-white flex items-center justify-center hover:scale-110 transition-transform"
                            title="Live Demo"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>

                    <p
                      style={{ color: palette.textMuted }}
                      className="text-xs sm:text-sm leading-relaxed mb-5"
                    >
                      {proj.description || 'Verified student project built and published via ACE.'}
                    </p>
                  </div>

                  {Array.isArray(proj.technologies) && proj.technologies.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {proj.technologies.map((tag, idx) => (
                        <span
                          key={idx}
                          style={{
                            color: palette.primary,
                            borderColor: palette.border,
                            backgroundColor: isDark
                              ? 'rgba(99,102,241,0.12)'
                              : 'rgba(71,74,240,0.08)',
                          }}
                          className="px-3 py-1 rounded-full border text-[11px] font-semibold"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{ backgroundColor: palette.surface, borderColor: palette.border }}
              className="p-8 rounded-2xl border text-center space-y-3"
            >
              <p style={{ color: palette.textMuted }} className="text-sm">
                No projects uploaded yet. Projects added in ACE appear here automatically!
              </p>
              {isOwner && (
                <Link
                  to="/dashboard/projects"
                  style={{ backgroundColor: palette.primary }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white"
                >
                  + Upload Project
                </Link>
              )}
            </div>
          )}
        </section>

        {/* 5. CERTIFICATIONS & TRAINING (When uploaded) */}
        {certificates.length > 0 && (
          <section id="gp-certificates" className="scroll-mt-24">
            <p
              style={{ color: palette.primary }}
              className="text-xs font-bold uppercase tracking-[0.2em] mb-3"
            >
              CREDENTIALS
            </p>
            <h2
              style={{
                background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
              className="font-serif text-3xl sm:text-5xl font-bold"
            >
              Certifications &amp; Training
            </h2>
            <div
              className="w-24 h-1 rounded-full my-6"
              style={{
                background: `linear-gradient(90deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {certificates.map((cert) => (
                <div
                  key={cert._id}
                  style={{ backgroundColor: palette.surface, borderColor: palette.border }}
                  className="rounded-2xl border-2 overflow-hidden shadow-sm hover:-translate-y-2 transition-all"
                >
                  <div
                    style={{
                      background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
                    }}
                    className="h-28 flex items-center justify-center text-white"
                  >
                    <Award className="w-11 h-11 opacity-90" />
                  </div>
                  <div className="p-5 space-y-2 text-center">
                    <h3 className="font-bold text-base">{cert.name}</h3>
                    <p style={{ color: palette.primary }} className="text-xs font-semibold">
                      {cert.issuingOrg}
                    </p>
                    {cert.issueDate && (
                      <p
                        style={{ color: palette.textMuted }}
                        className="text-xs inline-flex items-center gap-1"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(cert.issueDate).toLocaleDateString()}
                      </p>
                    )}
                    {cert.credentialUrl && (
                      <div className="pt-2">
                        <a
                          href={cert.credentialUrl}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: palette.primary }}
                          className="text-xs font-bold hover:underline inline-flex items-center gap-1"
                        >
                          Verify Credential <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 6. CODING PLATFORMS (When connected) */}
        {codingProfiles.length > 0 && (
          <section id="gp-coding-platforms" className="scroll-mt-24">
            <p
              style={{ color: palette.primary }}
              className="text-xs font-bold uppercase tracking-[0.2em] mb-3"
            >
              COMPETITIVE PROGRAMMING
            </p>
            <h2
              style={{
                background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
              className="font-serif text-3xl sm:text-5xl font-bold"
            >
              Coding Platforms
            </h2>
            <div
              className="w-24 h-1 rounded-full my-6"
              style={{
                background: `linear-gradient(90deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {codingProfiles.map((cp) => (
                <div
                  key={cp._id}
                  style={{ backgroundColor: palette.surface, borderColor: palette.border }}
                  className="p-6 rounded-2xl border-2 shadow-sm hover:-translate-y-2 transition-all space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-lg">{cp.platform}</h3>
                    <span
                      style={{ color: palette.primary }}
                      className="text-xs font-mono font-bold"
                    >
                      @{cp.username}
                    </span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div
                      style={{ backgroundColor: palette.bg, borderColor: palette.border }}
                      className="p-3 rounded-xl border flex justify-between"
                    >
                      <span style={{ color: palette.textMuted }}>
                        {cp.platform === 'GitHub' ? 'Total Commits' : 'Problems Solved'}
                      </span>
                      <span className="font-mono font-black text-[#10b981]">
                        {(cp.totalSolved || 0).toLocaleString()}
                      </span>
                    </div>
                    {cp.contestRating && (
                      <div
                        style={{ backgroundColor: palette.bg, borderColor: palette.border }}
                        className="p-3 rounded-xl border flex justify-between"
                      >
                        <span style={{ color: palette.textMuted }}>Contest Rating</span>
                        <span className="font-mono font-bold" style={{ color: palette.primary }}>
                          {cp.contestRating}
                        </span>
                      </div>
                    )}
                  </div>
                  {cp.profileUrl && (
                    <a
                      href={cp.profileUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
                      }}
                      className="w-full py-2.5 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <span>View Profile</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 7. INTERNSHIPS & WORK EXPERIENCE (When uploaded) */}
        {internships.length > 0 && (
          <section id="gp-internships" className="scroll-mt-24">
            <p
              style={{ color: palette.primary }}
              className="text-xs font-bold uppercase tracking-[0.2em] mb-3"
            >
              EXPERIENCE
            </p>
            <h2
              style={{
                background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
              className="font-serif text-3xl sm:text-5xl font-bold"
            >
              Work &amp; Internships
            </h2>
            <div
              className="w-24 h-1 rounded-full my-6"
              style={{
                background: `linear-gradient(90deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
              }}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {internships.map((intern) => (
                <div
                  key={intern._id}
                  style={{ backgroundColor: palette.surface, borderColor: palette.border }}
                  className="p-6 rounded-2xl border-2 shadow-sm hover:-translate-y-2 transition-all space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <div
                      style={{
                        background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
                      }}
                      className="w-11 h-11 rounded-xl text-white flex items-center justify-center shrink-0"
                    >
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg leading-snug">{intern.role}</h3>
                      <p style={{ color: palette.primary }} className="text-xs font-semibold">
                        {intern.company}
                      </p>
                    </div>
                  </div>
                  <p style={{ color: palette.textMuted }} className="text-xs sm:text-sm leading-relaxed">
                    {intern.description}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 8. ACHIEVEMENTS & BADGES (When uploaded) */}
        {(achievements.length > 0 || badges.length > 0) && (
          <section className="space-y-6">
            <div>
              <p
                style={{ color: palette.primary }}
                className="text-xs font-bold uppercase tracking-[0.2em] mb-3"
              >
                HONORS &amp; MILESTONES
              </p>
              <h2
                style={{
                  background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
                className="font-serif text-3xl sm:text-5xl font-bold"
              >
                Achievements &amp; Badges
              </h2>
            </div>

            {achievements.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {achievements.map((ach) => (
                  <div
                    key={ach._id}
                    style={{ backgroundColor: palette.surface, borderColor: palette.border }}
                    className="p-4 rounded-2xl border flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                        <Trophy className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-sm">{ach.title}</h4>
                        <p style={{ color: palette.textMuted }} className="text-xs">
                          {ach.organization} {ach.position ? `· ${ach.position}` : ''}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {badges.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {badges.map((b) => (
                  <div
                    key={b._id || b.slug}
                    style={{ backgroundColor: palette.surface, borderColor: palette.border }}
                    className="px-4 py-2.5 rounded-2xl border flex items-center gap-2.5 text-xs font-bold"
                  >
                    <span className="text-lg">{b.icon || '🏅'}</span>
                    <span>{b.name}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 9. CONTACT SECTION (#contact) */}
        <section
          id="gp-contact"
          style={{ backgroundColor: palette.surface, borderColor: palette.border }}
          className="scroll-mt-24 rounded-3xl border p-6 sm:p-12 shadow-sm"
        >
          <p
            style={{ color: palette.primary }}
            className="text-xs font-bold uppercase tracking-[0.2em] mb-3"
          >
            GET IN TOUCH
          </p>
          <h2
            style={{
              background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
            className="font-serif text-3xl sm:text-5xl font-bold mb-8"
          >
            Contact Me
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Info + QR Pass */}
            <div className="lg:col-span-5 space-y-5">
              <p style={{ color: palette.textMuted }} className="text-sm sm:text-base leading-relaxed">
                Have a question, project idea, or opportunity? Send a direct message — it goes straight to{' '}
                <strong style={{ color: palette.text }}>{displayName}&apos;s</strong> ACE inbox.
              </p>

              <div className="space-y-3 text-sm">
                {user?.email && (
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5" style={{ color: palette.primary }} />
                    <span className="break-all">{user.email}</span>
                  </div>
                )}
                {(profile?.city || profile?.state || profile?.location) && (
                  <div className="flex items-center gap-3">
                    <MapPin className="w-5 h-5" style={{ color: palette.primary }} />
                    <span>
                      {[profile?.city, profile?.state].filter(Boolean).join(', ') ||
                        profile?.location}
                    </span>
                  </div>
                )}
                {user?.aceId && (
                  <div className="flex items-center gap-3 font-mono text-xs font-bold">
                    <Sparkles className="w-5 h-5" style={{ color: palette.accent }} />
                    <span>ACE ID: {user.aceId}</span>
                  </div>
                )}
              </div>

              {qrDataUrl && (
                <div
                  style={{ backgroundColor: palette.surfaceAlt, borderColor: palette.border }}
                  className="p-4 rounded-2xl border inline-flex items-center gap-4"
                >
                  <img
                    src={qrDataUrl}
                    alt="Scan to open portfolio"
                    className="w-20 h-20 rounded-lg bg-white p-1 border"
                  />
                  <div className="text-xs space-y-1">
                    <span className="font-bold flex items-center gap-1">
                      <QrCode className="w-3.5 h-3.5" style={{ color: palette.primary }} />
                      Scan Portfolio QR
                    </span>
                    <p style={{ color: palette.textMuted }} className="text-[11px]">
                      /u/{username}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Right Interactive Contact Form */}
            <form
              onSubmit={handleContactSubmit}
              style={{ backgroundColor: palette.surfaceAlt, borderColor: palette.border }}
              className="lg:col-span-7 p-6 sm:p-8 rounded-2xl border shadow-sm space-y-4"
            >
              {msgSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                  <Check className="w-4 h-4" /> Message delivered successfully!
                </div>
              )}
              {msgError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
                  <X className="w-4 h-4" /> {msgError}
                </div>
              )}

              <div>
                <input
                  type="text"
                  required
                  placeholder="Your Name"
                  value={contactForm.name}
                  onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                  style={{
                    backgroundColor: palette.bg,
                    borderColor: palette.border,
                    color: palette.text,
                  }}
                  className="w-full px-4 py-3 rounded-xl border-2 text-sm focus:outline-none focus:border-[#474af0] transition-colors"
                />
              </div>

              <div>
                <input
                  type="email"
                  required
                  placeholder="Your Email"
                  value={contactForm.email}
                  onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                  style={{
                    backgroundColor: palette.bg,
                    borderColor: palette.border,
                    color: palette.text,
                  }}
                  className="w-full px-4 py-3 rounded-xl border-2 text-sm focus:outline-none focus:border-[#474af0] transition-colors"
                />
              </div>

              <div>
                <textarea
                  rows={4}
                  required
                  placeholder="Your Message"
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                  style={{
                    backgroundColor: palette.bg,
                    borderColor: palette.border,
                    color: palette.text,
                  }}
                  className="w-full px-4 py-3 rounded-xl border-2 text-sm focus:outline-none focus:border-[#474af0] transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={sendingMsg}
                style={{
                  background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
                }}
                className="w-full py-3 rounded-xl text-white font-semibold text-sm shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-60"
              >
                {sendingMsg ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </section>
      </main>

      {/* ─── Footer (Matching Reference Layout) ─── */}
      <footer
        style={{ backgroundColor: palette.footerBg, borderColor: palette.border }}
        className="border-t text-gray-300 py-12 px-5 sm:px-8"
      >
        <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-8 items-start">
          <div>
            <h3
              style={{
                background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
              className="font-serif text-2xl font-bold mb-2"
            >
              {displayName}
            </h3>
            <p className="text-xs text-gray-400">
              {educationSummary}
            </p>
          </div>

          <ul className="space-y-2 text-sm">
            {navItems.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-3">
            {profile?.github && (
              <a
                href={profile.github}
                target="_blank"
                rel="noreferrer"
                style={{
                  background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
                }}
                className="w-10 h-10 rounded-full text-white flex items-center justify-center hover:scale-110 transition-transform"
              >
                <Github className="w-4 h-4" />
              </a>
            )}
            {profile?.linkedin && (
              <a
                href={profile.linkedin}
                target="_blank"
                rel="noreferrer"
                style={{
                  background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.accent} 100%)`,
                }}
                className="w-10 h-10 rounded-full text-white flex items-center justify-center hover:scale-110 transition-transform"
              >
                <Linkedin className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>

        <div className="max-w-6xl mx-auto mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-400">
          <p>
            © {new Date().getFullYear()} {displayName}. All rights reserved.
          </p>
          <Link to="/" className="hover:opacity-90 transition-opacity">
            <BrandLogo variant="horizontal" theme="dark" size="sm" />
          </Link>
        </div>
      </footer>

      {/* Floating Scroll to Top Button */}
      {showBackTop && !embedded && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          style={{ backgroundColor: palette.primary }}
          className="fixed bottom-8 right-8 z-50 w-12 h-12 rounded-full text-white shadow-xl flex items-center justify-center hover:scale-110 transition-transform"
          title="Back to top"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}

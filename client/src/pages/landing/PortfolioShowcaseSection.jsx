import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Code2,
  ExternalLink,
  Flame,
  FolderGit2,
  Globe,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAuthModal } from '../../context/AuthModalContext';
import { FadeIn, LeetCodeRing, EASE_PREMIUM } from '../../components/common/MotionPrimitives';

export default function PortfolioShowcaseSection({ track = 'college' }) {
  const { user, isAuthenticated } = useAuth();
  const { openLogin, openRegister } = useAuthModal();
  const [activeTab, setActiveTab] = useState('overview');
  const isSchool = track === 'school';

  const publicUrl =
    isAuthenticated && user?.username ? `/u/${user.username}` : '/register';

  const collegePillars = [
    {
      icon: ShieldCheck,
      title: 'Activity-Backed Proof',
      desc: 'Live synced LeetCode problem difficulty breakdown and GitHub repository activity instead of self-reported claims.',
    },
    {
      icon: Globe,
      title: 'Recruiter-Ready Single URL',
      desc: 'Share one minimal architectural profile (/u/handle) on resumes, LinkedIn headlines, and placement portals.',
    },
    {
      icon: Award,
      title: 'Cryptographic Credential Ledger',
      desc: 'Projects, internships, streaks, and verified competition milestones organized with zero clutter.',
    },
  ];

  const schoolPillars = [
    {
      icon: ShieldCheck,
      title: 'Verified Class Progress',
      desc: 'Live problem-solving counts across Easy, Medium & Hard NCERT difficulty alongside daily attendance.',
    },
    {
      icon: Globe,
      title: 'Clean Student Profile Link',
      desc: 'Share one tidy profile (/u/handle) linked right to the QR code on your Virtual School ID card.',
    },
    {
      icon: Award,
      title: 'Assessments & Honor Badges',
      desc: 'Proctored exam scores, completed Study Plans, and 3-scope leaderboard placements built cleanly.',
    },
  ];

  const pillars = isSchool ? schoolPillars : collegePillars;

  const sampleProjects = isSchool
    ? [
        {
          title: 'Fractions, Integers & Geometry Sprint',
          stack: 'Mathematics · NCERT Class 7',
          metrics: '35 / 35 Solved · 100% Completion',
          badge: 'Subject Mastered',
        },
        {
          title: 'Heat, Light & Motion Proctored Mock',
          stack: 'Science & Logic · Term Exam',
          metrics: '96% Accuracy · Fullscreen Verified',
          badge: 'Top Score',
        },
      ]
    : [
        {
          title: 'Distributed Raft KV Store',
          stack: 'Go · gRPC · BoltDB',
          metrics: '48k ops/s · Fault-tolerant consensus',
          badge: 'Verified Repo',
        },
        {
          title: 'AI ATS Resume Architect',
          stack: 'React · Node.js · MongoDB',
          metrics: 'Real-time keyword parsing & PDF export',
          badge: 'Featured Build',
        },
      ];

  const sampleBadges = isSchool
    ? [
        { name: 'Class 7 Scholar', icon: '🏅', detail: '86/100 Syllabus Solves' },
        { name: 'Assessment Ace', icon: '🛡️', detail: '92% Avg Proctored Score' },
        { name: '28-Day Streak', icon: '🔥', detail: 'Zero Missed Days' },
        { name: 'Brain Game Champ', icon: '🎮', detail: '45+ Quick Math Rounds' },
      ]
    : [
        { name: 'Coding Pioneer', icon: '💻', detail: '400+ Verified DSA Solves' },
        { name: 'Algorithm Ace', icon: '⚡', detail: 'Top 8% Contest Rating' },
        { name: '27-Day Streak', icon: '🔥', detail: 'Zero Missed Days' },
        { name: 'Open Source Builder', icon: '🚀', detail: '140+ GitHub Commits' },
      ];

  return (
    <section
      id="portfolio"
      className="py-24 sm:py-28 bg-white border-b border-[#E8E2D8] relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left narrative column */}
          <div className="lg:col-span-5 space-y-7">
            <FadeIn inView>
              <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#FF6B00] block mb-3">
                {isSchool ? '06 · PUBLIC SCHOOL DOSSIER' : '06 · PUBLIC STUDENT PORTFOLIO'}
              </span>
              <h2 className="font-serif font-semibold text-3xl sm:text-4xl lg:text-5xl text-[#1B1B1B] tracking-tight leading-[1.13]">
                {isSchool
                  ? 'One Clean Profile. Real Academic Effort.'
                  : 'One Shareable Link. Zero Empty Claims.'}
              </h2>
              <p className="text-sm sm:text-base text-[#5C564F] mt-4 leading-relaxed">
                {isSchool
                  ? 'Every school scholar gets a clean, parent-ready dossier highlighting solved class problems, exam badges, streaks, and leaderboard standing.'
                  : 'Every student receives a clean, instant public dossier showcasing verified coding metrics, projects, badges, and growth velocity in one memorable link.'}
              </p>
            </FadeIn>

            <div className="space-y-4">
              {pillars.map((pillar, idx) => {
                const Icon = pillar.icon;
                return (
                  <FadeIn key={pillar.title} inView delay={0.05 * idx}>
                    <div className="flex items-start gap-3.5 p-4 rounded-xl bg-[#FAF7F2] border border-[#EAE4DC]">
                      <div className="w-9 h-9 rounded-lg bg-white border border-[#E8E2D8] text-[#FF6B00] flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-[#1B1B1B]">{pillar.title}</h3>
                        <p className="text-xs text-[#6B645C] leading-relaxed mt-0.5">
                          {pillar.desc}
                        </p>
                      </div>
                    </div>
                  </FadeIn>
                );
              })}
            </div>

            <FadeIn inView delay={0.18} className="pt-1 flex flex-wrap items-center gap-3.5">
              {isAuthenticated && user?.username ? (
                <Link
                  to={publicUrl}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#161310] hover:bg-[#27221D] text-white font-semibold text-xs sm:text-sm tracking-wide transition-all duration-300 shadow-sm group"
                >
                  <span>{`Open /u/${user.username}`}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => openRegister()}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#161310] hover:bg-[#27221D] text-white font-semibold text-xs sm:text-sm tracking-wide transition-all duration-300 shadow-sm group cursor-pointer"
                >
                  <span>Claim Your /u/ Handle</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              )}
              {isAuthenticated ? (
                <Link
                  to="/dashboard/portfolio"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#D8CFC3] hover:border-[#1B1B1B] text-[#1B1B1B] font-semibold text-xs sm:text-sm tracking-wide transition-colors"
                >
                  <span>Customize Portfolio</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => openLogin()}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#D8CFC3] hover:border-[#1B1B1B] text-[#1B1B1B] font-semibold text-xs sm:text-sm tracking-wide transition-colors cursor-pointer"
                >
                  <span>Student Login</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                </button>
              )}
            </FadeIn>
          </div>

          {/* Right interactive architectural browser frame */}
          <div className="lg:col-span-7">
            <FadeIn inView delay={0.12}>
              <div className="rounded-2xl bg-[#151210] text-[#F7F4EE] border border-[#2C2620] shadow-studio overflow-hidden">
                {/* Browser window chrome */}
                <div className="px-4 py-3 bg-[#1E1A16] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#FF6B00]/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#D8B692]/60" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#57C76F]/75" />
                  </div>

                  <div className="flex items-center gap-2 px-3 py-1 rounded-md bg-black/35 border border-white/10 text-[11px] font-mono text-[#D8B692] max-w-full overflow-hidden">
                    <Globe className="w-3 h-3 text-[#57C76F] shrink-0" />
                    <span className="truncate">
                      {isSchool ? 'ace.dev/u/ananya-sharma' : 'ace.dev/u/aman-kumar'}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#57C76F]">
                    <CheckCircle2 className="w-3 h-3" />
                    Public Live
                  </span>
                </div>

                {/* Inner profile canvas */}
                <div className="p-5 sm:p-7 space-y-5">
                  {/* Profile header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#FF6B00] to-[#FFA116] text-white font-bold text-base flex items-center justify-center shadow-orange shrink-0">
                        {isSchool ? 'AS' : 'AK'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base sm:text-lg font-bold text-white">
                            {isSchool ? 'Ananya Sharma' : 'Aman Kumar'}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full bg-[#57C76F]/15 border border-[#57C76F]/30 text-[10px] font-semibold text-[#57C76F]">
                            Verified
                          </span>
                        </div>
                        <p className="text-xs text-[#B8B0A6]">
                          {isSchool
                            ? 'Class 7 CBSE · Delhi Public School'
                            : "B.Tech Computer Science '26 · IIT Delhi"}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FF6B00]/15 border border-[#FF6B00]/30 text-[11px] font-semibold text-[#FFA116]">
                        <Flame className="w-3.5 h-3.5 text-[#FF6B00]" />
                        {isSchool ? 'Day 28 Streak' : 'Day 27 Streak'}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/10 text-[11px] font-semibold text-white">
                        <Trophy className="w-3.5 h-3.5 text-[#57C76F]" />
                        {isSchool ? 'Lvl 9 · 2,140 XP' : 'Lvl 14 · 4,820 XP'}
                      </span>
                    </div>
                  </div>

                  {/* Interactive preview switcher */}
                  <div className="flex items-center gap-1.5 p-1 rounded-xl bg-black/30 border border-white/10 w-fit">
                    {[
                      { id: 'overview', label: 'Overview' },
                      { id: 'projects', label: isSchool ? 'Subjects (2)' : 'Projects (2)' },
                      { id: 'badges', label: 'Badges (4)' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                          activeTab === tab.id
                            ? 'bg-[#D8B692] text-[#14110F]'
                            : 'text-[#B8B0A6] hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Tab content */}
                  <AnimatePresence mode="wait">
                    {activeTab === 'overview' && (
                      <motion.div
                        key={`overview-${track}`}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.25, ease: EASE_PREMIUM }}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center"
                      >
                        <div className="sm:col-span-5 flex items-center justify-center p-4 rounded-xl bg-white/[0.03] border border-white/10">
                          <LeetCodeRing
                            easy={isSchool ? 42 : 224}
                            medium={isSchool ? 31 : 170}
                            hard={isSchool ? 13 : 44}
                            total={isSchool ? 86 : 438}
                            size={120}
                            strokeWidth={9}
                            dark
                            label="Solved"
                          />
                        </div>

                        <div className="sm:col-span-7 space-y-3">
                          <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between">
                            <div>
                              <span className="text-[11px] uppercase tracking-wider text-gray-400 block">
                                {isSchool ? 'Assessment Standing' : 'LeetCode Sync'}
                              </span>
                              <span className="text-sm font-bold text-white">
                                {isSchool
                                  ? '92% Avg Proctored Score'
                                  : 'Top 8.4% Contest Rating'}
                              </span>
                            </div>
                            <Code2 className="w-5 h-5 text-[#FFA116]" />
                          </div>

                          <div className="grid grid-cols-3 gap-2 text-center">
                            <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10">
                              <span className="text-[10px] text-gray-400 block">Easy</span>
                              <span className="text-sm font-bold font-mono text-[#57C76F]">
                                {isSchool ? 42 : 224}
                              </span>
                            </div>
                            <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10">
                              <span className="text-[10px] text-gray-400 block">Medium</span>
                              <span className="text-sm font-bold font-mono text-[#FFA116]">
                                {isSchool ? 31 : 170}
                              </span>
                            </div>
                            <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10">
                              <span className="text-[10px] text-gray-400 block">Hard</span>
                              <span className="text-sm font-bold font-mono text-[#EF4444]">
                                {isSchool ? 13 : 44}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {(isSchool
                              ? ['Class 7 Topper', 'Proctored Ready', 'Cheatsheet Pro']
                              : ['Coding Pioneer', 'Algorithm Ace', 'GitHub Synced']
                            ).map((chip) => (
                              <span
                                key={chip}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/[0.05] border border-white/10 text-[11px] text-[#E6DFD3]"
                              >
                                <Sparkles className="w-3 h-3 text-[#FF6B00]" />
                                {chip}
                              </span>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {activeTab === 'projects' && (
                      <motion.div
                        key="projects"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.25, ease: EASE_PREMIUM }}
                        className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                      >
                        {sampleProjects.map((proj) => (
                          <div
                            key={proj.title}
                            className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <FolderGit2 className="w-4 h-4 text-[#FF6B00]" />
                              <span className="px-2 py-0.5 rounded-full bg-[#57C76F]/15 text-[10px] font-semibold text-[#57C76F]">
                                {proj.badge}
                              </span>
                            </div>
                            <h4 className="text-sm font-bold text-white">{proj.title}</h4>
                            <p className="text-[11px] font-mono text-[#D8B692]">{proj.stack}</p>
                            <p className="text-xs text-gray-400">{proj.metrics}</p>
                          </div>
                        ))}
                      </motion.div>
                    )}

                    {activeTab === 'badges' && (
                      <motion.div
                        key="badges"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.25, ease: EASE_PREMIUM }}
                        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                      >
                        {sampleBadges.map((b) => (
                          <div
                            key={b.name}
                            className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center gap-3"
                          >
                            <span className="w-9 h-9 rounded-lg bg-white/[0.07] flex items-center justify-center text-lg shrink-0">
                              {b.icon}
                            </span>
                            <div>
                              <h4 className="text-xs sm:text-sm font-bold text-white">{b.name}</h4>
                              <p className="text-[11px] text-gray-400">{b.detail}</p>
                            </div>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </div>
    </section>
  );
}

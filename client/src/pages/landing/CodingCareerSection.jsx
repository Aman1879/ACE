import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, Terminal, UserCheck, Award, FileCode, Share2 } from 'lucide-react';
import { FadeIn, LeetCodeRing } from '../../components/common/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useAuthModal } from '../../context/AuthModalContext';

export default function CodingCareerSection() {
  const { isAuthenticated } = useAuth();
  const { openRegister } = useAuthModal();
  const steps = [
    { num: '01', icon: UserCheck, title: 'Create Student Identity', desc: 'Register with campus details and sign in to activate Day 1 streak and Genesis XP.' },
    { num: '02', icon: Terminal, title: 'Connect Real Platforms', desc: 'Link LeetCode, GitHub & Codeforces handles for live verified progress.' },
    { num: '03', icon: Award, title: 'Log Proof & Projects', desc: 'Add certificates, builds, and sprint goals to unlock badges automatically.' },
    { num: '04', icon: Share2, title: 'Generate & Share', desc: 'Export an ATS resume and share /u/username directly with recruiters.' },
  ];

  return (
    <section id="how-it-works" className="py-24 sm:py-28 bg-[#FAF7F2] border-b border-[#E8E2D8]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left: Narrative & 4-Step Pipeline */}
          <FadeIn inView className="lg:col-span-6 space-y-6">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#FF6B00] block mb-3">
                03 · CODING &amp; CAREER PROGRESS
              </span>
              <h2 className="font-serif font-semibold text-3xl sm:text-4xl text-[#1B1B1B] tracking-tight leading-[1.15]">
                Verified Engineering Metrics, Not Self-Reported Estimates.
              </h2>
              <p className="text-sm sm:text-base text-[#5C564F] mt-3 leading-relaxed">
                ACE connects directly to your official coding profiles so your solved counts, contest percentile, and commit consistency stay accurate and trustworthy.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {steps.map((s) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.num}
                    className="p-4 rounded-2xl bg-white border border-[#E8E2D8] shadow-sm space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-lg bg-[#FFF1E6] text-[#FF6B00] flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] font-mono font-bold text-[#6B7280]">{s.num}</span>
                    </div>
                    <h4 className="text-sm font-bold text-[#1B1B1B]">{s.title}</h4>
                    <p className="text-xs text-[#6B7280] leading-relaxed">{s.desc}</p>
                  </div>
                );
              })}
            </div>

            <div className="pt-2">
              {isAuthenticated ? (
                <Link
                  to="/dashboard/coding"
                  className="inline-flex items-center gap-2 text-xs font-bold text-[#FF6B00] hover:underline"
                >
                  <span>Start tracking your coding progress</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => openRegister()}
                  className="inline-flex items-center gap-2 text-xs font-bold text-[#FF6B00] hover:underline cursor-pointer"
                >
                  <span>Start tracking your coding progress</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </FadeIn>

          {/* Right: Obsidian Live Telemetry Preview Panel */}
          <FadeIn inView delay={0.12} className="lg:col-span-6">
            <div className="rounded-3xl bg-[#161310] text-white border border-white/10 shadow-studio p-6 sm:p-8 space-y-6 relative overflow-hidden">
              <div className="absolute -top-24 -right-24 w-64 h-64 bg-[#FF6B00]/15 rounded-full blur-3xl pointer-events-none" />

              <div className="flex items-center justify-between border-b border-white/10 pb-4 relative z-10">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#FFA116] block">
                    Live Profile Sync
                  </span>
                  <h3 className="font-serif text-xl font-semibold text-white mt-0.5">
                    Algorithmic Mastery Overview
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#57C76F]/15 text-[#57C76F] border border-[#57C76F]/30 text-[11px] font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Live Verified
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-7 relative z-10">
                <LeetCodeRing
                  easy={182}
                  medium={214}
                  hard={42}
                  total={438}
                  size={156}
                  strokeWidth={10}
                  dark
                  label="Solved"
                />

                <div className="flex-1 w-full space-y-3 text-xs">
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
                    <span className="text-gray-300 font-semibold">LeetCode Contest Rating</span>
                    <span className="font-mono font-bold text-[#FFA116]">1,940 (Top 4.1%)</span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
                    <span className="text-gray-300 font-semibold">GitHub Yearly Commits</span>
                    <span className="font-mono font-bold text-[#57C76F]">1,420 Commits</span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
                    <span className="text-gray-300 font-semibold">Codeforces Peak</span>
                    <span className="font-mono font-bold text-sky-400">1,620 Specialist</span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between text-xs text-gray-300 relative z-10">
                <span className="flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-[#FF6B00]" />
                  Exportable as a verified Career Summary
                </span>
                <span className="font-mono text-[10px] text-[#57C76F]">Verified ✓</span>
              </div>
            </div>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}

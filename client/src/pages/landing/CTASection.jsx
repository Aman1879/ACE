import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Download, Sparkles, Terminal } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAuthModal } from '../../context/AuthModalContext';
import { FadeIn } from '../../components/common/MotionPrimitives';

import { isSuperAdmin } from '../../utils/adminAuth';

export default function CTASection({ track = 'college' }) {
  const { isAuthenticated, user } = useAuth();
  const superAdmin = isSuperAdmin(user);
  const { openLogin, openRegister } = useAuthModal();
  const isSchool = track === 'school';

  return (
    <section
      id="cta"
      className="py-24 sm:py-28 bg-[#151210] text-[#F7F4EE] relative overflow-hidden border-t border-white/10"
    >
      {/* Warm architectural candlelight ambience echoing the study lamp */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 65% 75% at 50% 0%, rgba(216,160,96,0.16) 0%, rgba(255,107,0,0.06) 40%, transparent 75%)',
        }}
      />

      <div className="max-w-5xl mx-auto px-5 sm:px-8 lg:px-10 relative z-10">
        <FadeIn inView>
          <div className="relative rounded-3xl bg-[#1C1814]/90 text-white p-9 sm:p-16 text-center shadow-studio border border-white/10 overflow-hidden">
            <div className="absolute -top-16 right-0 w-72 h-72 bg-[#FF6B00]/15 rounded-full blur-[110px] pointer-events-none" />
            <div className="absolute -bottom-16 left-0 w-72 h-72 bg-[#57C76F]/15 rounded-full blur-[110px] pointer-events-none" />

            <div className="relative z-10 space-y-6">
              <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#FFA116] block">
                {isSchool ? '07 · BEGIN YOUR SCHOOL JOURNEY' : '07 · BEGIN YOUR JOURNEY'}
              </span>

              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/15 text-xs font-semibold text-[#E8DFD2]">
                <Sparkles className="w-3.5 h-3.5 text-[#FFA116]" />
                <span>Start Free Today · Instant +100 XP Genesis Kit</span>
              </div>

              <h2 className="font-serif font-semibold text-3xl sm:text-5xl text-white max-w-2xl mx-auto tracking-tight leading-[1.13]">
                {isSchool ? 'Your Class Mastery Starts Here.' : 'Your Journey Begins Here.'}
              </h2>

              <p className="text-sm sm:text-base text-[#B8B0A6] max-w-xl mx-auto leading-relaxed">
                {isSchool
                  ? 'Unify 100 syllabus problems per class, study plans, camera-proctored assessments, cheatsheets, and ACE Store rewards built for Classes 3–10.'
                  : 'Unify your LeetCode ratings, GitHub commits, projects, streaks, and ATS resumes in one focused studio built for student engineers.'}
              </p>

              <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-4">
                {isAuthenticated ? (
                  <Link
                    to={superAdmin ? '/admin' : '/dashboard'}
                    className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-lg bg-[#D8B692] hover:bg-[#e5c7a7] text-[#14110F] font-semibold text-sm tracking-wide shadow-sm transition-all duration-300 w-full sm:w-auto group"
                  >
                    <span>{superAdmin ? 'Open Control Centre' : 'Go to Dashboard'}</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => openRegister()}
                    className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-lg bg-[#D8B692] hover:bg-[#e5c7a7] text-[#14110F] font-semibold text-sm tracking-wide shadow-sm transition-all duration-300 w-full sm:w-auto group cursor-pointer"
                  >
                    <span>Get Started Free</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </button>
                )}
                {isAuthenticated ? (
                  !superAdmin ? (
                    <Link
                      to="/dashboard/portfolio"
                      className="inline-flex items-center justify-center gap-2 font-semibold text-sm text-[#EAE4DC] hover:text-white px-7 py-3.5 rounded-lg border border-white/25 hover:border-white/50 hover:bg-white/[0.06] transition-all w-full sm:w-auto"
                    >
                      <Terminal className="w-4 h-4 text-[#FFA116]" />
                      <span>View My Portfolio</span>
                    </Link>
                  ) : null
                ) : (
                  <button
                    type="button"
                    onClick={() => openLogin()}
                    className="inline-flex items-center justify-center gap-2 font-semibold text-sm text-[#EAE4DC] hover:text-white px-7 py-3.5 rounded-lg border border-white/25 hover:border-white/50 hover:bg-white/[0.06] transition-all w-full sm:w-auto cursor-pointer"
                  >
                    <Terminal className="w-4 h-4 text-[#FFA116]" />
                    <span>Student Login</span>
                  </button>
                )}
              </div>

              <div className="pt-2 flex justify-center">
                <a
                  href="/downloads/ACE-Android.apk"
                  download="ACE-Android.apk"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FF6B00]/15 hover:bg-[#FF6B00] border border-[#FF6B00]/40 text-[#FFA116] hover:text-white text-xs font-bold transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Direct Android Download (ACE-Android.apk)</span>
                </a>
              </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

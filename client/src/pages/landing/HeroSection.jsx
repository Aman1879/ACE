import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Download, GraduationCap, School } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAuthModal } from '../../context/AuthModalContext';
import WorkspacePhotoStage from '../../components/landing/WorkspacePhotoStage';
import heroWorkspace8k from '../../assets/hero-workspace-8k.webp';

const HERO_EASE = [0.22, 1, 0.36, 1];

import { isSuperAdmin } from '../../utils/adminAuth';

export default function HeroSection({ track = 'college', onSelectTrack = null }) {
  const { isAuthenticated, user } = useAuth();
  const superAdmin = isSuperAdmin(user);
  const { openRegister } = useAuthModal();
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [lampOn, setLampOn] = useState(false);
  const isSchool = track === 'school';

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    // Ultra-subtle cinematic room drift matching reference serenity
    setParallax({ x: -nx * 10, y: -ny * 7 });
  };

  const handleExploreClick = (e) => {
    e.preventDefault();
    const el = document.getElementById('discover');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="hero"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        setParallax({ x: 0, y: 0 });
        setLampOn(false);
      }}
      className="relative w-full min-h-screen lg:h-screen lg:min-h-[680px] lg:max-h-[1080px] overflow-hidden bg-[#1D1814] text-white flex flex-col justify-between pt-20 lg:pt-0"
    >
      {/* ─── DESKTOP LAYER: Exact Reference Room + Interactive Hanging Lamp & Laptop ─────── */}
      <div className="hidden lg:block absolute inset-0 z-10">
        <WorkspacePhotoStage
          mode="cover"
          parallaxX={parallax.x}
          parallaxY={parallax.y}
          lampOn={lampOn}
          onLampHoverStart={() => setLampOn(true)}
          onLampHoverEnd={() => setLampOn(false)}
          onLampToggle={() => setLampOn((prev) => !prev)}
          track={track}
          onSelectTrack={onSelectTrack}
        />

        {/* Delicate left vignette matching the reference chiaroscuro wall depth */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(16,13,10,0.42) 0%, rgba(16,13,10,0.16) 35%, transparent 58%)',
          }}
        />
      </div>

      {/* ─── MOBILE / TABLET WALL BACKDROP ABOVE STACKED ROOM VISUAL ─────────── */}
      <div className="lg:hidden absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <img
          src={heroWorkspace8k}
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover opacity-20 blur-md scale-110"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, #211C17 0%, #1C1713 55%, #16120F 100%)',
          }}
        />
      </div>

      {/* ─── FOREGROUND EDITORIAL COPY (LEFT COLUMN matching Reference Layout) ─ */}
      <div className="relative z-20 pointer-events-none flex-1 max-w-7xl w-full mx-auto px-5 sm:px-8 lg:px-10 flex flex-col justify-center lg:pt-8">
        <div className="pointer-events-auto max-w-xl lg:max-w-[420px] xl:max-w-[505px] py-6 sm:py-8 lg:py-0 space-y-5">
          {onSelectTrack && (
            <div className="lg:hidden inline-flex items-center gap-1 p-1 rounded-xl bg-[#191410]/90 border border-[#C6A57D]/35">
              {[
                { id: 'college', label: 'College', icon: GraduationCap },
                { id: 'school', label: 'School', icon: School },
              ].map((item) => {
                const Icon = item.icon;
                const active = track === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTrack(item.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${active
                      ? 'bg-[#D8B692] text-[#14100D] shadow-sm'
                      : 'text-[#C8C0B6] hover:text-white'
                      }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <motion.div
            key={`eyebrow-${track}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: HERO_EASE }}
            className="text-[10px] sm:text-[11px] font-sans font-bold uppercase tracking-[0.26em] text-[#D7B58B]"
          >
            {isSchool
              ? 'SCHOOL LEARNING ENGINE · CLASSES 3–10'
              : 'ACADEMIC & CAREER ENGINE'}
          </motion.div>

          <h1 className="font-serif font-semibold text-[2.15rem] sm:text-[3.1rem] lg:text-[3.15rem] xl:text-[3.65rem] text-[#F7F4EE] leading-[1.09] tracking-[-0.015em]">
            {(isSchool
              ? ['Your Class.', 'Your Mastery.', 'Your Future.']
              : ['Your Journey.', 'Your Growth.', 'Your Future.']
            ).map((line, i) => (
              <motion.span
                key={`${track}-${line}`}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.1 + i * 0.1, ease: HERO_EASE }}
                className="block sm:whitespace-nowrap"
              >
                {line}
              </motion.span>
            ))}
          </h1>

          <motion.p
            key={`desc-${track}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.2, ease: HERO_EASE }}
            className="text-sm sm:text-[15px] text-[#C8C0B6] leading-[1.7] max-w-md font-normal"
          >
            {isSchool
              ? 'One focused school studio with 100 syllabus problems per class, guided study plans, proctored assessments, brain games, and class leaderboards.'
              : 'One unified platform to manage your academic achievements, track coding progress, build your portfolio and take control of your career journey.'}
          </motion.p>

          {/* Reference Button Styling: Warm Architectural Taupe Fill + 1px Bordered Button + Slim Android Phone APK Button */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.96, ease: HERO_EASE }}
            className="flex flex-wrap items-center gap-2.5 min-[375px]:gap-3.5 sm:gap-4 pt-2"
          >
            <a
              href="#discover"
              onClick={handleExploreClick}
              className="inline-flex items-center justify-center min-w-[108px] min-[375px]:min-w-[128px] sm:min-w-[154px] px-3.5 min-[375px]:px-5 sm:px-7 py-3 rounded-[6px] bg-[#9F8566] hover:bg-[#B19676] text-[#FBF9F5] text-xs sm:text-[13px] font-semibold tracking-wide shadow-[0_10px_28px_rgba(0,0,0,0.34)] hover:-translate-y-0.5 transition-all duration-300"
            >
              Explore ACE
            </a>
            {isAuthenticated ? (
              <Link
                to={superAdmin ? '/admin' : '/dashboard'}
                className="inline-flex items-center justify-center min-w-[108px] min-[375px]:min-w-[128px] sm:min-w-[154px] px-3.5 min-[375px]:px-5 sm:px-7 py-3 rounded-[6px] border border-[#D5CEC4]/75 hover:border-white bg-transparent hover:bg-white/[0.08] text-[#F7F4EE] text-xs sm:text-[13px] font-semibold tracking-wide hover:-translate-y-0.5 transition-all duration-300"
              >
                {superAdmin ? 'Admin Centre' : 'Get Started'}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openRegister()}
                className="inline-flex items-center justify-center min-w-[108px] min-[375px]:min-w-[128px] sm:min-w-[154px] px-3.5 min-[375px]:px-5 sm:px-7 py-3 rounded-[6px] border border-[#D5CEC4]/75 hover:border-white bg-transparent hover:bg-white/[0.08] text-[#F7F4EE] text-xs sm:text-[13px] font-semibold tracking-wide hover:-translate-y-0.5 transition-all duration-300 cursor-pointer"
              >
                Get Started
              </button>
            )}

            {/* Slim Android Smartphone Icon-Only APK Download Button */}
            <a
              href="/downloads/ACE-Android.apk"
              download="ACE-Android.apk"
              aria-label="Download ACE Android APK"
              title="Download ACE Android APK"
              className="group relative inline-flex items-center justify-center w-[30px] sm:w-[32px] h-[52px] sm:h-[56px] p-[2.5px] rounded-[8px] bg-gradient-to-b from-[#3E352C] via-[#221C17] to-[#16120F] border border-[#D7B58B]/55 hover:border-[#57C76F] shadow-[0_10px_22px_rgba(0,0,0,0.42)] hover:shadow-[0_12px_26px_rgba(87,199,111,0.25)] hover:-translate-y-0.5 transition-all duration-300 shrink-0"
            >
              {/* Android hardware side buttons (volume + power) */}
              <span
                aria-hidden="true"
                className="absolute -right-[2px] top-[12px] w-[1.5px] h-2.5 rounded-r bg-[#8C7761]/80 group-hover:bg-[#57C76F]/80 transition-colors"
              />
              <span
                aria-hidden="true"
                className="absolute -right-[2px] top-[24px] w-[1.5px] h-1.5 rounded-r bg-[#8C7761]/80 group-hover:bg-[#57C76F]/80 transition-colors"
              />

              {/* Slim Android smartphone display */}
              <span className="w-full h-full rounded-[6px] bg-[#14110E] group-hover:bg-[#161D17] border border-white/10 flex flex-col items-center justify-between py-1 px-0.5 transition-colors duration-300">
                {/* Punch-hole front camera */}
                <span
                  aria-hidden="true"
                  className="w-1 h-1 rounded-full bg-[#3B332B] ring-1 ring-white/15"
                />

                {/* Download icon only */}
                <Download className="w-3.5 h-3.5 text-[#FFA116] group-hover:text-[#57C76F] group-hover:translate-y-0.5 transition-all duration-300" />

                {/* Android bottom navigation gesture pill */}
                <span
                  aria-hidden="true"
                  className="w-2.5 h-[1.5px] rounded-full bg-white/30 group-hover:bg-[#57C76F]/70 transition-colors"
                />
              </span>
            </a>
          </motion.div>
        </div>
      </div>

      {/* ─── MOBILE / TABLET REFERENCE ROOM + LAPTOP VISUAL ──────────────────── */}
      <div className="lg:hidden relative z-10 w-full overflow-hidden">
        <div
          className="absolute inset-x-0 top-0 h-10 z-20 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, #191511 0%, rgba(25,21,17,0.45) 55%, transparent 100%)',
          }}
        />
        {/* Frame cleanly on compact phones so basket, pendant lamp, round table + ACE laptop & armchair remain prominent */}
        <div className="w-[152%] -ml-[46%] sm:w-full sm:ml-0">
          <WorkspacePhotoStage
            mode="contained"
            lampOn={lampOn}
            onLampHoverStart={() => setLampOn(true)}
            onLampHoverEnd={() => setLampOn(false)}
            onLampToggle={() => setLampOn((prev) => !prev)}
            track={track}
            onSelectTrack={onSelectTrack}
          />
        </div>
      </div>
    </section>
  );
}

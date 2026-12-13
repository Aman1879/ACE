import React from 'react';
import { Award, CalendarCheck2, Check, Flame, TrendingUp } from 'lucide-react';
import aceLogo from '../../assets/ace-logo.png';
import onboardingStudentImg from '../assets/onboarding-student.webp';
import onboardingCoinImg from '../assets/onboarding-coin.webp';
import onboardingFutureImg from '../assets/onboarding-future.webp';
import welcomeCampusImg from '../assets/welcome-campus.webp';

/**
 * Slide 1 Visual Accent — Faint oversized official ACE monogram watermark
 * matching the reference composition's bottom-right corner mark.
 */
export function SlideOneWatermark() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute -bottom-8 -right-8 w-56 h-56 opacity-[0.075]"
    >
      <img
        src={aceLogo}
        alt=""
        draggable={false}
        className="w-full h-full object-contain -rotate-12"
      />
    </div>
  );
}

/**
 * Slide 2 Visual — Orbital showcase featuring the fanned NCERT / PYQs / Notes / Mind Maps
 * resource deck with official ACE logo branding.
 */
export function StudyResourcesVisual() {
  return (
    <div className="relative w-full max-w-[310px] aspect-square mx-auto flex items-center justify-center select-none">
      {/* Subtle circular hairline orbital rings */}
      <div className="absolute inset-3 rounded-full border border-[#E6D7C3]" />
      <div className="absolute inset-9 rounded-full border border-[#EFE5D6]" />

      {/* Orbital accent dots */}
      <span className="absolute top-[22%] left-[12%] w-2.5 h-2.5 rounded-full bg-[#DFC7A7]" />
      <span className="absolute top-[16%] right-[22%] w-2 h-2 rounded-full bg-[#FF6B00]/55" />
      <span className="absolute bottom-[20%] right-[11%] w-2.5 h-2.5 rounded-full bg-[#57C76F]/65" />

      {/* Card collage */}
      <div className="relative w-[260px] h-[230px]">
        {/* Top-right PYQs Card */}
        <div className="absolute right-2 top-1 w-[112px] rounded-2xl bg-white border border-[#EAE2D6] p-3 shadow-[0_12px_28px_rgba(27,27,27,0.08)] rotate-[8deg] z-10">
          <p className="text-[13px] font-bold text-[#1B1B1B] mb-2">PYQs</p>
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Check className="w-3 h-3 text-[#57C76F] stroke-[3]" />
              <span className="h-1.5 flex-1 rounded-full bg-[#E5DDD2]" />
            </div>
            <div className="flex items-center gap-1.5">
              <Check className="w-3 h-3 text-[#57C76F] stroke-[3]" />
              <span className="h-1.5 w-11 rounded-full bg-[#EFEAE2]" />
            </div>
            <div className="flex items-center gap-1.5">
              <Check className="w-3 h-3 text-[#FF6B00] stroke-[3]" />
              <span className="h-1.5 w-9 rounded-full bg-[#E5DDD2]" />
            </div>
          </div>
        </div>

        {/* Center-right Dark Notes Card */}
        <div className="absolute right-3 top-[92px] w-[104px] h-[94px] rounded-2xl bg-[#1E1C1A] border border-[#342F2A] p-3 shadow-[0_14px_30px_rgba(20,16,13,0.22)] rotate-[12deg] z-20 flex flex-col justify-between text-white">
          <span className="text-[12px] font-bold tracking-tight">Notes</span>
          <div className="mx-auto w-9 h-9 flex items-center justify-center">
            <svg viewBox="0 0 36 36" className="w-8 h-8 text-[#E6D7C3]" fill="none">
              <ellipse cx="18" cy="18" rx="14" ry="5.5" stroke="currentColor" strokeWidth="1.4" transform="rotate(30 18 18)" />
              <ellipse cx="18" cy="18" rx="14" ry="5.5" stroke="currentColor" strokeWidth="1.4" transform="rotate(-30 18 18)" />
              <ellipse cx="18" cy="18" rx="14" ry="5.5" stroke="currentColor" strokeWidth="1.4" transform="rotate(90 18 18)" />
              <circle cx="18" cy="18" r="2.2" fill="#FF6B00" />
            </svg>
          </div>
        </div>

        {/* Main Left Dark NCERT Textbook Cover Card */}
        <div className="absolute left-3 top-2 w-[144px] h-[178px] rounded-2xl bg-[#1B1815] border border-[#3A322A] shadow-[0_18px_36px_rgba(20,16,13,0.28)] -rotate-[11deg] overflow-hidden z-20 flex flex-col justify-between p-3.5">
          {/* Subtle campus facade backdrop texture */}
          <img
            src={welcomeCampusImg}
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-luminosity pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#171310]/80 via-[#171310]/65 to-[#171310]/95 pointer-events-none" />

          {/* Exact Real ACE Badge */}
          <div className="relative z-10 inline-flex items-center gap-1.5 self-start bg-[#FAF5EB] rounded-lg px-1.5 py-1 shadow-sm">
            <img src={aceLogo} alt="ACE" className="w-3.5 h-3.5 object-contain" />
            <span className="text-[10px] font-extrabold text-[#1B1B1B] tracking-tight leading-none">
              ACE
            </span>
          </div>

          {/* Textbook Title */}
          <div className="relative z-10 text-center my-auto pt-1">
            <p className="font-serif text-[21px] font-bold tracking-wide text-[#F7F4EE] leading-none">
              NCERT
            </p>
            <p className="text-[10px] font-medium text-[#D8B692] mt-1">
              Classes 3–10
            </p>
          </div>

          <div className="relative z-10 h-1 w-10 mx-auto rounded-full bg-[#FF6B00]/80" />
        </div>

        {/* Bottom Center Mind Maps Card */}
        <div className="absolute left-[42px] bottom-0 w-[134px] rounded-2xl bg-[#FFFEFC] border border-[#E6DFD3] px-3.5 py-2.5 shadow-[0_14px_30px_rgba(27,27,27,0.12)] -rotate-[4deg] z-30">
          <p className="text-[12px] font-bold text-[#1B1B1B] text-center mb-1.5">Mind Maps</p>
          <div className="flex items-center justify-center">
            <svg viewBox="0 0 96 24" className="w-20 h-6" fill="none">
              <line x1="16" y1="12" x2="48" y2="12" stroke="#9F8566" strokeWidth="1.6" />
              <line x1="48" y1="12" x2="80" y2="7" stroke="#9F8566" strokeWidth="1.6" />
              <line x1="48" y1="12" x2="76" y2="19" stroke="#57C76F" strokeWidth="1.6" />
              <circle cx="14" cy="12" r="3.5" fill="#1B1B1B" />
              <circle cx="48" cy="12" r="4" fill="#FF6B00" />
              <circle cx="80" cy="7" r="3.5" fill="#9F8566" />
              <circle cx="76" cy="19" r="3" fill="#57C76F" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Slide 3 Visual — Orbital showcase featuring the celebrating student portrait
 * wearing the official ACE logo mark, framed by crisp Study Today / Mock Test / XP cards.
 */
export function ProgressCelebrateVisual() {
  return (
    <div className="relative w-full max-w-[320px] aspect-square mx-auto flex items-center justify-center select-none">
      {/* Orbital rings */}
      <div className="absolute inset-2.5 rounded-full border border-[#E6D7C3]" />
      <div className="absolute inset-10 rounded-full border border-[#F2E9DB]" />

      {/* Orbital accent dots */}
      <span className="absolute top-[11%] right-[30%] w-2.5 h-2.5 rounded-full bg-[#DFC7A7]" />
      <span className="absolute bottom-[28%] left-[7%] w-2 h-2 rounded-full bg-[#FF6B00]/60" />

      {/* Celebrating student portrait centered cleanly with soft cream bottom blend */}
      <div className="relative w-[224px] h-[224px] flex items-end justify-center overflow-hidden rounded-full">
        <img
          src={onboardingStudentImg}
          alt="ACE student celebrating progress"
          width={680}
          height={680}
          className="w-full h-full object-cover object-top"
        />
        {/* Exact official ACE hoodie chest emblem */}
        <div className="absolute bottom-[18%] left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none">
          <div className="w-6 h-6 rounded-md bg-[#FAF5EB] border border-[#D8B692]/70 flex items-center justify-center p-0.5 shadow-sm">
            <img src={aceLogo} alt="" className="w-full h-full object-contain" />
          </div>
          <span className="text-[8px] font-extrabold tracking-widest text-[#F7F4EE] mt-0.5 drop-shadow">
            ACE
          </span>
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#FFFDF8] via-[#FFFDF8]/70 to-transparent"
        />
      </div>

      {/* Floating Card 1: Study Today */}
      <div className="absolute left-1 top-6 bg-white/95 backdrop-blur-sm border border-[#EAE2D6] rounded-2xl px-3 py-2 shadow-[0_12px_26px_rgba(27,27,27,0.09)] -rotate-[4deg] flex items-center gap-2 z-20">
        <div className="w-7 h-7 rounded-xl bg-[#FFFDF8] border border-[#EFEAE2] flex items-center justify-center text-[#1B1B1B]">
          <CalendarCheck2 className="w-3.5 h-3.5" />
        </div>
        <div className="leading-tight">
          <p className="text-[10px] font-bold text-[#1B1B1B]">Study</p>
          <p className="text-[10px] font-semibold text-[#5F584F]">Today</p>
        </div>
        <span className="w-4 h-4 rounded-full bg-[#1B1B1B] text-white flex items-center justify-center">
          <Check className="w-2.5 h-2.5 stroke-[3]" />
        </span>
      </div>

      {/* Floating Card 2: Mock Test */}
      <div className="absolute right-0 top-10 bg-white/95 backdrop-blur-sm border border-[#EAE2D6] rounded-2xl px-3 py-2.5 shadow-[0_12px_26px_rgba(27,27,27,0.09)] rotate-[5deg] z-20">
        <p className="text-[9.5px] font-semibold text-[#6B7280] leading-none mb-1">Mock Test</p>
        <div className="flex items-end gap-2">
          <span className="text-[17px] font-extrabold text-[#1B1B1B] leading-none">80%</span>
          <div className="flex items-end gap-0.5 h-4">
            <span className="w-1 h-2 rounded-full bg-[#DFC7A7]" />
            <span className="w-1 h-3 rounded-full bg-[#FF6B00]/75" />
            <span className="w-1 h-4 rounded-full bg-[#57C76F]" />
          </div>
        </div>
      </div>

      {/* Floating Card 3: Achievement +100 XP */}
      <div className="absolute right-1 bottom-4 bg-white/95 backdrop-blur-sm border border-[#EAE2D6] rounded-2xl px-3 py-2 shadow-[0_12px_26px_rgba(27,27,27,0.11)] -rotate-[2deg] z-20">
        <p className="text-[9.5px] font-semibold text-[#6B7280] leading-none mb-1">
          Achievement
        </p>
        <div className="flex items-center gap-1.5">
          <span className="w-5 h-5 rounded-lg bg-[#FFF1E6] flex items-center justify-center text-[#FF6B00]">
            <Award className="w-3.5 h-3.5" />
          </span>
          <span className="text-[12px] font-extrabold text-[#1B1B1B]">+100 XP</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Slide 4 Visual — Orbital showcase pairing the ACE Coins / Growth studio visual
 * and Career Briefcase visual with floating Coin / Career pills.
 */
export function BuildFutureVisual() {
  return (
    <div className="relative w-full max-w-[310px] aspect-square mx-auto flex items-center justify-center select-none">
      {/* Orbital rings */}
      <div className="absolute inset-3 rounded-full border border-[#E6D7C3]" />
      <div className="absolute inset-9 rounded-full border border-[#EFE5D6]" />

      {/* Center crisp career showcase circle */}
      <div className="relative w-[205px] h-[205px] rounded-3xl bg-white border border-[#EAE2D6] shadow-[0_18px_40px_rgba(27,27,27,0.10)] overflow-hidden">
        <img
          src={onboardingFutureImg}
          alt="Career briefcase and graduation diploma"
          width={720}
          height={720}
          className="w-full h-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#FFFDF8]/35 via-transparent to-transparent"
        />
      </div>

      {/* Floating ACE Coin & Growth card */}
      <div className="absolute -left-0 top-5 bg-white border border-[#EAE2D6] rounded-2xl p-2 pr-3 shadow-[0_12px_26px_rgba(27,27,27,0.10)] -rotate-[6deg] flex items-center gap-2 z-20">
        <img
          src={onboardingCoinImg}
          alt=""
          className="w-9 h-9 rounded-xl object-cover bg-[#FAF3E8]"
        />
        <div className="leading-tight">
          <p className="text-[10px] font-bold text-[#1B1B1B]">ACE Coins</p>
          <p className="text-[9.5px] font-bold text-[#FF6B00] flex items-center gap-0.5">
            <Flame className="w-3 h-3 fill-[#FF6B00]" />
            Daily Streaks
          </p>
        </div>
      </div>

      {/* Floating Career Ready badge */}
      <div className="absolute right-0 bottom-4 bg-[#1B1B1B] text-white rounded-2xl px-3 py-2 shadow-[0_12px_28px_rgba(20,16,13,0.26)] rotate-[3deg] flex items-center gap-2 z-20">
        <span className="w-6 h-6 rounded-lg bg-[#57C76F]/20 text-[#57C76F] flex items-center justify-center">
          <TrendingUp className="w-3.5 h-3.5" />
        </span>
        <div className="leading-tight">
          <p className="text-[10px] font-bold">Career Ready</p>
          <p className="text-[9px] text-[#D8B692]">Portfolios &amp; Offers</p>
        </div>
      </div>
    </div>
  );
}

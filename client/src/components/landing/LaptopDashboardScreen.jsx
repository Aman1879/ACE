import React from 'react';
import { motion } from 'framer-motion';
import heroWorkspace8k from '../../assets/hero-workspace-8k.webp';
import BrandLogo from '../common/BrandLogo';

const NATIVE_W = 1376;
const NATIVE_H = 768;
const LAPTOP_MATRIX3D =
  'matrix3d(0.46091908, 0.05052453, 0, 0.00015107, -0.01318408, 0.30710872, 0, -0.00008754, 0, 0, 1, 0, 605.00000000, 467.50000000, 0, 1)';

const MINI_SCALE = 246 / NATIVE_H; // 0.3203125 fits 340x246 height cleanly
const MINI_LEFT = -((NATIVE_W * MINI_SCALE - 340) * 0.56); // -56.42px matching WorkspacePhotoStage framing

/**
 * Calibrated 340x246 recursive mirror of the ACE Homepage Hero rendered
 * directly inside the physical laptop screen — including the nested ACE Homepage
 * mapped onto the secondary laptop inside the scene itself.
 */
export default function LaptopDashboardScreen({
  lampOn = false,
  track = 'college',
  depth = 0,
}) {
  const canRecurse = depth < 2;
  const isSchool = track === 'school';

  return (
    <div className="relative w-full h-full bg-[#191410] text-[#F7F4EE] flex flex-col justify-between overflow-hidden select-none font-sans">
      {/* Native 1376x768 Room + Mapped Nested Laptop Layer */}
      <div
        className="absolute top-0"
        style={{
          left: MINI_LEFT,
          width: NATIVE_W,
          height: NATIVE_H,
          transform: `scale(${MINI_SCALE})`,
          transformOrigin: '0 0',
        }}
      >
        <img
          src={heroWorkspace8k}
          alt="ACE Homepage studio preview"
          draggable={false}
          className="w-full h-full object-fill block opacity-95"
        />

        {/* Synchronized Mini Hanging Lamp Glow */}
        <motion.div
          initial={false}
          animate={{ opacity: lampOn ? 0.95 : 0.16 }}
          transition={{ duration: 0.6 }}
          className="absolute pointer-events-none rounded-full"
          style={{
            left: 560,
            top: 155,
            width: 280,
            height: 230,
            background:
              'radial-gradient(ellipse 55% 58% at 50% 48%, rgba(255, 224, 158, 0.68) 0%, rgba(255, 178, 86, 0.22) 52%, transparent 80%)',
            filter: 'blur(16px)',
            mixBlendMode: 'screen',
          }}
        />

        {/* Perspective-Mapped Nested ACE Homepage on the Inner Laptop Bezel */}
        <div
          className="absolute top-0 left-0 overflow-hidden"
          style={{
            width: 340,
            height: 246,
            transformOrigin: '0 0',
            transform: LAPTOP_MATRIX3D,
            borderRadius: '4px 4px 1px 1px',
          }}
        >
          {canRecurse ? (
            <LaptopDashboardScreen lampOn={lampOn} track={track} depth={depth + 1} />
          ) : (
            <div className="w-full h-full bg-[#1C1713] p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-[14px] text-[#E5DFD6]">
                <span className="font-serif font-bold text-[#F7F4EE]">ACE</span>
                <span className="px-2 py-0.5 rounded bg-[#9F8566] text-[10px]">Get Started</span>
              </div>
              <div>
                <div className="text-[9px] uppercase tracking-widest text-[#D7B58B] mb-1">
                  {isSchool ? 'SCHOOL LEARNING ENGINE' : 'ACADEMIC & CAREER ENGINE'}
                </div>
                <div className="font-serif font-bold text-[28px] leading-tight text-[#F7F4EE]">
                  {isSchool ? 'Your Class.' : 'Your Journey.'}
                  <br />
                  {isSchool ? 'Your Mastery.' : 'Your Growth.'}
                  <br />
                  Your Future.
                </div>
              </div>
              <div className="flex gap-2">
                <span className="px-3 py-1 rounded bg-[#9F8566] text-[11px] font-semibold">
                  Explore ACE
                </span>
                <span className="px-3 py-1 rounded border border-[#D5CEC4]/75 text-[11px] font-semibold">
                  Get Started
                </span>
              </div>
            </div>
          )}

          {/* Crisp Glass Reflection on Nested Bezel */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(125deg, rgba(255,244,225,0.22) 0%, rgba(255,255,255,0.04) 38%, transparent 58%)',
            }}
          />
        </div>
      </div>

      {/* Left Chiaroscuro Vignette Matching HeroSection */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(16,13,10,0.68) 0%, rgba(16,13,10,0.34) 40%, rgba(16,13,10,0.06) 72%, transparent 100%)',
        }}
      />

      {/* Top Miniature ACE Navbar */}
      <div className="relative z-10 flex items-center justify-between px-3 pt-2 pb-1.5">
        <div className="flex items-center gap-1.5">
          <BrandLogo size="xs" />
          <span className="font-serif font-bold text-[8.5px] tracking-wide text-[#F6F3ED]">
            ACE
          </span>
        </div>

        <div className="flex items-center gap-2 text-[5px] text-[#E5DFD6]/90 font-medium">
          <span>Home</span>
          <span>Features</span>
          <span>How It Works</span>
          <span>Gamification</span>
          <span>ACE Store</span>
        </div>

        <span className="px-1.5 py-0.5 rounded-[2px] bg-[#9F8566] text-[#FBF9F5] text-[5px] font-semibold">
          Get Started →
        </span>
      </div>

      {/* Left Foreground Editorial Hero Copy (Positioned Cleanly Left of Inner Laptop) */}
      <div className="relative z-10 flex-1 flex flex-col justify-center px-3 pb-4 max-w-[144px]">
        <span className="text-[4.5px] font-bold uppercase tracking-[0.2em] text-[#D7B58B] mb-1 block">
          {isSchool ? 'SCHOOL LEARNING ENGINE' : 'ACADEMIC & CAREER ENGINE'}
        </span>

        <h2 className="font-serif font-semibold text-[13.5px] leading-[1.08] text-[#F7F4EE] tracking-tight mb-1.5">
          <span className="block">{isSchool ? 'Your Class.' : 'Your Journey.'}</span>
          <span className="block">{isSchool ? 'Your Mastery.' : 'Your Growth.'}</span>
          <span className="block">Your Future.</span>
        </h2>

        <p className="text-[4.9px] leading-[1.55] text-[#C8C0B6] mb-2">
          {isSchool
            ? 'One calm school studio for Classes 3–10 with 100 problems per class, study plans, assessments and brain games.'
            : 'One unified platform to manage your academic achievements, track coding progress, build your portfolio and take control of your career journey.'}
        </p>

        <div className="flex items-center gap-1.5">
          <span className="px-2 py-0.5 rounded-[2px] bg-[#9F8566] text-[#FBF9F5] text-[5px] font-semibold shadow-sm">
            Explore ACE
          </span>
          <span className="px-2 py-0.5 rounded-[2px] border border-[#D5CEC4]/75 text-[#F7F4EE] text-[5px] font-semibold">
            Get Started
          </span>
        </div>
      </div>

      {/* Slim Right-Side Scroll Progress Rail Mirror */}
      <div className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 flex flex-col items-center gap-0.5">
        <div className="w-[1.5px] h-16 bg-white/25 rounded-full relative overflow-hidden">
          <div className="w-full h-5 bg-[#D8B692] rounded-full" />
        </div>
      </div>
    </div>
  );
}

import React, { useRef, useState, useLayoutEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GraduationCap, School } from 'lucide-react';
import heroWorkspace8k from '../../assets/hero-workspace-8k.webp';
import LaptopDashboardScreen from './LaptopDashboardScreen';

const STAGE_NATIVE_W = 1376;
const STAGE_NATIVE_H = 768;

// Exact precomputed 2D->3D homography mapping 340x246 UI canvas onto the physical laptop bezel corners
const LAPTOP_MATRIX3D =
  'matrix3d(0.46091908, 0.05052453, 0, 0.00015107, -0.01318408, 0.30710872, 0, -0.00008754, 0, 0, 1, 0, 605.00000000, 467.50000000, 0, 1)';

const LIGHT_EASE = [0.22, 1, 0.36, 1];

/**
 * Aspect-locked photographic interior room stage matching the exact reference
 * room, featuring an interactive hanging pendant lamp:
 * - Default (not hovered): lamp is OFF, dimmer mood lighting around the dome.
 * - Hovered (or tapped on touch devices): lamp smoothly switches ON and casts
 *   a volumetric warm golden light ray directly onto the ACE laptop & table.
 */
export default function WorkspacePhotoStage({
  mode = 'cover', // 'cover' for desktop hero | 'contained' for tablet/mobile showcase
  parallaxX = 0,
  parallaxY = 0,
  lampOn = false,
  onLampHoverStart = null,
  onLampHoverEnd = null,
  onLampToggle = null,
  track = 'college',
  onSelectTrack = null,
}) {
  const containerRef = useRef(null);
  const [box, setBox] = useState({
    width: STAGE_NATIVE_W,
    height: STAGE_NATIVE_H,
  });

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setBox({ width: rect.width, height: rect.height });
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const scaleFactor =
    mode === 'cover'
      ? Math.max(box.width / STAGE_NATIVE_W, box.height / STAGE_NATIVE_H) * 1.024
      : box.width / STAGE_NATIVE_W;

  const renderedW = STAGE_NATIVE_W * scaleFactor;
  const renderedH = STAGE_NATIVE_H * scaleFactor;

  const excessW = Math.max(0, renderedW - box.width);
  const excessH = Math.max(0, renderedH - box.height);
  const anchorLeft = mode === 'cover' ? -(excessW * 0.56) : 0;
  const anchorTop = mode === 'cover' ? -(excessH * 0.62) : 0;

  return (
    <div
      ref={containerRef}
      className={
        mode === 'cover'
          ? 'relative w-full h-full overflow-hidden select-none'
          : 'relative w-full aspect-[1376/768] overflow-hidden select-none'
      }
    >
      <motion.div
        animate={{
          x: parallaxX,
          y: parallaxY,
        }}
        transition={{ type: 'spring', stiffness: 120, damping: 26, mass: 0.55 }}
        className="absolute will-change-transform"
        style={{
          left: anchorLeft,
          top: anchorTop,
          width: STAGE_NATIVE_W,
          height: STAGE_NATIVE_H,
        }}
      >
        <div
          className="relative w-full h-full"
          style={{
            transform: `scale(${scaleFactor})`,
            transformOrigin: '0 0',
          }}
        >
          {/* 8K Remastered Interior Room with Open Laptop on Wooden Table */}
          <motion.img
            src={heroWorkspace8k}
            alt="Minimal dark studio room with hanging bamboo dome pendant lamp, herringbone floor, pleated armchair, potted plant, and laptop running ACE dashboard"
            initial={{ opacity: 0.72 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.85, ease: LIGHT_EASE }}
            draggable={false}
            decoding="async"
            className="w-full h-full object-fill block select-none"
          />

          {/* ─── LAMP OFF STATE: Smooth Moody Dimming around Pendant Bulb & Wall ─── */}
          <motion.div
            initial={false}
            animate={{ opacity: lampOn ? 0 : 0.76 }}
            transition={{ duration: 0.65, ease: LIGHT_EASE }}
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle 280px at 700px 275px, rgba(16, 12, 9, 0.72) 0%, rgba(16, 12, 9, 0.42) 55%, rgba(16, 12, 9, 0.14) 100%)',
            }}
          />

          {/* Subtle Lamp Bulb Dim Cap when OFF so the filament visually reads turned off */}
          <motion.div
            initial={false}
            animate={{ opacity: lampOn ? 0 : 0.82 }}
            transition={{ duration: 0.45, ease: LIGHT_EASE }}
            className="absolute pointer-events-none rounded-full"
            style={{
              left: 682,
              top: 266,
              width: 36,
              height: 36,
              background: 'radial-gradient(circle, rgba(28,22,17,0.92) 0%, rgba(28,22,17,0.5) 65%, transparent 100%)',
              filter: 'blur(3px)',
            }}
          />

          {/* ─── LAMP ON STATE: Smooth Filament Ignition + Volumetric Light Ray onto Laptop ─── */}
          {/* 1. Ambient Wall & Bamboo Dome Warm Glow */}
          <motion.div
            initial={false}
            animate={{
              opacity: lampOn ? 1 : 0,
              scale: lampOn ? 1 : 0.85,
            }}
            transition={{ duration: 0.7, ease: LIGHT_EASE }}
            className="absolute pointer-events-none rounded-full"
            style={{
              left: 525,
              top: 135,
              width: 350,
              height: 270,
              background:
                'radial-gradient(ellipse 55% 58% at 50% 50%, rgba(255, 224, 160, 0.56) 0%, rgba(255, 178, 86, 0.24) 48%, transparent 78%)',
              filter: 'blur(18px)',
              mixBlendMode: 'screen',
            }}
          />

          {/* 2. Incandescent Bulb Filament Core inside Bamboo Dome */}
          <motion.div
            initial={false}
            animate={{
              opacity: lampOn ? [0.92, 1, 0.94] : 0,
              scale: lampOn ? 1 : 0.4,
            }}
            transition={{
              opacity: lampOn
                ? { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.35, ease: LIGHT_EASE },
              scale: { duration: 0.45, ease: LIGHT_EASE },
            }}
            className="absolute pointer-events-none rounded-full"
            style={{
              left: 676,
              top: 264,
              width: 48,
              height: 48,
              background:
                'radial-gradient(circle, rgba(255, 252, 232, 0.98) 0%, rgba(255, 212, 130, 0.82) 38%, rgba(255, 166, 62, 0.28) 70%, transparent 100%)',
              filter: 'blur(4px)',
              mixBlendMode: 'screen',
            }}
          />

          {/* 3. Direct Volumetric Light Ray Cone from Pendant Bulb straight onto the Laptop & Table */}
          <motion.div
            initial={false}
            animate={{
              opacity: lampOn ? 1 : 0,
              scaleY: lampOn ? 1 : 0.25,
              scaleX: lampOn ? 1 : 0.78,
            }}
            transition={{ duration: 0.75, ease: LIGHT_EASE }}
            className="absolute pointer-events-none"
            style={{
              left: 500,
              top: 282,
              width: 390,
              height: 315,
              transformOrigin: '200px 0px',
              mixBlendMode: 'screen',
              filter: 'blur(8px)',
            }}
          >
            <svg viewBox="0 0 390 315" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="aceLampRayOuter" x1="0.51" y1="0" x2="0.45" y2="1">
                  <stop offset="0%" stopColor="#FFF6D6" stopOpacity="0.62" />
                  <stop offset="32%" stopColor="#FFD28A" stopOpacity="0.34" />
                  <stop offset="76%" stopColor="#FFB85C" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#FFA116" stopOpacity="0.02" />
                </linearGradient>
                <linearGradient id="aceLampRayCore" x1="0.51" y1="0" x2="0.46" y2="1">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
                  <stop offset="45%" stopColor="#FFE1A8" stopOpacity="0.36" />
                  <stop offset="100%" stopColor="#FFB74D" stopOpacity="0.04" />
                </linearGradient>
              </defs>
              {/* Wide Warm Soft Light Cone covering Laptop + Round Table */}
              <polygon
                points="178,0 222,0 355,305 18,305"
                fill="url(#aceLampRayOuter)"
              />
              {/* Focused Inner Ray directly onto Laptop Screen & Keyboard */}
              <polygon
                points="189,0 211,0 265,275 88,275"
                fill="url(#aceLampRayCore)"
              />
            </svg>
          </motion.div>

          {/* 4. Warm Light Pool Reflection hitting the Laptop Bezel & Wooden Tabletop */}
          <motion.div
            initial={false}
            animate={{
              opacity: lampOn ? 1 : 0,
              scale: lampOn ? 1 : 0.75,
            }}
            transition={{ duration: 0.7, delay: lampOn ? 0.08 : 0, ease: LIGHT_EASE }}
            className="absolute pointer-events-none rounded-full"
            style={{
              left: 555,
              top: 472,
              width: 245,
              height: 118,
              background:
                'radial-gradient(ellipse 62% 58% at 50% 52%, rgba(255, 224, 165, 0.42) 0%, rgba(255, 168, 72, 0.16) 54%, transparent 80%)',
              filter: 'blur(12px)',
              mixBlendMode: 'screen',
            }}
          />

          {/* Subtle Laptop Screen Glow Bounce on Round Tabletop (Always faintly visible from screen) */}
          <div
            className="absolute pointer-events-none"
            style={{
              left: 590,
              top: 525,
              width: 175,
              height: 60,
              background:
                'radial-gradient(ellipse 60% 60% at 50% 45%, rgba(255, 235, 210, 0.22) 0%, rgba(255, 128, 40, 0.08) 50%, transparent 78%)',
              filter: 'blur(10px)',
              mixBlendMode: 'screen',
            }}
          />

          {/* Mapped Live ACE Dashboard inside Physical Laptop Bezel */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              filter: lampOn ? 'brightness(1.08) contrast(1.03)' : 'brightness(0.94)',
            }}
            transition={{ duration: 0.6, ease: LIGHT_EASE }}
            className="absolute top-0 left-0 overflow-hidden"
            style={{
              width: 340,
              height: 246,
              transformOrigin: '0 0',
              transform: LAPTOP_MATRIX3D,
              borderRadius: '4px 4px 1px 1px',
            }}
          >
            <LaptopDashboardScreen lampOn={lampOn} track={track} />

            {/* Glass Screen Reflection enhanced smoothly when pendant light hits laptop */}
            <motion.div
              initial={false}
              animate={{ opacity: lampOn ? 1 : 0.45 }}
              transition={{ duration: 0.6, ease: LIGHT_EASE }}
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(125deg, rgba(255,244,225,0.28) 0%, rgba(255,255,255,0.06) 38%, transparent 58%)',
              }}
            />

            {/* Recessed Hardware Glass Edge Shadow */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                boxShadow: 'inset 0 0 12px rgba(12, 10, 8, 0.18)',
              }}
            />
          </motion.div>

          {/* ─── INTERACTIVE PENDANT LAMP HITBOX (Hover / Tap directly on Hanging Lamp) ─── */}
          <div
            role="button"
            tabIndex={0}
            aria-label={lampOn ? 'Hanging lamp light is on' : 'Hover or tap hanging lamp to turn on'}
            onMouseEnter={() => onLampHoverStart && onLampHoverStart()}
            onMouseLeave={() => onLampHoverEnd && onLampHoverEnd()}
            onClick={() => onLampToggle && onLampToggle()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onLampToggle && onLampToggle();
              }
            }}
            className="absolute cursor-pointer pointer-events-auto z-30 group flex items-end justify-center"
            style={{
              left: 590,
              top: 170,
              width: 220,
              height: 175,
              borderRadius: '110px 110px 36px 36px',
            }}
          >
            {/* Subtle Architectural Hover Cue Pill */}
            <AnimatePresence>
              {!lampOn && (
                <motion.span
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 0.72, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.4 }}
                  className="mb-1 px-2.5 py-0.5 rounded-full bg-[#171310]/75 border border-[#D8B692]/35 text-[#D8B692] text-[10px] font-mono tracking-wider backdrop-blur-sm shadow-sm"
                >
                  Lamp
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          {/* ─── ARCHITECTURAL WALL SWITCH ABOVE THE SOFA (College / School Track Toggle) ─── */}
          {onSelectTrack && (
            <div
              role="radiogroup"
              aria-label="Switch ACE Studio Mode between College and School"
              className="absolute z-30 pointer-events-auto select-none"
              style={{
                left: 1017,
                top: 292,
                width: 118,
              }}
            >
              {/* Soft ambient wall glow cast by the wall plate */}
              <div
                aria-hidden="true"
                className="absolute -inset-2 rounded-xl pointer-events-none transition-all duration-500"
                style={{
                  background:
                    track === 'school'
                      ? 'radial-gradient(ellipse at center, rgba(255,161,22,0.16) 0%, transparent 72%)'
                      : 'radial-gradient(ellipse at center, rgba(216,182,146,0.12) 0%, transparent 72%)',
                }}
              />

              {/* Brushed Bronze & Smoked Espresso Wall Faceplate */}
              <div className="relative rounded-[8px] bg-[#191410]/95 border border-[#C6A57D]/45 shadow-[0_8px_20px_rgba(0,0,0,0.72),0_1px_0_rgba(255,236,210,0.14)_inset] px-1.5 pt-1 pb-1 backdrop-blur-sm">
                {/* Brass recessed micro-screws left & right */}
                <span
                  aria-hidden="true"
                  className="absolute left-1.5 top-[5px] w-[2.5px] h-[2.5px] rounded-full bg-[#8D7152]/75 ring-1 ring-black/40"
                />
                <span
                  aria-hidden="true"
                  className="absolute right-1.5 top-[5px] w-[2.5px] h-[2.5px] rounded-full bg-[#8D7152]/75 ring-1 ring-black/40"
                />

                <div className="text-[5.5px] font-mono font-bold uppercase tracking-[0.18em] text-[#D8B692]/80 text-center leading-none mb-1">
                  Mode Switch
                </div>

                {/* Tactile Double Rocker Cavity */}
                <div className="grid grid-cols-2 gap-[2px] p-[2px] rounded-[5px] bg-[#0F0C0A] border border-white/10 shadow-[inset_0_2px_4px_rgba(0,0,0,0.75)]">
                  {[
                    {
                      id: 'college',
                      label: 'College',
                      icon: GraduationCap,
                      ledColor: 'bg-[#57C76F] shadow-[0_0_5px_rgba(87,199,111,0.9)]',
                    },
                    {
                      id: 'school',
                      label: 'School',
                      icon: School,
                      ledColor: 'bg-[#FFA116] shadow-[0_0_5px_rgba(255,161,22,0.95)]',
                    },
                  ].map((option) => {
                    const Icon = option.icon;
                    const active = track === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onSelectTrack(option.id)}
                        className={`relative flex items-center justify-center gap-[3px] py-[4px] px-1 rounded-[3.5px] text-[7.5px] font-bold tracking-wide transition-all duration-200 cursor-pointer ${
                          active
                            ? 'bg-gradient-to-b from-[#DFC09D] to-[#A6845E] text-[#14100D] shadow-[0_2px_5px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.45)] -translate-y-[0.5px]'
                            : 'bg-[#1B1612] text-[#9E9489] hover:text-[#EAE2D6] hover:bg-[#241D18]'
                        }`}
                      >
                        <span
                          className={`w-1 h-1 rounded-full shrink-0 transition-all ${
                            active ? option.ledColor : 'bg-white/15'
                          }`}
                        />
                        <Icon className="w-[8.5px] h-[8.5px] shrink-0" />
                        <span>{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';

const SECTIONS = [
  { id: 'hero', label: 'Studio' },
  { id: 'discover', label: 'Discover' },
  { id: 'virtual-id', label: 'ACE ID' },
  { id: 'virtual-id', label: 'ACE ID' },
  { id: 'features', label: 'Capabilities' },
  { id: 'how-it-works', label: 'Progress' },
  { id: 'gamification', label: 'Rewards' },
  { id: 'store', label: 'Store' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'mobile-app', label: 'Android App' },
  { id: 'cta', label: 'Begin' },
];

/**
 * Right-edge vertical scroll progress rail & active capsule slider
 * faithfully replicating the reference video's scroll bar styling and entrance.
 */
export default function ScrollProgressRail() {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    restDelta: 0.001,
  });

  // Capsule thumb glides smoothly along the rail from top segment to bottom
  const thumbTop = useTransform(smoothProgress, [0, 1], ['4%', '79%']);
  const [activeIdx, setActiveIdx] = useState(0);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY + window.innerHeight * 0.42;
      let current = 0;
      SECTIONS.forEach((sec, idx) => {
        const el = document.getElementById(sec.id);
        if (el && el.offsetTop <= y) {
          current = idx;
        }
      });
      setActiveIdx(current);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id) => {
    if (id === 'hero') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <motion.aside
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.65, delay: 1.0, ease: [0.22, 1, 0.36, 1] }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="fixed right-3 sm:right-6 lg:right-8 top-1/2 -translate-y-1/2 z-40 flex items-center gap-3 select-none"
      aria-label="Page section scroll progress"
    >
      {/* Interactive Section Jump Menu on Hover (Desktop) */}
      <div
        className={`hidden md:flex flex-col items-end gap-2.5 py-2.5 px-3.5 rounded-2xl bg-[#171310]/88 backdrop-blur-md border border-white/10 shadow-xl transition-all duration-300 ${
          hovered
            ? 'opacity-100 translate-x-0 pointer-events-auto'
            : 'opacity-0 translate-x-2 pointer-events-none'
        }`}
      >
        {SECTIONS.map((sec, idx) => {
          const isActive = idx === activeIdx;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id)}
              className={`text-[10px] font-mono tracking-wider uppercase transition-colors flex items-center gap-2 ${
                isActive ? 'text-[#D8B692] font-bold' : 'text-gray-300 hover:text-white'
              }`}
            >
              <span>{sec.label}</span>
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isActive ? 'bg-[#D8B692]' : 'bg-white/25'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Reference-Matched Vertical Rail + Sliding White Pill Thumb */}
      <div
        className="relative w-3 h-44 sm:h-56 flex items-center justify-center cursor-pointer"
        onClick={() => {
          const nextIdx = (activeIdx + 1) % SECTIONS.length;
          scrollToSection(SECTIONS[nextIdx].id);
        }}
        title={`Section ${activeIdx + 1}/${SECTIONS.length}: ${SECTIONS[activeIdx]?.label}`}
      >
        {/* Crisp Vertical Track */}
        <div className="w-[2.5px] h-full rounded-full bg-white/80 shadow-[0_0_8px_rgba(0,0,0,0.45)]" />

        {/* Sliding Capsule Thumb */}
        <motion.div
          style={{ top: thumbTop }}
          className="absolute left-1/2 -translate-x-1/2 w-[7px] sm:w-[8px] h-[34px] sm:h-[40px] rounded-full bg-white shadow-[0_0_12px_rgba(0,0,0,0.5)]"
        />
      </div>
    </motion.aside>
  );
}

import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Briefcase, Trophy } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import welcomeCampusImg from '../assets/welcome-campus.webp';

const HIGHLIGHTS = [
  {
    id: 'learn',
    label: 'Learn &',
    sublabel: 'Practice',
    icon: BookOpen,
    bg: 'bg-[#1B1B1B] text-white',
    ring: 'border-[#E6DFD3]',
  },
  {
    id: 'track',
    label: 'Track',
    sublabel: 'Achievements',
    icon: Trophy,
    bg: 'bg-[#FFF1E6] text-[#FF6B00]',
    ring: 'border-[#FFD6B8]',
  },
  {
    id: 'explore',
    label: 'Explore',
    sublabel: 'Opportunities',
    icon: Briefcase,
    bg: 'bg-[#EEFBF1] text-[#2E8F43]',
    ring: 'border-[#CBEFD2]',
  },
];

export default function MobileGetStartedPage() {
  return (
    <div className="relative min-h-[100dvh] bg-[#FFFDF8] text-[#1B1B1B] flex flex-col justify-between overflow-hidden px-5 pt-[calc(env(safe-area-inset-top)+20px)] pb-[calc(env(safe-area-inset-bottom)+22px)]">
      {/* Subtle top-left orange and bottom-right green corner shapes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -left-12 w-36 h-36 rounded-br-[88px] bg-[#FF6B00]/16"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-12 -right-10 w-44 h-36 rounded-tl-[88px] bg-[#57C76F]/20 z-10"
      />

      {/* Soft washed campus imagery blended cleanly at the lower half */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] overflow-hidden"
      >
        <img
          src={welcomeCampusImg}
          alt=""
          className="w-full h-full object-cover object-bottom opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#FFFDF8] via-[#FFFDF8]/72 to-[#FFFDF8]/88" />
      </div>

      {/* Top Official ACE Brand Header */}
      <header className="relative z-20 flex justify-center pt-2">
        <BrandLogo variant="horizontal" size="md" />
      </header>

      {/* Center Welcome Heading + 3 Feature Highlights */}
      <motion.main
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 w-full max-w-sm mx-auto my-auto py-4 text-center space-y-7"
      >
        <div className="space-y-2">
          <h1 className="font-serif text-[32px] min-[375px]:text-[36px] font-bold tracking-tight text-[#1B1B1B] leading-tight">
            Welcome to ACE
          </h1>
          <p className="text-sm font-medium text-[#5F584F]">
            Your Academic &amp; Career Companion
          </p>
        </div>

        {/* 3 Feature Highlight Circles */}
        <div className="grid grid-cols-3 gap-2.5 px-1">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.id} className="flex flex-col items-center text-center gap-2">
                <div
                  className={`w-12 h-12 rounded-full border ${item.ring} ${item.bg} flex items-center justify-center shadow-sm`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <p className="text-[11px] font-semibold text-[#3A3530] leading-tight">
                  <span className="block">{item.label}</span>
                  <span className="block">{item.sublabel}</span>
                </p>
              </div>
            );
          })}
        </div>
      </motion.main>

      {/* Bottom Auth CTAs + Tagline */}
      <footer className="relative z-20 w-full max-w-sm mx-auto space-y-3 pt-4">
        <Link
          to="/mobile/login"
          className="w-full h-[54px] rounded-full bg-[#FF6B00] hover:bg-[#E86100] text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_10px_24px_rgba(255,107,0,0.32)] active:scale-[0.98] transition-transform"
        >
          <span>Continue with Login</span>
          <ArrowRight className="w-4 h-4 stroke-[2.4]" />
        </Link>

        <Link
          to="/mobile/register"
          className="w-full h-[54px] rounded-full bg-white/95 border border-[#DFD6C9] text-[#1B1B1B] font-bold text-[15px] flex items-center justify-center shadow-sm active:scale-[0.98] transition-transform"
        >
          Create New Account
        </Link>

        <p className="text-center text-xs font-medium text-[#5F584F] pt-1">
          A Smarter Step Towards a Brighter Future
        </p>
      </footer>
    </div>
  );
}

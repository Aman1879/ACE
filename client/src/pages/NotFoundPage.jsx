import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, ArrowLeft } from 'lucide-react';
import { EASE_PREMIUM } from '../components/common/MotionPrimitives';
import BrandLogo from '../components/common/BrandLogo';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#171310] text-[#F7F4EE] flex flex-col items-center justify-center p-6 text-center relative overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 60% 60% at 50% 35%, rgba(216,182,146,0.12) 0%, transparent 72%)',
        }}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: EASE_PREMIUM }}
        className="relative z-10 max-w-md w-full bg-[#201A15] rounded-3xl border border-white/10 shadow-studio p-10"
      >
        <div className="relative mb-6 flex items-center justify-center">
          <span className="text-8xl font-mono font-black text-white/[0.06] select-none">404</span>
          <BrandLogo size="xl" className="absolute" />
        </div>

        <h1 className="font-serif text-3xl font-semibold text-white mb-2 tracking-tight">
          Page Not Found
        </h1>
        <p className="text-sm text-[#B8B0A6] mb-8 leading-relaxed">
          The academic record or route you requested does not exist or has been relocated.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-white/30 hover:border-white text-[#F7F4EE] text-xs font-semibold transition-all w-full sm:w-auto"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#9F8566] hover:bg-[#B19676] text-[#FBF9F5] text-xs font-semibold transition-all w-full sm:w-auto"
          >
            <Home className="w-4 h-4" />
            Go to Dashboard
          </Link>
        </div>
      </motion.div>
    </div>
  );
}

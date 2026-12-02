import React from 'react';
import { motion } from 'framer-motion';
import BrandLogo from './BrandLogo';

export default function LoadingScreen({ message = 'Initializing ACE Studio...' }) {
  return (
    <div className="min-h-screen bg-[#171310] text-[#F7F4EE] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Subtle warm pendant ambience */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full blur-3xl pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(216,182,146,0.16) 0%, rgba(255,107,0,0.06) 50%, transparent 75%)',
        }}
      />

      {/* Single Centered Sculpted ACE Mark inside Rotating Studio Ring */}
      <div className="relative flex items-center justify-center mb-5">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'linear' }}
          className="w-20 h-20 rounded-2xl border-2 border-dashed border-[#D8B692]/45"
        />
        <motion.div
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute"
        >
          <BrandLogo size="xl" />
        </motion.div>
      </div>

      {/* Unified Wordmark Typography (No Second Logo Icon) */}
      <div className="flex items-center gap-2.5 mb-2">
        <span className="font-sans font-extrabold text-2xl tracking-tight leading-none text-[#F7F4EE]">
          ACE
        </span>
        <span className="w-[2px] h-7 bg-[#D8B692] rounded-full" />
        <div className="font-sans font-semibold text-[11px] leading-[1.2] text-left text-[#D4CCC1]">
          <span className="block">Academic &amp;</span>
          <span className="block">Career Engine</span>
        </div>
      </div>

      <p className="text-xs font-mono text-[#B8B0A6]">{message}</p>

      <div className="w-44 h-1 bg-white/10 rounded-full overflow-hidden mt-4">
        <motion.div
          initial={{ x: '-100%' }}
          animate={{ x: '100%' }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
          className="w-1/2 h-full bg-gradient-to-r from-[#D8B692] to-[#FF6B00] rounded-full"
        />
      </div>
    </div>
  );
}

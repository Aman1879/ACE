import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export const EASE_PREMIUM = [0.22, 1, 0.36, 1];

export const SPRING_SNAPPY = {
  type: 'spring',
  stiffness: 380,
  damping: 30,
};

/**
 * Smooth entrance wrapper for sections and cards.
 */
export function FadeIn({
  children,
  delay = 0,
  y = 18,
  duration = 0.5,
  className = '',
  inView = false,
}) {
  if (inView) {
    return (
      <motion.div
        initial={{ opacity: 0, y }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration, delay, ease: EASE_PREMIUM }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration, delay, ease: EASE_PREMIUM }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Staggered container for grids/lists.
 */
export function StaggerGrid({
  children,
  stagger = 0.06,
  delayChildren = 0.05,
  className = '',
  inView = false,
}) {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: stagger,
        delayChildren,
      },
    },
  };

  if (inView) {
    return (
      <motion.div
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.1 }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Child item inside StaggerGrid.
 */
export function StaggerItem({ children, className = '' }) {
  const itemVariants = {
    hidden: { opacity: 0, y: 16, scale: 0.985 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: 0.45, ease: EASE_PREMIUM },
    },
  };

  return (
    <motion.div variants={itemVariants} className={className}>
      {children}
    </motion.div>
  );
}

/**
 * Smooth page container transition for dashboard routes.
 */
export function PageTransition({ children, className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.35, ease: EASE_PREMIUM }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Animated number ticker for KPI cards & hero stats.
 */
export function AnimatedCounter({ value = 0, duration = 0.9, formatter }) {
  const numeric = Number(value) || 0;
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let frameId;
    const start = performance.now();
    const totalMs = duration * 1000;

    const tick = (now) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / totalMs);
      // easeOutExpo
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setDisplay(Math.round(numeric * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [numeric, duration]);

  if (formatter) return <>{formatter(display)}</>;
  return <>{display.toLocaleString()}</>;
}

/**
 * Signature LeetCode-inspired animated difficulty breakdown ring.
 * Computes exact SVG segment proportions for Easy, Medium, and Hard problems.
 */
export function LeetCodeRing({
  easy = 0,
  medium = 0,
  hard = 0,
  total,
  size = 148,
  strokeWidth = 10,
  dark = false,
  label = 'Solved',
}) {
  const safeEasy = Math.max(0, Number(easy) || 0);
  const safeMed = Math.max(0, Number(medium) || 0);
  const safeHard = Math.max(0, Number(hard) || 0);
  const computedSum = safeEasy + safeMed + safeHard;
  const displayTotal = total !== undefined ? Number(total) : computedSum;
  const denom = computedSum > 0 ? computedSum : 1;

  const center = size / 2;
  const radius = center - strokeWidth;
  const circumference = 2 * Math.PI * radius;

  const easyLen = (safeEasy / denom) * circumference;
  const medLen = (safeMed / denom) * circumference;
  const hardLen = (safeHard / denom) * circumference;

  const gap = computedSum > 0 ? 3 : 0;

  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90 transform">
        {/* Track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          stroke={dark ? 'rgba(255,255,255,0.08)' : '#F1F5F9'}
          strokeWidth={strokeWidth}
          fill="transparent"
        />

        {/* Easy Segment (#57C76F / #00B8A3) */}
        {safeEasy > 0 && (
          <motion.circle
            cx={center}
            cy={center}
            r={radius}
            stroke="#57C76F"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="transparent"
            initial={{ strokeDasharray: `0 ${circumference}` }}
            animate={{
              strokeDasharray: `${Math.max(0, easyLen - gap)} ${circumference}`,
            }}
            transition={{ duration: 0.9, ease: EASE_PREMIUM }}
            strokeDashoffset={0}
          />
        )}

        {/* Medium Segment (#FFA116 / #FF6B00) */}
        {safeMed > 0 && (
          <motion.circle
            cx={center}
            cy={center}
            r={radius}
            stroke="#FFA116"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="transparent"
            initial={{ strokeDasharray: `0 ${circumference}` }}
            animate={{
              strokeDasharray: `${Math.max(0, medLen - gap)} ${circumference}`,
            }}
            transition={{ duration: 0.9, delay: 0.12, ease: EASE_PREMIUM }}
            strokeDashoffset={-easyLen}
          />
        )}

        {/* Hard Segment (#EF4444) */}
        {safeHard > 0 && (
          <motion.circle
            cx={center}
            cy={center}
            r={radius}
            stroke="#EF4444"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="transparent"
            initial={{ strokeDasharray: `0 ${circumference}` }}
            animate={{
              strokeDasharray: `${Math.max(0, hardLen - gap)} ${circumference}`,
            }}
            transition={{ duration: 0.9, delay: 0.24, ease: EASE_PREMIUM }}
            strokeDashoffset={-(easyLen + medLen)}
          />
        )}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span
          className={`text-2xl font-black font-mono tracking-tight ${
            dark ? 'text-white' : 'text-[#1C1814]'
          }`}
        >
          {displayTotal.toLocaleString()}
        </span>
        <span
          className={`text-[10px] font-bold uppercase tracking-widest mt-0.5 ${
            dark ? 'text-gray-400' : 'text-gray-400'
          }`}
        >
          {label}
        </span>
      </div>
    </div>
  );
}

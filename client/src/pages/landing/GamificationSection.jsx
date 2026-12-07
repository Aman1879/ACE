import React from 'react';
import { motion } from 'framer-motion';
import { Flame, Star, Trophy, Coins, ShieldCheck } from 'lucide-react';
import { FadeIn, StaggerGrid, StaggerItem } from '../../components/common/MotionPrimitives';

export default function GamificationSection({ track = 'college' }) {
  const isSchool = track === 'school';
  const milestones = [
    { days: '50 Days', badge: 'Bronze Shield', tokens: '+200 ACE Coins', icon: '🔥' },
    { days: '100 Days', badge: 'Silver Blade', tokens: '+500 ACE Coins', icon: '⚡' },
    { days: '200 Days', badge: 'Gold Vanguard', tokens: '+1,200 ACE Coins', icon: '🌟' },
    { days: '400 Days', badge: 'Mythic Legend', tokens: '+3,000 ACE Coins', icon: '👑' },
  ];

  return (
    <section id="gamification" className="py-24 sm:py-28 bg-[#151210] text-[#F7F4EE] border-b border-white/10 relative overflow-hidden">
      <div className="absolute -top-24 right-0 w-96 h-96 bg-[#FF6B00]/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-24 left-0 w-96 h-96 bg-[#57C76F]/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 relative z-10">
        <FadeIn inView className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#FFA116] block mb-3">
            04 · GAMIFICATION &amp; REWARDS
          </span>
          <h2 className="font-serif font-semibold text-3xl sm:text-4xl lg:text-5xl text-white tracking-tight leading-[1.14]">
            Consistency Built Like a Craft.
          </h2>
          <p className="text-sm sm:text-base text-[#B8B0A6] mt-4 leading-relaxed">
            {isSchool
              ? 'Every Easy (+1), Medium (+2), and Hard (+3) problem solve, brain game round, and attendance day compounds into XP ranks and ACE Coins.'
              : 'Every daily coding solve, sprint completion, and published project compounds into XP levels, verifiable badges, and ACE Coins.'}
          </p>
        </FadeIn>

        <StaggerGrid inView stagger={0.07} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-12">
          <StaggerItem>
            <motion.div
              whileHover={{ y: -4 }}
              className="h-full p-6 rounded-2xl bg-white/[0.04] border border-white/10 hover:border-[#FF6B00]/50 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#FF6B00]/15 text-[#FF6B00] flex items-center justify-center mb-4">
                  <Flame className="w-5 h-5 fill-[#FF6B00]" />
                </div>
                <h3 className="text-base font-bold text-white mb-2">
                  {isSchool ? 'Monthly Study Calendar' : 'Dynamic Streak Engine'}
                </h3>
                <p className="text-xs text-gray-400 leading-relaxed mb-4">
                  {isSchool
                    ? 'Sticky monthly attendance tracking active problem-solving and daily class consistency.'
                    : 'Day 1 initialization, daily login continuation, and genuine reset logic when days are missed.'}
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-[#FFA116]">🔥 Day 1 → Day 400+</span>
            </motion.div>
          </StaggerItem>

          <StaggerItem>
            <motion.div
              whileHover={{ y: -4 }}
              className="h-full p-6 rounded-2xl bg-white/[0.04] border border-white/10 hover:border-[#57C76F]/50 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#57C76F]/15 text-[#57C76F] flex items-center justify-center mb-4">
                  <Star className="w-5 h-5 fill-[#57C76F]" />
                </div>
                <h3 className="text-base font-bold text-white mb-2">20 Mastery Ranks</h3>
                <p className="text-xs text-gray-400 leading-relaxed mb-4">
                  Rise from Curious Beginner to Pro Learner with server-audited XP milestones.
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-[#57C76F]">⭐ Level 14: Legend</span>
            </motion.div>
          </StaggerItem>

          <StaggerItem>
            <motion.div
              whileHover={{ y: -4 }}
              className="h-full p-6 rounded-2xl bg-white/[0.04] border border-white/10 hover:border-[#FFA116]/50 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center mb-4">
                  <Trophy className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white mb-2">
                  {isSchool ? '3-Scope Leaderboard & Ranks' : 'Verified Honors Badges'}
                </h3>
                <p className="text-xs text-gray-400 leading-relaxed mb-4">
                  {isSchool
                    ? 'Compete fairly inside Same Class, All School Classes, or Platform-Wide ranks.'
                    : 'Stamped automatically onto your Dashboard, Profile, and Public Portfolio URL.'}
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-amber-300">
                {isSchool ? '🏆 Top 3 Class Scholar' : '🏆 Coding Pioneer'}
              </span>
            </motion.div>
          </StaggerItem>

          <StaggerItem>
            <motion.div
              whileHover={{ y: -4 }}
              className="h-full p-6 rounded-2xl bg-white/[0.04] border border-white/10 hover:border-[#FF6B00]/50 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#FF6B00]/15 text-[#FFA116] flex items-center justify-center mb-4">
                  <Coins className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white mb-2">ACE Coin Economy</h3>
                <p className="text-xs text-gray-400 leading-relaxed mb-4">
                  {isSchool
                    ? 'Earn +1/+2/+3 Coins per problem and +1 per Brain Game to redeem Bags, Caps, Stickers & Pro.'
                    : 'Earn +50 Genesis ACE Coins on registration and redeem anytime inside the ACE Store.'}
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-[#FFA116]">🪙 Live Coin Balance</span>
            </motion.div>
          </StaggerItem>
        </StaggerGrid>

        {/* Official Milestones Row */}
        <FadeIn inView delay={0.1}>
          <div className="p-7 rounded-2xl bg-white/[0.03] border border-white/10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <div>
                <h3 className="font-serif text-xl font-semibold text-white">Streak Milestone Honors</h3>
                <p className="text-xs text-gray-400 mt-0.5">Bonus grants awarded automatically upon reaching daily streak checkpoints.</p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#57C76F]/15 border border-[#57C76F]/30 text-[#57C76F] text-xs font-bold self-start sm:self-auto">
                <ShieldCheck className="w-3.5 h-3.5" /> Server Validated
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {milestones.map((m) => (
                <div
                  key={m.days}
                  className="p-4 rounded-xl bg-[#1C1815] border border-white/10 flex items-center gap-3.5"
                >
                  <span className="text-2xl">{m.icon}</span>
                  <div>
                    <div className="text-sm font-mono font-bold text-white">{m.days}</div>
                    <div className="text-xs text-gray-400">{m.badge}</div>
                    <div className="text-[11px] font-mono font-bold text-[#57C76F] mt-0.5">{m.tokens}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

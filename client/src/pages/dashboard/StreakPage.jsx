import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getStreak } from '../../services/streakService';
import { getBadges, getTransactions } from '../../services/gamificationService';
import ProgressBar from '../../components/common/ProgressBar';
import {
  FadeIn,
  StaggerGrid,
  StaggerItem,
  AnimatedCounter,
} from '../../components/common/MotionPrimitives';
import { Flame, Lock, ShieldCheck } from 'lucide-react';
import { STREAK_MILESTONES } from '../../utils/constants';
import { formatDate, formatRelativeTime } from '../../utils/formatters';
import toast from 'react-hot-toast';

export default function StreakPage() {
  const [streakData, setStreakData] = useState(null);
  const [badges, setBadges] = useState([]);
  const [transactions, setTransactions] = useState({ xp: [], tokens: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStreakCenter();
  }, []);

  const fetchStreakCenter = async () => {
    try {
      setLoading(true);
      const [sRes, bRes, tRes] = await Promise.all([
        getStreak(),
        getBadges(),
        getTransactions(),
      ]);
      setStreakData(sRes.data?.data || sRes.data || {});
      setBadges(
        Array.isArray(bRes.data?.data)
          ? bRes.data.data
          : Array.isArray(bRes.data)
          ? bRes.data
          : []
      );
      setTransactions(tRes.data?.data || tRes.data || { xp: [], tokens: [] });
    } catch {
      toast.error('Failed to load gamification center data.');
    } finally {
      setLoading(false);
    }
  };

  const currentStreak = streakData?.currentStreak || 0;
  const longestStreak = streakData?.longestStreak || 0;
  const totalActiveDays = streakData?.totalActiveDays || 0;

  const nextMilestone = STREAK_MILESTONES.find((m) => m > currentStreak) || 400;
  const milestoneProgress = Math.min(100, Math.round((currentStreak / nextMilestone) * 100));

  const activityDates = new Set(
    (streakData?.activityLog || []).map((item) => item.date)
  );

  const daysArray = [];
  const today = new Date();
  for (let i = 180; i >= 0; i--) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    daysArray.push({ date: dateStr, active: activityDates.has(dateStr) });
  }

  return (
    <div className="space-y-8 pb-12">
      <FadeIn className="page-header">
        <div>
          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#FF6B00] block mb-1">
            CONSISTENCY LEDGER
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1814] tracking-tight">
            Streak &amp; Rewards Center
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">
            Build unshakeable daily habits. Consistency unlocks XP tiers, rare badges, and ACE Coins.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F3FBF3] text-xs font-bold text-emerald-700 border border-[#D4F0DA]">
          <ShieldCheck className="w-4 h-4 text-[#57C76F]" />
          Atlas Verified Streak Engine
        </span>
      </FadeIn>

      {/* Main Obsidian Streak Hero Banner */}
      <FadeIn>
        <div className="bg-[#171310] text-white border border-white/10 rounded-3xl p-6 sm:p-10 shadow-studio flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden">
          <div className="absolute -top-20 -left-20 w-72 h-72 bg-[#FF6B00]/15 rounded-full blur-3xl pointer-events-none" />

          <div className="flex items-center gap-6 text-center md:text-left relative z-10">
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 2.4, repeat: Infinity }}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-tr from-[#FF6B00] to-[#FFA116] text-white flex items-center justify-center shadow-orange flex-shrink-0"
            >
              <Flame className="w-12 h-12 fill-white" />
            </motion.div>
            <div>
              <span className="text-xs font-mono font-extrabold text-[#FFA116] uppercase tracking-wider">
                Current Consistency
              </span>
              <h2 className="text-4xl sm:text-5xl font-black font-mono text-white mt-1">
                <AnimatedCounter value={currentStreak} />{' '}
                <span className="text-xl sm:text-2xl font-sans font-bold text-gray-400">
                  Days Streak
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-gray-400 mt-1">
                Personal Best: <strong className="text-white font-mono">{longestStreak}d</strong> · Total Active Days:{' '}
                <strong className="text-[#57C76F] font-mono">{totalActiveDays}d</strong>
              </p>
            </div>
          </div>

          <div className="w-full md:w-76 bg-white/[0.04] rounded-2xl p-5 border border-white/10 relative z-10">
            <div className="flex justify-between items-center text-xs font-bold mb-2">
              <span className="text-gray-300">Next Milestone</span>
              <span className="font-mono text-[#FFA116]">{nextMilestone} Days</span>
            </div>
            <ProgressBar progress={milestoneProgress} color="bg-[#FF6B00]" height="h-2.5" />
            <p className="text-[11px] text-gray-400 mt-2.5">
              <strong className="text-white">{Math.max(0, nextMilestone - currentStreak)} days</strong> remaining to unlock the{' '}
              {nextMilestone}-Day Champion badge.
            </p>
          </div>
        </div>
      </FadeIn>

      {/* Contribution Calendar Heatmap */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-base font-bold text-[#1C1814]">Activity Calendar Heatmap</h3>
            <p className="text-xs text-[#6B7280]">
              Each emerald cell highlights verified coding solves or daily logins recorded in MongoDB Atlas.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#6B7280]">
            <span>Inactive</span>
            <div className="w-3 h-3 rounded bg-[#E6DFD3]" />
            <div className="w-3 h-3 rounded bg-[#57C76F]" />
            <span>Verified Active</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="flex flex-wrap gap-1.5 min-w-[600px]">
            {daysArray.map((day, idx) => (
              <div
                key={idx}
                className={`w-3.5 h-3.5 rounded-[3px] transition-transform hover:scale-125 cursor-pointer ${
                  day.active
                    ? 'bg-[#57C76F] hover:ring-2 hover:ring-[#57C76F]/50'
                    : 'bg-[#E6DFD3] hover:bg-gray-300'
                }`}
                title={`${day.date}: ${day.active ? 'Activity recorded' : 'No activity'}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Badges Collection */}
      <div className="card p-6 sm:p-8">
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#E6DFD3]">
          <div>
            <h3 className="text-lg font-bold text-[#1C1814]">Badges &amp; Honors Vault</h3>
            <p className="text-xs font-mono text-[#6B7280] mt-0.5">
              Unlocked: {badges.filter((b) => b.isUnlocked).length} of {badges.length}
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#F3FBF3] text-xs font-bold text-[#57C76F] border border-[#D4F0DA]">
            Auto-Evaluated
          </span>
        </div>

        <StaggerGrid stagger={0.04} className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {badges.map((b) => (
            <StaggerItem key={b._id}>
              <motion.div
                whileHover={b.isUnlocked ? { y: -3 } : {}}
                className={`h-full p-4 rounded-2xl border text-center transition-all ${
                  b.isUnlocked
                    ? 'bg-gradient-to-br from-[#F3FBF3] to-white border-[#57C76F]/40 shadow-sm'
                    : 'bg-gray-50/70 border-gray-200 opacity-55'
                }`}
              >
                <div
                  className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-3xl mb-3 ${
                    b.isUnlocked ? 'bg-white shadow-sm border border-[#D4F0DA]' : 'bg-gray-200 grayscale'
                  }`}
                >
                  {b.isUnlocked ? b.icon || '🏆' : <Lock className="w-5 h-5 text-gray-500" />}
                </div>
                <h4 className="text-xs font-extrabold text-[#1C1814] truncate">{b.name}</h4>
                <p className="text-[10px] text-[#6B7280] line-clamp-2 mt-1">{b.description}</p>
                {b.isUnlocked && b.earnedAt && (
                  <span className="text-[9px] font-mono font-bold text-[#57C76F] block mt-2">
                    {formatDate(b.earnedAt)}
                  </span>
                )}
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>

      {/* Recent Ledger History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h4 className="text-sm font-bold text-[#1C1814] mb-3">Recent XP Ledger</h4>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {transactions.xp?.length > 0 ? (
              transactions.xp.map((tx) => (
                <div
                  key={tx._id}
                  className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] flex items-center justify-between text-xs"
                >
                  <span className="font-semibold text-[#1C1814]">{tx.description}</span>
                  <div className="text-right">
                    <span className="font-mono font-bold text-[#57C76F]">+{tx.amount} XP</span>
                    <span className="text-[10px] text-[#6B7280] block">
                      {formatRelativeTime(tx.createdAt)}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-[#6B7280] py-4 text-center">No transactions recorded yet.</p>
            )}
          </div>
        </div>

        <div className="card p-5">
          <h4 className="text-sm font-bold text-[#1C1814] mb-3">Recent ACE Coin Transactions</h4>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {transactions.tokens?.length > 0 ? (
              transactions.tokens.map((tx) => (
                <div
                  key={tx._id}
                  className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] flex items-center justify-between text-xs"
                >
                  <span className="font-semibold text-[#1C1814]">{tx.reason}</span>
                  <div className="text-right">
                    <span
                      className={`font-mono font-bold ${
                        tx.type === 'earned' ? 'text-[#FF6B00]' : 'text-red-500'
                      }`}
                    >
                      {tx.type === 'earned' ? `+${tx.amount}` : `-${tx.amount}`} ACE Coins
                    </span>
                    <span className="text-[10px] text-[#6B7280] block">
                      {formatRelativeTime(tx.createdAt)}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-[#6B7280] py-4 text-center">No ACE Coin transactions yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

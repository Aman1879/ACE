import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getLeaderboard } from '../../services/leaderboardService';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../../components/common/Avatar';
import { FadeIn } from '../../components/common/MotionPrimitives';
import { Flame, FolderOpen, Star, Crown } from 'lucide-react';
import toast from 'react-hot-toast';

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [rankingType, setRankingType] = useState('xp');
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRankings();
  }, [rankingType]);

  const fetchRankings = async () => {
    try {
      setLoading(true);
      const res = await getLeaderboard({ type: rankingType, limit: 30 });
      const items = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
        ? res.data
        : [];
      setLeaderboard(items);
    } catch {
      toast.error('Failed to load leaderboard.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <FadeIn className="page-header">
        <div>
          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#FF6B00] block mb-1">
            GLOBAL ARENA
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1814] tracking-tight">
            Student Leaderboard
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">
            Celebrate active engineers across the ACE network. Public student profiles are automatically ranked.
          </p>
        </div>

        {/* Metric Selector Tabs */}
        <div className="flex items-center bg-white border border-[#E6DFD3] rounded-2xl p-1 shadow-sm">
          {[
            { id: 'xp', label: 'Top Experience', icon: Star },
            { id: 'streak', label: 'Longest Streaks', icon: Flame },
            { id: 'projects', label: 'Most Projects', icon: FolderOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = rankingType === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setRankingType(tab.id)}
                className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                  active ? 'text-white' : 'text-[#6B7280] hover:text-[#1C1814]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="leaderboardTab"
                    className="absolute inset-0 bg-[#FF6B00] rounded-xl shadow-xs"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  />
                )}
                <Icon className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </FadeIn>

      {/* Top 3 Podium */}
      {!loading && leaderboard.length >= 3 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2 pb-2 items-end">
          {/* #2 */}
          <motion.div
            whileHover={{ y: -4 }}
            className="card text-center p-6 flex flex-col items-center justify-center order-2 md:order-1 border-gray-200"
          >
            <span className="text-[11px] font-mono font-extrabold text-gray-500 uppercase mb-2">
              2nd Place
            </span>
            <div className="relative mb-3">
              <Avatar name={leaderboard[1].name} src={leaderboard[1].avatar} size="lg" />
              <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-gray-300 text-gray-900 text-xs font-black flex items-center justify-center border-2 border-white">
                2
              </span>
            </div>
            <h4 className="text-sm font-bold text-[#1C1814]">{leaderboard[1].name}</h4>
            <p className="text-xs text-[#6B7280]">{leaderboard[1].college || 'Scholar'}</p>
            <div className="mt-3 px-3 py-1 rounded-full bg-gray-100 text-xs font-mono font-extrabold text-gray-800">
              {leaderboard[1].scoreLabel}
            </div>
          </motion.div>

          {/* #1 Champion (Obsidian Studio Highlight) */}
          <motion.div
            whileHover={{ y: -5 }}
            className="card-obsidian text-center p-7 flex flex-col items-center justify-center order-1 md:order-2 border-[#FF6B00]/50 relative overflow-hidden"
          >
            <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-44 h-44 bg-[#FF6B00]/20 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-center gap-1.5 text-xs font-mono font-extrabold text-[#FFA116] uppercase mb-3 relative z-10">
              <Crown className="w-4 h-4 text-[#FFA116] fill-[#FFA116]" />
              Rank #1 Champion
            </div>
            <div className="relative mb-3 z-10">
              <Avatar name={leaderboard[0].name} src={leaderboard[0].avatar} size="xl" />
              <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#FF6B00] text-white text-xs font-black flex items-center justify-center border-2 border-[#171310]">
                1
              </span>
            </div>
            <h4 className="text-base font-extrabold text-white relative z-10">
              {leaderboard[0].name}
            </h4>
            <p className="text-xs text-gray-400 relative z-10">
              {leaderboard[0].college || 'Scholar'}
            </p>
            <div className="mt-3 px-4 py-1.5 rounded-full bg-[#FF6B00] text-white text-xs font-mono font-extrabold shadow-orange relative z-10">
              {leaderboard[0].scoreLabel}
            </div>
          </motion.div>

          {/* #3 */}
          <motion.div
            whileHover={{ y: -4 }}
            className="card text-center p-6 flex flex-col items-center justify-center order-3 md:order-3 border-gray-200"
          >
            <span className="text-[11px] font-mono font-extrabold text-amber-600 uppercase mb-2">
              3rd Place
            </span>
            <div className="relative mb-3">
              <Avatar name={leaderboard[2].name} src={leaderboard[2].avatar} size="lg" />
              <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-amber-200 text-amber-900 text-xs font-black flex items-center justify-center border-2 border-white">
                3
              </span>
            </div>
            <h4 className="text-sm font-bold text-[#1C1814]">{leaderboard[2].name}</h4>
            <p className="text-xs text-[#6B7280]">{leaderboard[2].college || 'Scholar'}</p>
            <div className="mt-3 px-3 py-1 rounded-full bg-amber-50 text-xs font-mono font-extrabold text-amber-800">
              {leaderboard[2].scoreLabel}
            </div>
          </motion.div>
        </div>
      )}

      {/* Leaderboard Table List */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-[#6B7280]">Loading ranking table...</div>
        ) : leaderboard.length === 0 ? (
          <div className="p-12 text-center text-xs text-[#6B7280]">
            No public profiles ranked yet. Make your profile public to appear here!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF7F2] border-b border-[#E6DFD3] text-[#6B7280] font-mono uppercase tracking-wider font-bold">
                <tr>
                  <th className="p-4 w-16 text-center">Rank</th>
                  <th className="p-4">Student</th>
                  <th className="p-4">College</th>
                  <th className="p-4">Level</th>
                  <th className="p-4 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DFD3]">
                {leaderboard.map((item) => {
                  const isCurrent = item.userId === user?._id;
                  return (
                    <tr
                      key={item.rank}
                      className={`transition-colors ${
                        isCurrent
                          ? 'bg-[#FFF1E6]/50 font-bold border-l-4 border-l-[#FF6B00]'
                          : 'hover:bg-[#FAF7F2]'
                      }`}
                    >
                      <td className="p-4 text-center">
                        <span
                          className={`w-7 h-7 inline-flex items-center justify-center rounded-full text-xs font-mono font-extrabold ${
                            item.rank === 1
                              ? 'bg-[#FF6B00] text-white'
                              : item.rank === 2
                              ? 'bg-gray-300 text-gray-800'
                              : item.rank === 3
                              ? 'bg-amber-200 text-amber-900'
                              : 'text-[#6B7280]'
                          }`}
                        >
                          {item.rank}
                        </span>
                      </td>

                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={item.name} src={item.avatar} size="sm" />
                          <div>
                            <span className="font-bold text-[#1C1814] text-sm block">
                              {item.name}
                              {isCurrent && (
                                <span className="ml-2 text-[10px] font-extrabold text-[#FF6B00] bg-[#FFF1E6] px-2 py-0.5 rounded-full">
                                  YOU
                                </span>
                              )}
                            </span>
                            <span className="text-[11px] font-mono text-[#6B7280]">
                              @{item.username}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="p-4 text-[#6B7280] font-medium">{item.college || '—'}</td>

                      <td className="p-4">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F3FBF3] text-[#57C76F] font-mono font-bold text-[11px]">
                          Lvl {item.level || 1}
                        </span>
                      </td>

                      <td className="p-4 text-right font-mono font-extrabold text-sm text-[#FF6B00]">
                        {item.scoreLabel}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

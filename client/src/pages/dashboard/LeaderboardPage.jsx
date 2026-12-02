import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { getLeaderboard } from '../../services/leaderboardService';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../../components/common/Avatar';
import { FadeIn } from '../../components/common/MotionPrimitives';
import {
  BookOpen,
  Coins,
  Crown,
  Flame,
  FolderOpen,
  Globe,
  GraduationCap,
  Star,
  Trophy,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function LeaderboardPage() {
  const { user } = useAuth();
  const isSchoolStudent = String(user?.studentType || user?.profile?.studentType || '')
    .toLowerCase()
    .includes('school');

  const parsedUserClass = (() => {
    const raw = user?.profile?.grade || user?.grade || '5';
    const num = parseInt(String(raw).replace(/[^0-9]/g, ''), 10);
    return Number.isNaN(num) || num < 3 ? 5 : num > 10 ? 10 : num;
  })();

  const [rankingType, setRankingType] = useState('xp');
  const [scope, setScope] = useState(() => (isSchoolStudent ? 'same_class' : 'all_platform'));
  const [scopeInitialized, setScopeInitialized] = useState(false);
  const [leaderboard, setLeaderboard] = useState([]);
  const [meta, setMeta] = useState({
    scope: 'same_class',
    myClassNumber: parsedUserClass,
    totalParticipants: 0,
    myRank: null,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!scopeInitialized && user) {
      setScope(isSchoolStudent ? 'same_class' : 'all_platform');
      setScopeInitialized(true);
    }
  }, [user, isSchoolStudent, scopeInitialized]);

  const fetchRankings = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getLeaderboard({ type: rankingType, scope, limit: 50 });
      const items = Array.isArray(res.data?.data) ? res.data.data : [];
      setLeaderboard(items);
      if (res.data?.meta) {
        setMeta(res.data.meta);
      }
    } catch {
      toast.error('Failed to load leaderboard.');
    } finally {
      setLoading(false);
    }
  }, [rankingType, scope]);

  useEffect(() => {
    fetchRankings();
  }, [fetchRankings]);

  const activeClassNum = meta.myClassNumber || parsedUserClass;

  // 3 explicit comparison scopes for school students; college sees All School & All ACE
  const scopeOptions = isSchoolStudent
    ? [
        {
          id: 'same_class',
          label: `My Class Only (Class ${activeClassNum})`,
          short: `Compare only Class ${activeClassNum} peers`,
          icon: GraduationCap,
        },
        {
          id: 'all_school',
          label: 'All School Classes (3–10)',
          short: 'Compare all CBSE/NCERT school students',
          icon: BookOpen,
        },
        {
          id: 'all_platform',
          label: 'All ACE (School + College)',
          short: 'Compare everyone across the entire ACE platform',
          icon: Globe,
        },
      ]
    : [
        {
          id: 'all_platform',
          label: 'All ACE (School + College)',
          short: 'Compare everyone across ACE',
          icon: Globe,
        },
        {
          id: 'all_school',
          label: 'All School Students',
          short: 'View school learners across Classes 3–10',
          icon: BookOpen,
        },
      ];

  const activeScopeDesc = scopeOptions.find((s) => s.id === scope)?.short || '';

  return (
    <div className="space-y-6 pb-12 max-w-6xl mx-auto">
      <FadeIn className="page-header">
        <div>
          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#FF6B00] block mb-1">
            {scope === 'same_class'
              ? `CLASS ${activeClassNum} COHORT`
              : scope === 'all_school'
              ? 'SCHOOL NETWORK (CLASSES 3–10)'
              : 'GLOBAL ACE NETWORK'}
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1814] tracking-tight">
            Student Leaderboard
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">{activeScopeDesc}</p>
        </div>

        {/* Metric Selector Tabs */}
        <div className="flex flex-wrap items-center bg-white border border-[#E6DFD3] rounded-2xl p-1 shadow-sm">
          {[
            { id: 'xp', label: 'Top Experience', icon: Star },
            { id: 'coins', label: 'ACE Coins', icon: Coins },
            { id: 'streak', label: 'Longest Streaks', icon: Flame },
            { id: 'projects', label: 'Most Projects', icon: FolderOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = rankingType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRankingType(tab.id)}
                className={`relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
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

      {/* 3-Option Audience Comparison Filter Bar */}
      <div className="bg-white rounded-2xl border border-[#E6DFD3] p-2.5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {scopeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = scope === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScope(opt.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#171310] text-white shadow-sm'
                    : 'bg-[#FAF7F2] text-[#5C544B] hover:bg-[#EFE9DF] hover:text-[#171310]'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-[#FF6B00]' : 'text-[#9F8566]'}`} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {/* User's Current Rank Summary inside Selected Scope */}
        {meta.myRank && (
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#FAF3E8] border border-[#E1C29B] text-xs font-bold text-[#171310] self-start lg:self-auto">
            <Trophy className="w-4 h-4 text-[#FF6B00]" />
            <span>
              Your Rank:{' '}
              <span className="font-mono text-[#FF6B00]">#{meta.myRank.rank}</span> of{' '}
              {meta.totalParticipants}
            </span>
            <span className="text-[#8A6E4E]">({meta.myRank.scoreLabel})</span>
          </div>
        )}
      </div>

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
            <p className="text-[11px] font-bold text-[#9F8566] mt-0.5">
              {leaderboard[1].categoryLabel}
            </p>
            <p className="text-xs text-[#6B7280]">{leaderboard[1].college || 'ACE Member'}</p>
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
            <p className="text-[11px] font-bold text-[#D8B692] relative z-10 mt-0.5">
              {leaderboard[0].categoryLabel}
            </p>
            <p className="text-xs text-gray-400 relative z-10">
              {leaderboard[0].college || 'ACE Member'}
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
            <p className="text-[11px] font-bold text-[#9F8566] mt-0.5">
              {leaderboard[2].categoryLabel}
            </p>
            <p className="text-xs text-[#6B7280]">{leaderboard[2].college || 'ACE Member'}</p>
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
          <div className="p-12 text-center space-y-2 text-xs text-[#6B7280]">
            <Users className="w-7 h-7 text-[#9F8566] mx-auto" />
            <p className="font-bold text-[#1C1814]">
              No ranked students in this filter yet
            </p>
            <p>
              Try switching to <strong>All School Classes</strong> or{' '}
              <strong>All ACE (School + College)</strong> above!
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF7F2] border-b border-[#E6DFD3] text-[#6B7280] font-mono uppercase tracking-wider font-bold">
                <tr>
                  <th className="p-4 w-16 text-center">Rank</th>
                  <th className="p-4">Student</th>
                  <th className="p-4">Class / Track</th>
                  <th className="p-4">School / College</th>
                  <th className="p-4">Level</th>
                  <th className="p-4 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DFD3]">
                {leaderboard.map((item) => {
                  const isCurrent = String(item.userId) === String(user?._id);
                  return (
                    <tr
                      key={item.userId || item.rank}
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

                      <td className="p-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            item.isSchool
                              ? 'bg-[#FAF3E8] text-[#8A6E4E] border border-[#E6D7C3]'
                              : 'bg-slate-100 text-[#171310] border border-slate-200'
                          }`}
                        >
                          {item.categoryLabel}
                        </span>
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

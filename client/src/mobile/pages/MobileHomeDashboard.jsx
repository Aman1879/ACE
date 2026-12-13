import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Briefcase,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Code2,
  Coins,
  FileText,
  Flame,
  FolderOpen,
  Gamepad2,
  GraduationCap,
  Layers,
  Plus,
  RefreshCw,
  ScrollText,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getMyProfile } from '../../services/profileService';
import { getGoals, createGoal, completeGoal } from '../../services/goalService';
import { getProjects } from '../../services/projectService';
import { getCertificates } from '../../services/certificateService';
import { getAchievements } from '../../services/achievementService';
import { getCodingProfiles, syncCodingProfiles } from '../../services/codingService';
import { getInternships } from '../../services/internshipService';
import { getSkills } from '../../services/skillService';
import { getStreak } from '../../services/streakService';
import { getBadges } from '../../services/gamificationService';
import {
  getSchoolCurriculum,
  getSchoolQuestions,
  getSchoolWorkspace,
  markSchoolAttendance,
} from '../../services/schoolService';
import { normalizeClassNumber } from '../../data/schoolQuestionBank';
import { getSubjectVisual } from '../../components/school/SchoolWorkspaceWidgets';
import { formatRelativeTime } from '../../utils/formatters';
import {
  MobileBottomSheet,
  MobileEmptyState,
  MobileErrorState,
  MobilePullToRefresh,
  MobileSkeletonCard,
} from '../components/MobileUI';

const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function getGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

function shiftMonthString(monthStr, delta) {
  const [yStr, mStr] = String(monthStr || '2026-12').split('-');
  const d = new Date(Date.UTC(Number(yStr) || 2026, (Number(mStr) || 12) - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export default function MobileHomeDashboard() {
  const { user, loadUser } = useAuth();
  const isSchoolStudent = String(user?.studentType || user?.profile?.studentType || '')
    .toLowerCase()
    .includes('school');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [profile, setProfile] = useState(null);
  const [goals, setGoals] = useState([]);
  const [badges, setBadges] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [streakInfo, setStreakInfo] = useState(null);

  // School state
  const [attendanceMonth, setAttendanceMonth] = useState('');
  const [schoolWorkspace, setSchoolWorkspace] = useState(null);
  const [schoolSubjects, setSchoolSubjects] = useState([]);
  const [weakTopics, setWeakTopics] = useState([]);
  const [questionStats, setQuestionStats] = useState({ total: 0, solved: 0 });
  const [markingAttendance, setMarkingAttendance] = useState(false);

  // College state
  const [codingProfiles, setCodingProfiles] = useState([]);
  const [syncingCoding, setSyncingCoding] = useState(false);
  const [counts, setCounts] = useState({
    projects: 0,
    certificates: 0,
    skills: 0,
    internships: 0,
    achievements: 0,
  });

  // Quick Task Modal Sheet
  const [goalSheetOpen, setGoalSheetOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalCategory, setGoalCategory] = useState(isSchoolStudent ? 'Study' : 'Coding');
  const [savingGoal, setSavingGoal] = useState(false);

  const loadDashboard = useCallback(
    async (isRefresh = false, monthOverride = '') => {
      try {
        setError('');
        if (isRefresh) setRefreshing(true);
        else setLoading(true);

        const targetMonth = monthOverride || attendanceMonth;

        if (isSchoolStudent) {
          const [profRes, swRes, curRes, qRes, goalRes, badgeRes, achRes, streakRes] =
            await Promise.allSettled([
              getMyProfile(),
              getSchoolWorkspace(targetMonth || undefined),
              getSchoolCurriculum(),
              getSchoolQuestions({ limit: 100 }),
              getGoals({ limit: 6 }),
              getBadges(),
              getAchievements({ limit: 4 }),
              getStreak(),
            ]);

          if (profRes.status === 'fulfilled') {
            setProfile(
              profRes.value?.data?.data?.profile ||
                profRes.value?.data?.profile ||
                profRes.value?.data?.data ||
                null
            );
          }

          if (swRes.status === 'fulfilled') {
            const sw = swRes.value?.data?.data || null;
            setSchoolWorkspace(sw);
            if (sw?.month && !targetMonth) setAttendanceMonth(sw.month);
          }

          if (curRes.status === 'fulfilled') {
            const cData = curRes.value?.data?.data || {};
            setSchoolSubjects(Array.isArray(cData.subjects) ? cData.subjects : []);
            setWeakTopics(Array.isArray(cData.weakTopics) ? cData.weakTopics : []);
          }

          if (qRes.status === 'fulfilled') {
            const pData = qRes.value?.data?.data || {};
            const qList = Array.isArray(pData.questions) ? pData.questions : [];
            const solvedCount =
              typeof pData.solvedCount === 'number'
                ? pData.solvedCount
                : qList.filter((q) => q.isSolved).length;
            setQuestionStats({
              total: pData.totalInClass || qList.length,
              solved: solvedCount,
            });
          }

          if (goalRes.status === 'fulfilled') {
            const gList = goalRes.value?.data?.data || goalRes.value?.data || [];
            setGoals(Array.isArray(gList) ? gList : []);
          }

          if (badgeRes.status === 'fulfilled') {
            const bList = badgeRes.value?.data?.data || badgeRes.value?.data || [];
            setBadges(Array.isArray(bList) ? bList.filter((b) => b.isUnlocked) : []);
          }

          if (achRes.status === 'fulfilled') {
            const aList = achRes.value?.data?.data || achRes.value?.data || [];
            setAchievements(Array.isArray(aList) ? aList : []);
          }

          if (streakRes.status === 'fulfilled') {
            setStreakInfo(streakRes.value?.data?.data || streakRes.value?.data || null);
          }
        } else {
          const [
            profRes,
            codRes,
            projRes,
            certRes,
            skillRes,
            internRes,
            achRes,
            goalRes,
            badgeRes,
            streakRes,
          ] = await Promise.allSettled([
            getMyProfile(),
            getCodingProfiles(),
            getProjects({ limit: 5 }),
            getCertificates({ limit: 5 }),
            getSkills(),
            getInternships({ limit: 5 }),
            getAchievements({ limit: 5 }),
            getGoals({ limit: 6 }),
            getBadges(),
            getStreak(),
          ]);

          if (profRes.status === 'fulfilled') {
            setProfile(
              profRes.value?.data?.data?.profile ||
                profRes.value?.data?.profile ||
                profRes.value?.data?.data ||
                null
            );
          }

          if (codRes.status === 'fulfilled') {
            const cList = codRes.value?.data?.data || codRes.value?.data || [];
            setCodingProfiles(Array.isArray(cList) ? cList : []);
          }

          const getTotal = (res) => {
            if (res.status !== 'fulfilled' || !res.value?.data) return 0;
            const d = res.value.data;
            const arr = Array.isArray(d.data) ? d.data : Array.isArray(d) ? d : [];
            return d.pagination?.total ?? d.total ?? arr.length;
          };

          const achArr =
            achRes.status === 'fulfilled'
              ? achRes.value?.data?.data || achRes.value?.data || []
              : [];

          setCounts({
            projects: getTotal(projRes),
            certificates: getTotal(certRes),
            skills: getTotal(skillRes),
            internships: getTotal(internRes),
            achievements: getTotal(achRes),
          });
          setAchievements(Array.isArray(achArr) ? achArr : []);

          if (goalRes.status === 'fulfilled') {
            const gList = goalRes.value?.data?.data || goalRes.value?.data || [];
            setGoals(Array.isArray(gList) ? gList : []);
          }

          if (badgeRes.status === 'fulfilled') {
            const bList = badgeRes.value?.data?.data || badgeRes.value?.data || [];
            setBadges(Array.isArray(bList) ? bList.filter((b) => b.isUnlocked) : []);
          }

          if (streakRes.status === 'fulfilled') {
            setStreakInfo(streakRes.value?.data?.data || streakRes.value?.data || null);
          }
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Could not sync your dashboard.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isSchoolStudent, attendanceMonth]
  );

  useEffect(() => {
    loadDashboard(false);
  }, [isSchoolStudent]);

  // Listen to central quick-action events from MobileDashboardLayout when attendance/goal changes
  useEffect(() => {
    const handler = () => loadDashboard(true);
    window.addEventListener('ace-mobile-dashboard-refresh', handler);
    return () => window.removeEventListener('ace-mobile-dashboard-refresh', handler);
  }, [loadDashboard]);

  const handleMarkAttendance = async () => {
    if (markingAttendance) return;
    try {
      setMarkingAttendance(true);
      const res = await markSchoolAttendance();
      const sw = res?.data?.data;
      if (sw) {
        setSchoolWorkspace((prev) => ({ ...(prev || {}), ...sw }));
      }
      toast.success(res?.data?.message || 'Attendance marked! Streak updated.');
      await loadUser();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not mark attendance.');
    } finally {
      setMarkingAttendance(false);
    }
  };

  const handleShiftAttendanceMonth = async (delta) => {
    const base =
      attendanceMonth ||
      schoolWorkspace?.month ||
      new Date().toISOString().slice(0, 7);
    const nextMonth = shiftMonthString(base, delta);
    setAttendanceMonth(nextMonth);
    try {
      const res = await getSchoolWorkspace(nextMonth);
      if (res?.data?.data) setSchoolWorkspace(res.data.data);
    } catch {
      // non-blocking
    }
  };

  const handleCompleteGoal = async (goal) => {
    const isCompleted = goal.status === 'Completed' || goal.completed;
    if (isCompleted) return;
    try {
      await completeGoal(goal._id);
      setGoals((prev) =>
        prev.map((g) => (g._id === goal._id ? { ...g, status: 'Completed', completed: true } : g))
      );
      toast.success('Task completed!');
      await loadUser();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not complete task.');
    }
  };

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    try {
      setSavingGoal(true);
      await createGoal({
        title: goalTitle.trim(),
        category: goalCategory,
        type: 'Daily',
        priority: 'Medium',
        status: 'Pending',
      });
      setGoalTitle('');
      setGoalSheetOpen(false);
      toast.success('Daily task added!');
      await loadDashboard(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create task.');
    } finally {
      setSavingGoal(false);
    }
  };

  const handleSyncCoding = async () => {
    if (syncingCoding) return;
    try {
      setSyncingCoding(true);
      await syncCodingProfiles();
      toast.success('Coding profiles synced!');
      await loadDashboard(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not sync coding profiles.');
    } finally {
      setSyncingCoding(false);
    }
  };

  const firstName = String(user?.name || 'Student').trim().split(/\s+/)[0];
  const gradeNum = normalizeClassNumber(profile?.grade || user?.grade || '3');
  const boardName = profile?.board || user?.board || '';

  const liveStreak =
    schoolWorkspace?.streak ?? streakInfo?.currentStreak ?? user?.streak ?? 0;
  const liveCoins = schoolWorkspace?.tokenBalance ?? user?.tokenBalance ?? 0;
  const liveXp = schoolWorkspace?.xp ?? user?.xp ?? 0;
  const liveLevel = user?.level ?? 1;

  // Compact monthly calendar cells for School Students
  const activeMonthStr =
    attendanceMonth || schoolWorkspace?.month || new Date().toISOString().slice(0, 7);
  const calendarData = useMemo(() => {
    const [yStr, mStr] = String(activeMonthStr).split('-');
    const year = Number(yStr) || new Date().getFullYear();
    const month = Number(mStr) || new Date().getMonth() + 1;
    const firstDay = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const totalDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const presentSet = new Set(schoolWorkspace?.presentDates || []);
    const todayStr = schoolWorkspace?.todayStr || '';
    const cells = [];

    for (let i = 0; i < firstDay; i += 1) cells.push({ empty: true, key: `e-${i}` });
    for (let d = 1; d <= totalDays; d += 1) {
      const iso = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        empty: false,
        day: d,
        iso,
        isPresent: presentSet.has(iso),
        isToday: iso === todayStr,
      });
    }

    const label = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
    return { cells, label, presentCount: presentSet.size };
  }, [activeMonthStr, schoolWorkspace]);

  const totalSolvedCoding = useMemo(
    () =>
      codingProfiles.reduce(
        (sum, cp) => sum + (Number(cp?.stats?.totalSolved ?? cp?.totalSolved) || 0),
        0
      ),
    [codingProfiles]
  );

  const recentActivities = useMemo(() => {
    const logs = Array.isArray(streakInfo?.activityLog) ? streakInfo.activityLog : [];
    return [...logs].reverse().slice(0, 4);
  }, [streakInfo]);

  const pendingGoals = goals.slice(0, 5);
  const completedGoalCount = goals.filter(
    (g) => g.status === 'Completed' || g.completed
  ).length;

  return (
    <MobilePullToRefresh
      refreshing={refreshing}
      onRefresh={() => loadDashboard(true)}
    >
      <div className="space-y-4 pb-2">
        {/* 1. Greeting & Track Header */}
        <section className="rounded-3xl bg-white border border-[#EAE2D6] p-4 shadow-[0_4px_16px_rgba(27,27,27,0.04)]">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#9F8566]">
                {getGreeting()}
              </p>
              <h1 className="font-serif text-[22px] font-bold text-[#1B1B1B] truncate leading-tight mt-0.5">
                {firstName}
              </h1>
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                {isSchoolStudent ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFF1E6] border border-[#FFD6B8] text-[11px] font-bold text-[#C84B00]">
                    <GraduationCap className="w-3 h-3" />
                    Class {gradeNum}
                    {boardName ? ` · ${boardName}` : ''}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FAF3E8] border border-[#E6D7C3] text-[11px] font-bold text-[#785F42] max-w-full truncate">
                    <GraduationCap className="w-3 h-3 shrink-0" />
                    <span className="truncate">
                      {profile?.college || user?.college || 'College Workspace'}
                    </span>
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => loadDashboard(true)}
              aria-label="Refresh dashboard"
              className="w-10 h-10 rounded-full bg-[#FFFDF8] border border-[#E6DFD3] flex items-center justify-center text-[#1B1B1B] shrink-0 active:scale-95 transition-transform"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-[#FF6B00]' : ''}`} />
            </button>
          </div>

          {/* 2. Streak, Coins & Level Strip */}
          <div className="grid grid-cols-3 gap-2 mt-4">
            <Link
              to="/dashboard/streak"
              className="rounded-2xl bg-[#FFF6EE] border border-[#FFE0C2] p-2.5 min-w-0"
            >
              <div className="flex items-center gap-1 text-[#FF6B00] mb-0.5">
                <Flame className="w-3.5 h-3.5 fill-[#FF6B00] shrink-0" />
                <span className="text-[10px] font-bold uppercase tracking-wide truncate">
                  Streak
                </span>
              </div>
              <p className="text-base font-extrabold text-[#1B1B1B] leading-tight">
                {liveStreak}d
              </p>
            </Link>

            <Link
              to="/dashboard/store"
              className="rounded-2xl bg-[#1B1B1B] text-white p-2.5 min-w-0"
            >
              <div className="flex items-center gap-1 text-[#F5D3A6] mb-0.5">
                <Coins className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[10px] font-bold uppercase tracking-wide truncate">
                  Coins
                </span>
              </div>
              <p className="text-base font-extrabold leading-tight truncate">
                {Number(liveCoins).toLocaleString()}
              </p>
            </Link>

            <Link
              to="/dashboard/streak"
              className="rounded-2xl bg-[#F3FBF3] border border-[#CBEFD2] p-2.5 min-w-0"
            >
              <div className="flex items-center gap-1 text-[#2E8F43] mb-0.5">
                <Star className="w-3.5 h-3.5 fill-[#57C76F] shrink-0" />
                <span className="text-[10px] font-bold uppercase tracking-wide truncate">
                  Lvl {liveLevel}
                </span>
              </div>
              <p className="text-base font-extrabold text-[#1B1B1B] leading-tight truncate">
                {Number(liveXp).toLocaleString()} XP
              </p>
            </Link>
          </div>
        </section>

        {error && <MobileErrorState message={error} onRetry={() => loadDashboard(false)} />}

        {loading ? (
          <div className="space-y-3">
            <MobileSkeletonCard lines={3} />
            <MobileSkeletonCard lines={4} />
            <MobileSkeletonCard lines={3} />
          </div>
        ) : isSchoolStudent ? (
          <>
            {/* 3A. School Learning Summary */}
            <section className="rounded-3xl bg-white border border-[#EAE2D6] p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#1B1B1B]">
                  Class {gradeNum} Progress
                </h2>
                <Link
                  to="/dashboard/school-practice?mode=progress"
                  className="text-xs font-bold text-[#FF6B00] inline-flex items-center gap-0.5"
                >
                  Analytics <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-[#FFFDF8] border border-[#EFEAE2] p-3">
                  <p className="text-[11px] font-semibold text-[#6B7280]">Problems Solved</p>
                  <p className="text-lg font-extrabold text-[#1B1B1B] mt-0.5">
                    {questionStats.solved}
                    <span className="text-xs font-semibold text-[#8B8175]">
                      {questionStats.total > 0 ? ` / ${questionStats.total}` : ''}
                    </span>
                  </p>
                </div>

                <div className="rounded-2xl bg-[#FFFDF8] border border-[#EFEAE2] p-3">
                  <p className="text-[11px] font-semibold text-[#6B7280]">Solved Today</p>
                  <p className="text-lg font-extrabold text-[#2E8F43] mt-0.5">
                    {schoolWorkspace?.problemsSolvedToday ?? 0}
                  </p>
                </div>
              </div>

              {weakTopics.length > 0 && (
                <div className="rounded-2xl bg-[#FFF7EA] border border-[#FDE2B8] px-3 py-2 flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-[#9C4200] truncate">
                    Focus topic: {weakTopics[0]?.topic || weakTopics[0]?.subjectName || 'Practice recommended'}
                  </p>
                  <Link
                    to="/dashboard/school-practice?mode=problems"
                    className="text-[11px] font-bold text-[#FF6B00] shrink-0"
                  >
                    Practice
                  </Link>
                </div>
              )}
            </section>

            {/* 3B. School Attendance Calendar */}
            <section className="rounded-3xl bg-white border border-[#EAE2D6] p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-[#EEFBF1] text-[#2E8F43] flex items-center justify-center shrink-0">
                    <CalendarCheck2 className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-[#1B1B1B] truncate">
                      Daily Attendance
                    </h2>
                    <p className="text-[11px] text-[#6B7280] truncate">
                      {calendarData.label} · {calendarData.presentCount} days present
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label="Previous month"
                    onClick={() => handleShiftAttendanceMonth(-1)}
                    className="w-8 h-8 rounded-xl bg-[#FFFDF8] border border-[#E6DFD3] flex items-center justify-center text-[#5F584F]"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next month"
                    onClick={() => handleShiftAttendanceMonth(1)}
                    className="w-8 h-8 rounded-xl bg-[#FFFDF8] border border-[#E6DFD3] flex items-center justify-center text-[#5F584F]"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center">
                {WEEKDAY_LABELS.map((w, i) => (
                  <span key={`${w}-${i}`} className="text-[10px] font-bold text-[#8B8175]">
                    {w}
                  </span>
                ))}
                {calendarData.cells.map((cell) =>
                  cell.empty ? (
                    <div key={cell.key} className="h-7" />
                  ) : (
                    <div
                      key={cell.iso}
                      className={`h-7 rounded-lg flex items-center justify-center text-[11px] font-bold border ${
                        cell.isPresent
                          ? 'bg-[#57C76F] text-white border-[#46B35D]'
                          : cell.isToday
                          ? 'bg-[#FFF1E6] text-[#FF6B00] border-[#FF6B00]/50'
                          : 'bg-[#FFFDF8] text-[#5F584F] border-[#EFEAE2]'
                      }`}
                    >
                      {cell.day}
                    </div>
                  )
                )}
              </div>

              <button
                type="button"
                disabled={Boolean(schoolWorkspace?.attendanceMarkedToday) || markingAttendance}
                onClick={handleMarkAttendance}
                className={`w-full h-11 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98] ${
                  schoolWorkspace?.attendanceMarkedToday
                    ? 'bg-[#EEFBF1] text-[#2E8F43] border border-[#CBEFD2]'
                    : 'bg-[#FF6B00] text-white shadow-sm'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {schoolWorkspace?.attendanceMarkedToday
                    ? 'Present Marked for Today'
                    : markingAttendance
                    ? 'Marking Attendance...'
                    : 'Mark Today Present (+5 Coins)'}
                </span>
              </button>
            </section>

            {/* 3C. Class Subjects Grid (Maths, Science, English, GK/GS, etc. from real Curriculum API) */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-sm font-bold text-[#1B1B1B]">
                  Your Class {gradeNum} Subjects
                </h2>
                <Link
                  to="/dashboard/school-practice?mode=curriculum"
                  className="text-xs font-bold text-[#FF6B00] inline-flex items-center gap-0.5"
                >
                  All <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {schoolSubjects.length === 0 ? (
                <MobileEmptyState
                  icon={BookOpen}
                  title={`Class ${gradeNum} subjects ready in Practice`}
                  description="Open your syllabus & chapter practice workspace."
                  actionNode={
                    <Link
                      to="/dashboard/school-practice?mode=curriculum"
                      className="h-10 px-5 rounded-full bg-[#FF6B00] text-white text-xs font-bold inline-flex items-center"
                    >
                      Open Syllabus
                    </Link>
                  }
                />
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {schoolSubjects.map((sub) => {
                    const vis = getSubjectVisual(sub.subjectKey);
                    const SubIcon = vis.icon;
                    return (
                      <Link
                        key={sub.subjectKey}
                        to={`/dashboard/school-practice?mode=curriculum&subject=${encodeURIComponent(
                          sub.subjectKey
                        )}`}
                        className="rounded-2xl bg-white border border-[#EAE2D6] p-3.5 flex flex-col gap-2 active:scale-[0.98] transition-transform min-w-0"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`w-9 h-9 rounded-xl border ${vis.bg} ${vis.border} ${vis.text} flex items-center justify-center shrink-0`}
                          >
                            <SubIcon className="w-4 h-4" />
                          </span>
                          <ChevronRight className="w-4 h-4 text-[#9B9388]" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1B1B1B] truncate">
                            {sub.subjectName || sub.name || sub.subjectKey}
                          </p>
                          <p className="text-[11px] text-[#6B7280] truncate">
                            {Array.isArray(sub.chapters)
                              ? `${sub.chapters.length} chapters`
                              : `${sub.problemCount || 0} topics`}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 3D. School Quick Actions: Daily Practice, Quizzes, Learning Games */}
            <section className="space-y-2.5">
              <h2 className="text-sm font-bold text-[#1B1B1B] px-0.5">
                Practice, Quizzes &amp; Games
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/dashboard/school-practice?mode=problems"
                  className="rounded-2xl bg-[#1B1B1B] text-white p-3.5 space-y-2 active:scale-[0.98] transition-transform"
                >
                  <Code2 className="w-5 h-5 text-[#FF6B00]" />
                  <div>
                    <p className="text-xs font-bold">Daily Practice</p>
                    <p className="text-[10px] text-[#C4BCB2]">Class {gradeNum} problems</p>
                  </div>
                </Link>

                <Link
                  to="/dashboard/assessment"
                  className="rounded-2xl bg-white border border-[#EAE2D6] p-3.5 space-y-2 active:scale-[0.98] transition-transform"
                >
                  <ClipboardCheck className="w-5 h-5 text-[#FF6B00]" />
                  <div>
                    <p className="text-xs font-bold text-[#1B1B1B]">Mock Quizzes</p>
                    <p className="text-[10px] text-[#6B7280]">Timed chapter tests</p>
                  </div>
                </Link>

                <Link
                  to="/dashboard/school-practice?mode=games"
                  className="rounded-2xl bg-white border border-[#EAE2D6] p-3.5 space-y-2 active:scale-[0.98] transition-transform"
                >
                  <Gamepad2 className="w-5 h-5 text-[#57C76F]" />
                  <div>
                    <p className="text-xs font-bold text-[#1B1B1B]">Learning Games</p>
                    <p className="text-[10px] text-[#6B7280]">Math rush &amp; puzzles</p>
                  </div>
                </Link>

                <Link
                  to="/dashboard/cheatsheets"
                  className="rounded-2xl bg-white border border-[#EAE2D6] p-3.5 space-y-2 active:scale-[0.98] transition-transform"
                >
                  <ScrollText className="w-5 h-5 text-[#9F8566]" />
                  <div>
                    <p className="text-xs font-bold text-[#1B1B1B]">Cheatsheets</p>
                    <p className="text-[10px] text-[#6B7280]">Fast formula review</p>
                  </div>
                </Link>
              </div>
            </section>
          </>
        ) : (
          <>
            {/* 4A. College Coding Progress Card */}
            <section className="rounded-3xl bg-white border border-[#EAE2D6] p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-[#1B1B1B] text-white flex items-center justify-center shrink-0">
                    <Code2 className="w-4 h-4 text-[#FF6B00]" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-[#1B1B1B] truncate">
                      Coding Telemetry
                    </h2>
                    <p className="text-[11px] text-[#6B7280] truncate">
                      {codingProfiles.length > 0
                        ? `${totalSolvedCoding} problems synced across ${codingProfiles.length} platform(s)`
                        : 'Connect LeetCode, GFG or Codeforces'}
                    </p>
                  </div>
                </div>

                {codingProfiles.length > 0 && (
                  <button
                    type="button"
                    onClick={handleSyncCoding}
                    disabled={syncingCoding}
                    className="h-8 px-3 rounded-full bg-[#FFF1E6] text-[11px] font-bold text-[#FF6B00] shrink-0"
                  >
                    {syncingCoding ? 'Syncing...' : 'Sync'}
                  </button>
                )}
              </div>

              {codingProfiles.length === 0 ? (
                <Link
                  to="/dashboard/coding"
                  className="w-full h-11 rounded-2xl bg-[#1B1B1B] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Code2 className="w-4 h-4 text-[#FF6B00]" />
                  Link LeetCode / GFG Profile
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {codingProfiles.slice(0, 4).map((cp) => (
                    <Link
                      key={cp._id}
                      to="/dashboard/coding"
                      className="rounded-2xl bg-[#FFFDF8] border border-[#EFEAE2] p-3 min-w-0"
                    >
                      <p className="text-[11px] font-bold text-[#9F8566] uppercase truncate">
                        {cp.platform}
                      </p>
                      <p className="text-base font-extrabold text-[#1B1B1B] mt-0.5 truncate">
                        {cp.stats?.totalSolved ?? cp.totalSolved ?? 0} solved
                      </p>
                      <p className="text-[10px] text-[#6B7280] truncate">
                        @{cp.username}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* 4B. College Academic & Career Summary Grid */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-sm font-bold text-[#1B1B1B]">
                  Academic &amp; Career Hub
                </h2>
                <Link
                  to="/dashboard/explore"
                  className="text-xs font-bold text-[#FF6B00] inline-flex items-center gap-0.5"
                >
                  Explore <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {[
                  {
                    label: 'Projects',
                    value: counts.projects,
                    to: '/dashboard/projects',
                    icon: FolderOpen,
                    tone: 'text-[#FF6B00] bg-[#FFF1E6]',
                  },
                  {
                    label: 'Certificates',
                    value: counts.certificates,
                    to: '/dashboard/certificates',
                    icon: Award,
                    tone: 'text-[#8A6E4E] bg-[#FAF3E8]',
                  },
                  {
                    label: 'Skills',
                    value: counts.skills,
                    to: '/dashboard/skills',
                    icon: Layers,
                    tone: 'text-[#2E8F43] bg-[#EEFBF1]',
                  },
                  {
                    label: 'Internships',
                    value: counts.internships,
                    to: '/dashboard/internships',
                    icon: Briefcase,
                    tone: 'text-[#1B1B1B] bg-[#EFEAE2]',
                  },
                  {
                    label: 'ATS Resume',
                    value: 'Builder',
                    to: '/dashboard/resume',
                    icon: FileText,
                    tone: 'text-[#FF6B00] bg-[#FFF1E6]',
                  },
                  {
                    label: 'Placements',
                    value: 'Prep',
                    to: '/dashboard/placements',
                    icon: TrendingUp,
                    tone: 'text-[#2E8F43] bg-[#EEFBF1]',
                  },
                ].map((tile) => {
                  const Icon = tile.icon;
                  return (
                    <Link
                      key={tile.label}
                      to={tile.to}
                      className="rounded-2xl bg-white border border-[#EAE2D6] p-3.5 flex items-center justify-between gap-2 active:scale-[0.98] transition-transform min-w-0"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-[#6B7280] truncate">
                          {tile.label}
                        </p>
                        <p className="text-base font-extrabold text-[#1B1B1B] mt-0.5 truncate">
                          {tile.value}
                        </p>
                      </div>
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${tile.tone}`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* 5. Shared Daily Tasks Board */}
        <section className="rounded-3xl bg-white border border-[#EAE2D6] p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#1B1B1B]">Daily Tasks</h2>
              <p className="text-[11px] text-[#6B7280]">
                {completedGoalCount} of {goals.length} completed
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setGoalSheetOpen(true)}
                className="h-8 px-3 rounded-full bg-[#1B1B1B] text-white text-[11px] font-bold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Task
              </button>
              <Link
                to="/dashboard/goals"
                className="text-xs font-bold text-[#FF6B00]"
              >
                All
              </Link>
            </div>
          </div>

          {pendingGoals.length === 0 ? (
            <p className="text-xs text-[#6B7280] py-2">
              No tasks scheduled yet. Tap &ldquo;Add Task&rdquo; to set a daily goal.
            </p>
          ) : (
            <div className="space-y-2">
              {pendingGoals.map((g) => {
                const done = g.status === 'Completed' || g.completed;
                return (
                  <button
                    key={g._id}
                    type="button"
                    onClick={() => handleCompleteGoal(g)}
                    className={`w-full text-left p-3 rounded-2xl border flex items-center gap-3 transition-colors ${
                      done
                        ? 'bg-[#F3FBF3] border-[#CBEFD2] opacity-80'
                        : 'bg-[#FFFDF8] border-[#EFEAE2]'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                        done
                          ? 'bg-[#57C76F] border-[#57C76F] text-white'
                          : 'border-[#C7BDB0] bg-white'
                      }`}
                    >
                      {done && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-bold truncate ${
                          done ? 'line-through text-[#6B7280]' : 'text-[#1B1B1B]'
                        }`}
                      >
                        {g.title}
                      </p>
                      <p className="text-[10px] text-[#8B8175] truncate">
                        {g.category || 'Study'} · {g.type || 'Daily'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* 6. Unlocked Badges / Achievements & Recent Activity */}
        <section className="rounded-3xl bg-white border border-[#EAE2D6] p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#1B1B1B]">
              Achievements &amp; Activity
            </h2>
            <Link
              to="/dashboard/achievements"
              className="text-xs font-bold text-[#FF6B00] inline-flex items-center gap-0.5"
            >
              View all <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {badges.length === 0 && achievements.length === 0 && recentActivities.length === 0 ? (
            <p className="text-xs text-[#6B7280] py-1">
              Complete practice questions, attend daily, or add accomplishments to build your activity feed.
            </p>
          ) : (
            <div className="space-y-2">
              {achievements.slice(0, 2).map((ach) => (
                <Link
                  key={ach._id}
                  to="/dashboard/achievements"
                  className="flex items-center gap-3 p-3 rounded-2xl bg-[#FFFDF8] border border-[#EFEAE2]"
                >
                  <span className="w-8 h-8 rounded-xl bg-[#FFF1E6] text-[#FF6B00] flex items-center justify-center shrink-0">
                    <Trophy className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#1B1B1B] truncate">{ach.title}</p>
                    <p className="text-[10px] text-[#6B7280] truncate">
                      {ach.category || 'Achievement'}
                      {ach.position ? ` · ${ach.position}` : ''}
                    </p>
                  </div>
                </Link>
              ))}

              {badges.slice(0, 2).map((b) => (
                <div
                  key={b._id || b.id}
                  className="flex items-center gap-3 p-3 rounded-2xl bg-[#F3FBF3] border border-[#CBEFD2]"
                >
                  <span className="w-8 h-8 rounded-xl bg-white text-[#2E8F43] flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#1B1B1B] truncate">{b.name}</p>
                    <p className="text-[10px] text-[#2E8F43] truncate">Unlocked Badge</p>
                  </div>
                </div>
              ))}

              {recentActivities.slice(0, 3).map((act, idx) => (
                <div
                  key={`${act.date || idx}-${act.type || idx}`}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#EFEAE2]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Target className="w-3.5 h-3.5 text-[#9F8566] shrink-0" />
                    <span className="text-xs font-medium text-[#1B1B1B] truncate">
                      {act.type || 'Learning Activity'}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#6B7280] shrink-0">
                    {formatRelativeTime(act.date || act.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quick Add Daily Goal Bottom Sheet */}
        <MobileBottomSheet
          isOpen={goalSheetOpen}
          onClose={() => setGoalSheetOpen(false)}
          title="New Daily Task"
        >
          <form onSubmit={handleCreateGoal} className="space-y-4">
            <div>
              <label htmlFor="mobile-home-goal-title" className="block text-xs font-bold text-[#4A433B] mb-1.5">
                Task Title
              </label>
              <input
                id="mobile-home-goal-title"
                type="text"
                required
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                placeholder={
                  isSchoolStudent
                    ? 'e.g., Solve 10 Maths fractions problems'
                    : 'e.g., Solve 2 LeetCode medium problems'
                }
                className="w-full h-12 px-3.5 rounded-xl bg-white border border-[#DFD6C9] text-sm text-[#1B1B1B] focus:outline-none focus:border-[#FF6B00]"
              />
            </div>

            <div>
              <label htmlFor="mobile-home-goal-cat" className="block text-xs font-bold text-[#4A433B] mb-1.5">
                Category
              </label>
              <select
                id="mobile-home-goal-cat"
                value={goalCategory}
                onChange={(e) => setGoalCategory(e.target.value)}
                className="w-full h-12 px-3.5 rounded-xl bg-white border border-[#DFD6C9] text-sm text-[#1B1B1B] focus:outline-none focus:border-[#FF6B00]"
              >
                {(isSchoolStudent
                  ? ['Study', 'Practice', 'Reading', 'Homework', 'Revision']
                  : ['Coding', 'Projects', 'Academics', 'Career', 'Reading']
                ).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={savingGoal}
              className="w-full h-12 rounded-full bg-[#FF6B00] text-white text-sm font-bold disabled:opacity-60"
            >
              {savingGoal ? 'Saving...' : 'Add Daily Task'}
            </button>
          </form>
        </MobileBottomSheet>
      </div>
    </MobilePullToRefresh>
  );
}

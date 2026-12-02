import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Atom,
  BookOpen,
  Calculator,
  CalendarCheck2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coins,
  Cpu,
  FlaskConical,
  Gamepad2,
  Globe2,
  Landmark,
  Languages,
  Leaf,
  ListChecks,
  Play,
  Plus,
  Scale,
  Sparkles,
  Star,
  TrendingUp,
} from 'lucide-react';
import ProgressBar from '../common/ProgressBar';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const SUBJECT_VISUALS = {
  maths: { icon: Calculator, bg: 'bg-[#FFF1E6]', text: 'text-[#FF6B00]', border: 'border-[#FFD9B3]' },
  english: { icon: Languages, bg: 'bg-[#FAF3E8]', text: 'text-[#8A6E4E]', border: 'border-[#E6D7C3]' },
  hindi: { icon: BookOpen, bg: 'bg-[#FFF7EA]', text: 'text-[#B45309]', border: 'border-[#FCD34D]/60' },
  evs: { icon: Leaf, bg: 'bg-[#F3FBF3]', text: 'text-[#2E8F43]', border: 'border-[#CBEFD2]' },
  science: { icon: FlaskConical, bg: 'bg-[#F3FBF3]', text: 'text-[#2E8F43]', border: 'border-[#CBEFD2]' },
  physics: { icon: Atom, bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' },
  chemistry: { icon: FlaskConical, bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  biology: { icon: Leaf, bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  social: { icon: Landmark, bg: 'bg-[#FAF3E8]', text: 'text-[#785F42]', border: 'border-[#E6D7C3]' },
  history: { icon: Landmark, bg: 'bg-[#FAF3E8]', text: 'text-[#785F42]', border: 'border-[#E6D7C3]' },
  geography: { icon: Globe2, bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200' },
  civics: { icon: Scale, bg: 'bg-stone-100', text: 'text-[#171310]', border: 'border-stone-300' },
  economics: { icon: TrendingUp, bg: 'bg-orange-50', text: 'text-[#C84B00]', border: 'border-orange-200' },
  computer: { icon: Cpu, bg: 'bg-slate-100', text: 'text-[#171310]', border: 'border-slate-300' },
  sanskrit: { icon: Sparkles, bg: 'bg-amber-50', text: 'text-[#9F8566]', border: 'border-[#D8B692]' },
  gk: { icon: Globe2, bg: 'bg-[#FAF7F2]', text: 'text-[#9F8566]', border: 'border-[#E6DFD3]' },
};

export function getSubjectVisual(subjectKey) {
  return SUBJECT_VISUALS[String(subjectKey || '').toLowerCase()] || SUBJECT_VISUALS.maths;
}

/**
 * Interactive ACE Monthly Attendance Calendar for School Students.
 */
export function SchoolAttendanceCalendarCard({
  monthStr,
  presentDates = [],
  todayStr,
  attendanceMarkedToday = false,
  onMarkAttendance,
  markingAttendance = false,
  onChangeMonth,
}) {
  const [year, month] = useMemo(() => {
    const parts = String(monthStr || todayStr || '2026-12').split('-');
    return [Number(parts[0]) || 2026, Number(parts[1]) || 12];
  }, [monthStr, todayStr]);

  const calendarCells = useMemo(() => {
    const firstDayIndex = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const presentSet = new Set(presentDates);

    const cells = [];
    for (let i = 0; i < firstDayIndex; i += 1) {
      cells.push({ empty: true, key: `empty-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const mm = String(month).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      const iso = `${year}-${mm}-${dd}`;
      cells.push({
        empty: false,
        day,
        iso,
        isPresent: presentSet.has(iso),
        isToday: iso === todayStr,
      });
    }
    return cells;
  }, [year, month, presentDates, todayStr]);

  const monthLabel = useMemo(() => {
    return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }, [year, month]);

  const handleShiftMonth = (delta) => {
    if (!onChangeMonth) return;
    const d = new Date(Date.UTC(year, month - 1 + delta, 1));
    const nextStr = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    onChangeMonth(nextStr);
  };

  return (
    <div className="bg-white rounded-3xl border border-[#E6DFD3] p-6 shadow-card space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#F3FBF3] border border-[#57C76F]/30 text-[#2E8F43] flex items-center justify-center shrink-0">
            <CalendarCheck2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#1C1814]">ACE Attendance</h3>
            <p className="text-xs text-[#6B7280]">
              {presentDates.length} day{presentDates.length === 1 ? '' : 's'} marked Present in{' '}
              {monthLabel}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onMarkAttendance}
          disabled={attendanceMarkedToday || markingAttendance}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer ${
            attendanceMarkedToday
              ? 'bg-[#F3FBF3] border border-[#57C76F]/45 text-[#2E8F43] cursor-default'
              : 'bg-[#171310] hover:bg-[#FF6B00] text-white'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>
            {attendanceMarkedToday
              ? 'Present Today ✓'
              : markingAttendance
              ? 'Marking...'
              : 'Mark Present (+5 Coins)'}
          </span>
        </button>
      </div>

      <div className="flex items-center justify-between px-1">
        <span className="text-sm font-bold text-[#171310]">{monthLabel}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleShiftMonth(-1)}
            aria-label="Previous month"
            className="p-1.5 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] text-[#5C544B] hover:text-[#171310] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleShiftMonth(1)}
            aria-label="Next month"
            className="p-1.5 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] text-[#5C544B] hover:text-[#171310] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div>
        <div className="grid grid-cols-7 gap-1.5 text-center mb-2">
          {WEEKDAYS.map((w) => (
            <span key={w} className="text-[10px] font-bold uppercase text-[#8E857B]">
              {w}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {calendarCells.map((cell) => {
            if (cell.empty) {
              return <div key={cell.key} className="h-9 sm:h-10" />;
            }
            return (
              <div
                key={cell.iso}
                title={`${cell.iso}${cell.isPresent ? ' · Present' : ''}`}
                className={`h-9 sm:h-10 rounded-xl flex flex-col items-center justify-center text-xs font-bold border transition-all ${
                  cell.isPresent
                    ? 'bg-[#57C76F] text-white border-[#46B35D] shadow-sm'
                    : cell.isToday
                    ? 'bg-[#FFF1E6] text-[#FF6B00] border-[#FF6B00]/50'
                    : 'bg-[#FAF7F2]/75 text-[#5C544B] border-[#EFE9DF]'
                }`}
              >
                <span>{cell.day}</span>
                {cell.isPresent && (
                  <span className="text-[8px] font-extrabold uppercase tracking-wider leading-none mt-0.5">
                    P
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EFE9DF] text-[11px] text-[#6B7280]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#57C76F]" />
            Present
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#FFF1E6] border border-[#FF6B00]/50" />
            Today
          </span>
        </div>
        <span className="font-semibold text-[#9F8566]">
          Every Present day powers your streak!
        </span>
      </div>
    </div>
  );
}

/**
 * Daily Student Tasks Board with real ACE Coin rewards.
 */
export function SchoolDailyTasksBoard({
  dailyTasks = [],
  problemsSolvedToday = 0,
  onOpenAddTask,
}) {
  const completedTasksCount = dailyTasks.filter((t) => t.completed).length;

  return (
    <div className="bg-white rounded-3xl border border-[#E6DFD3] p-6 shadow-card space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#EFE9DF]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#FFF1E6] border border-[#FFD9B3] text-[#FF6B00] flex items-center justify-center shrink-0">
            <ListChecks className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#1C1814]">Daily Tasks &amp; Coins</h3>
            <p className="text-xs text-[#6B7280]">
              {completedTasksCount} of {dailyTasks.length} completed ·{' '}
              <span className="font-bold text-[#171310]">{problemsSolvedToday} solved today</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onOpenAddTask && (
            <button
              type="button"
              onClick={onOpenAddTask}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#EFE9DF] border border-[#DCD2C3] text-xs font-bold text-[#171310] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#FF6B00]" />
              <span>Add Task</span>
            </button>
          )}
          <Link
            to="/dashboard/school-practice"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#171310] hover:bg-[#FF6B00] text-white text-xs font-bold transition-colors"
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>Practice</span>
          </Link>
        </div>
      </div>

      <div className="space-y-3">
        {dailyTasks.map((task) => (
          <motion.div
            key={task.key}
            whileHover={{ y: -1 }}
            className={`p-3.5 rounded-2xl border transition-all ${
              task.completed
                ? 'bg-[#F3FBF3]/85 border-[#57C76F]/35'
                : 'bg-[#FAF7F2]/60 border-[#E6DFD3]'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    task.completed
                      ? 'bg-[#57C76F] text-white'
                      : 'bg-white border border-[#DCD2C3] text-[#8E857B]'
                  }`}
                >
                  {task.completed ? '✓' : '•'}
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#171310] truncate">
                    {task.title}
                  </p>
                  <p className="text-[11px] text-[#6B7280] truncate">{task.description}</p>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${
                  task.completed
                    ? 'bg-[#57C76F]/15 text-[#2E8F43] border-[#57C76F]/30'
                    : 'bg-[#FFF1E6] text-[#FF6B00] border-[#FFD9B3]'
                }`}
              >
                <Coins className="w-3 h-3" />+{task.coins} Coins
              </span>
            </div>

            {task.target > 1 && (
              <div className="mt-2.5 pl-8">
                <div className="flex items-center justify-between text-[10px] font-semibold text-[#7A7168] mb-1">
                  <span>Progress</span>
                  <span>
                    {task.progress} / {task.target}
                  </span>
                </div>
                <ProgressBar
                  value={task.progress}
                  max={task.target}
                  color={task.completed ? '#57C76F' : '#FF6B00'}
                />
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/**
 * Friendly School Home Hub inspired directly by the user's shared playful student UI,
 * crafted strictly in ACE's warm espresso, walnut bronze, cream & orange/green theme.
 */
export function SchoolLearningHubBanner({
  studentName = 'Champ',
  gradeDisplay = 'Class 5',
  subjects = [],
  problemsSolvedToday = 0,
}) {
  const goalProgress = Math.min(10, problemsSolvedToday);
  const pct = Math.round((goalProgress / 10) * 100);

  return (
    <div className="space-y-6">
      {/* Top Row: Subject Icons Strip + Warm ACE Daily Goal Featured Card (Screen 1 reference) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Featured ACE Daily Goal Card (Mirrors Screen 1 "Daily Goal" Banner in ACE palette) */}
        <div className="lg:col-span-5 rounded-3xl bg-gradient-to-br from-[#171310] via-[#3A2B1F] to-[#8C6D46] text-[#FAF7F2] p-6 shadow-studio border border-[#463628] flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-[#FF6B00]/15 blur-2xl pointer-events-none" />
          <div className="flex items-start justify-between gap-4 relative z-10">
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-[#D8B692]">
                {gradeDisplay} · Daily Goal
              </span>
              <h3 className="font-serif text-xl sm:text-2xl font-semibold mt-2 leading-snug">
                Keep it up, {studentName}!
              </h3>
              <p className="text-xs text-[#E5DDD2] mt-1">
                {goalProgress >= 10
                  ? 'All daily goals complete! You are a star learner today!'
                  : `Solve ${10 - goalProgress} more problem${
                      10 - goalProgress === 1 ? '' : 's'
                    } today to unlock the +60 ACE Coin reward.`}
              </p>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FF8A00] to-[#FF6B00] border-2 border-[#FFD166]/60 shadow-lg flex items-center justify-center shrink-0">
              <Star className="w-7 h-7 text-white fill-white" />
            </div>
          </div>

          <div className="mt-5 relative z-10 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[#D8B692]">{goalProgress} / 10 Problems</span>
              <span className="font-mono text-[#57C76F]">{pct}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-black/30 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FF6B00] to-[#57C76F] transition-all duration-500"
                style={{ width: `${Math.max(6, pct)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right: Class-Matched Subject Pill Grid (Mirrors Screen 1 Subject Icons Row) */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E6DFD3] p-6 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#1C1814]">
                Your {gradeDisplay} Subjects
              </h3>
              <p className="text-xs text-[#6B7280]">
                Chapters &amp; questions tailored specifically to your class level.
              </p>
            </div>
            <Link
              to="/dashboard/school-practice"
              className="text-xs font-bold text-[#FF6B00] hover:underline shrink-0"
            >
              See all →
            </Link>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {subjects.slice(0, 8).map((subj) => {
              const vis = getSubjectVisual(subj.subjectKey);
              const Icon = vis.icon;
              return (
                <Link
                  key={subj.subjectKey}
                  to={`/dashboard/school-practice?subject=${subj.subjectKey}`}
                  className="flex flex-col items-center p-2.5 rounded-2xl bg-[#FAF7F2] hover:bg-white border border-[#EAE2D6] hover:border-[#9F8566] hover:shadow-sm transition-all text-center group"
                >
                  <div
                    className={`w-11 h-11 rounded-2xl ${vis.bg} ${vis.text} border ${vis.border} flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform shadow-xs`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-bold text-[#171310] line-clamp-1">
                    {subj.subjectName}
                  </span>
                </Link>
              );
            })}

            <Link
              to="/dashboard/school-practice?mode=games"
              className="flex flex-col items-center p-2.5 rounded-2xl bg-[#171310] hover:bg-[#FF6B00] text-white border border-[#2C241D] transition-all text-center group"
            >
              <div className="w-11 h-11 rounded-2xl bg-white/10 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                <Gamepad2 className="w-5 h-5 text-[#FF8A00] group-hover:text-white" />
              </div>
              <span className="text-[11px] font-bold line-clamp-1">Brain Games</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Row: Continue Learning Chapter Cards & Interactive Game Launch (Screen 1 bottom) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          to="/dashboard/school-practice?mode=games&game=bubble_rush"
          className="p-4 rounded-2xl bg-white border border-[#E6DFD3] hover:border-[#FF6B00]/50 shadow-sm flex items-center justify-between gap-4 group transition-all"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF1E6] border border-[#FFD9B3] flex items-center justify-center text-2xl shrink-0">
              🫧
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF6B00]">
                12s Arcade Challenge
              </span>
              <h4 className="text-sm font-bold text-[#171310] truncate">
                Bubble Number Rush (× / − / +)
              </h4>
              <p className="text-[11px] text-[#6B7280] truncate">
                Tap 3 bubbles in ascending order inside 12 seconds
              </p>
            </div>
          </div>
          <span className="w-9 h-9 rounded-full bg-[#171310] group-hover:bg-[#FF6B00] text-white flex items-center justify-center shrink-0 transition-colors">
            <Play className="w-4 h-4 fill-white ml-0.5" />
          </span>
        </Link>

        <Link
          to="/dashboard/school-practice?mode=games&game=english_arena"
          className="p-4 rounded-2xl bg-white border border-[#E6DFD3] hover:border-[#57C76F]/50 shadow-sm flex items-center justify-between gap-4 group transition-all"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#F3FBF3] border border-[#CBEFD2] flex items-center justify-center text-2xl shrink-0">
              ✍️
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#2E8F43]">
                English &amp; Grammar Games
              </span>
              <h4 className="text-sm font-bold text-[#171310] truncate">
                Sentence Builder &amp; Tense Switch
              </h4>
              <p className="text-[11px] text-[#6B7280] truncate">
                Past, Present tenses &amp; spot correct vs incorrect sentences
              </p>
            </div>
          </div>
          <span className="w-9 h-9 rounded-full bg-[#171310] group-hover:bg-[#57C76F] text-white flex items-center justify-center shrink-0 transition-colors">
            <Play className="w-4 h-4 fill-white ml-0.5" />
          </span>
        </Link>
      </div>
    </div>
  );
}

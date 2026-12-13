import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  CalendarCheck2,
  ClipboardCheck,
  Code2,
  Compass,
  FileText,
  Flame,
  FolderOpen,
  Gamepad2,
  Home,
  Plus,
  RefreshCw,
  Target,
  User as UserIcon,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../../components/common/BrandLogo';
import Avatar from '../../components/common/Avatar';
import { getUnreadCount } from '../../services/notificationService';
import { markSchoolAttendance } from '../../services/schoolService';
import { createGoal } from '../../services/goalService';
import { syncCodingProfiles } from '../../services/codingService';
import { recordActivity } from '../../services/streakService';
import { MobileBottomSheet } from './MobileUI';

const ROOT_TABS = [
  '/dashboard',
  '/dashboard/explore',
  '/dashboard/notifications',
  '/dashboard/profile',
];

function getHeaderTitle(pathname, search, firstName) {
  if (pathname === '/dashboard') return `Hi, ${firstName}`;
  if (pathname.startsWith('/dashboard/explore')) return 'Explore ACE';
  if (pathname.startsWith('/dashboard/notifications')) return 'Notifications';
  if (pathname === '/dashboard/profile') return 'My Profile';
  if (pathname.startsWith('/dashboard/profile/details')) return 'Full Profile';
  if (pathname.startsWith('/dashboard/school-practice')) {
    const mode = new URLSearchParams(search).get('mode');
    if (mode === 'curriculum') return 'Chapters & Syllabus';
    if (mode === 'games') return 'Learning Games';
    if (mode === 'progress') return 'Progress Analytics';
    return 'Daily Practice';
  }
  if (pathname.startsWith('/dashboard/study-plan')) return 'Study Plan';
  if (pathname.startsWith('/dashboard/assessment')) return 'Mock Tests';
  if (pathname.startsWith('/dashboard/discuss')) return 'Discuss';
  if (pathname.startsWith('/dashboard/lists')) return 'Question Lists';
  if (pathname.startsWith('/dashboard/premium')) return 'ACE Premium';
  if (pathname.startsWith('/dashboard/cheatsheets')) return 'Cheatsheets';
  if (pathname.startsWith('/dashboard/coding')) return 'Coding Profiles';
  if (pathname.startsWith('/dashboard/projects')) return 'Projects';
  if (pathname.startsWith('/dashboard/certificates')) return 'Certificates';
  if (pathname.startsWith('/dashboard/achievements')) return 'Achievements';
  if (pathname.startsWith('/dashboard/skills')) return 'Skills Matrix';
  if (pathname.startsWith('/dashboard/resume')) return 'ATS Resume';
  if (pathname.startsWith('/dashboard/portfolio')) return 'Public Portfolio';
  if (pathname.startsWith('/dashboard/internships')) return 'Internships';
  if (pathname.startsWith('/dashboard/placements')) return 'Placements';
  if (pathname.startsWith('/dashboard/goals')) return 'Daily Goals';
  if (pathname.startsWith('/dashboard/notes')) return 'Study Notes';
  if (pathname.startsWith('/dashboard/streak')) return 'Streak & Rewards';
  if (pathname.startsWith('/dashboard/store')) return 'ACE Store';
  if (pathname.startsWith('/dashboard/leaderboard')) return 'Leaderboard';
  if (pathname.startsWith('/dashboard/settings')) return 'Settings';
  return 'ACE';
}

export default function MobileDashboardLayout({
  hasOpenOverlayRef,
  closeOverlaysRef,
  unreadCount: externalUnreadCount,
  onUnreadChange,
}) {
  const { user, loadUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isSchoolStudent = String(user?.studentType || user?.profile?.studentType || '')
    .toLowerCase()
    .includes('school');

  const firstName = String(user?.name || 'Student').trim().split(/\s+/)[0];
  const isRootTab = ROOT_TABS.includes(location.pathname);

  const [actionSheetOpen, setActionSheetOpen] = useState(false);
  const [quickGoalOpen, setQuickGoalOpen] = useState(false);
  const [quickGoalTitle, setQuickGoalTitle] = useState('');
  const [quickGoalCategory, setQuickGoalCategory] = useState(
    isSchoolStudent ? 'Study' : 'Coding'
  );
  const [submittingAction, setSubmittingAction] = useState(false);
  const [internalUnreadCount, setInternalUnreadCount] = useState(0);

  const unreadCount =
    typeof externalUnreadCount === 'number' ? externalUnreadCount : internalUnreadCount;

  useEffect(() => {
    if (hasOpenOverlayRef) {
      hasOpenOverlayRef.current = actionSheetOpen;
    }
    if (closeOverlaysRef) {
      closeOverlaysRef.current = () => {
        setActionSheetOpen(false);
        setQuickGoalOpen(false);
      };
    }
  }, [actionSheetOpen, hasOpenOverlayRef, closeOverlaysRef]);

  useEffect(() => {
    setActionSheetOpen(false);
    setQuickGoalOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    let active = true;
    const syncUnread = () => {
      getUnreadCount()
        .then((res) => {
          const c = res?.data?.count || 0;
          if (active) {
            setInternalUnreadCount(c);
            onUnreadChange?.(c);
          }
        })
        .catch(() => {});
    };

    syncUnread();
    window.addEventListener('ace-notifications-updated', syncUnread);
    return () => {
      active = false;
      window.removeEventListener('ace-notifications-updated', syncUnread);
    };
  }, [location.pathname, onUnreadChange]);

  const handleMarkAttendance = async () => {
    try {
      setSubmittingAction(true);
      const res = await markSchoolAttendance();
      toast.success(res?.data?.message || 'Today marked present!');
      setActionSheetOpen(false);
      await loadUser();
      window.dispatchEvent(new Event('ace-mobile-dashboard-refresh'));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not mark attendance.');
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleSyncCoding = async () => {
    try {
      setSubmittingAction(true);
      await syncCodingProfiles();
      toast.success('Coding telemetry synced!');
      setActionSheetOpen(false);
      window.dispatchEvent(new Event('ace-mobile-dashboard-refresh'));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not sync coding profiles.');
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleRecordStreakPing = async () => {
    try {
      setSubmittingAction(true);
      await recordActivity('Daily Study');
      toast.success('Daily study streak recorded!');
      setActionSheetOpen(false);
      await loadUser();
      window.dispatchEvent(new Event('ace-mobile-dashboard-refresh'));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not record activity.');
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleSaveQuickGoal = async (e) => {
    e.preventDefault();
    if (!quickGoalTitle.trim()) return;
    try {
      setSubmittingAction(true);
      await createGoal({
        title: quickGoalTitle.trim(),
        category: quickGoalCategory,
        type: 'Daily',
        priority: 'Medium',
        status: 'Pending',
      });
      setQuickGoalTitle('');
      setQuickGoalOpen(false);
      setActionSheetOpen(false);
      toast.success('Daily task created!');
      window.dispatchEvent(new Event('ace-mobile-dashboard-refresh'));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add task.');
    } finally {
      setSubmittingAction(false);
    }
  };

  const headerTitle = getHeaderTitle(location.pathname, location.search, firstName);

  const navLinkClass = (active) =>
    `flex flex-col items-center justify-center gap-0.5 min-w-0 px-0.5 py-1 transition-colors ${
      active ? 'text-[#FF6B00]' : 'text-[#6B7280]'
    }`;

  return (
    <div className="ace-mobile-shell min-h-[100dvh] bg-[#FFFDF8] text-[#1B1B1B] flex flex-col">
      {/* Compact Safe-Area App Header */}
      <header
        className="sticky top-0 z-30 bg-[#FFFDF8]/95 backdrop-blur-md border-b border-[#ECE4D7]"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="h-14 px-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {!isRootTab ? (
              <button
                type="button"
                onClick={() => navigate(-1)}
                aria-label="Go back"
                className="w-10 h-10 -ml-1 rounded-full bg-white border border-[#E6DFD3] flex items-center justify-center text-[#1B1B1B] shrink-0 active:scale-95 transition-transform"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <Link to="/dashboard" className="shrink-0">
                <BrandLogo variant="badge" size="sm" />
              </Link>
            )}

            <div className="min-w-0">
              <p className="text-[15px] font-bold text-[#1B1B1B] truncate leading-tight">
                {headerTitle}
              </p>
              <p className="text-[10px] font-semibold text-[#8B8175] truncate">
                {isSchoolStudent ? 'ACE School' : 'ACE Career'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/dashboard/notifications"
              aria-label="Notifications"
              className="relative w-10 h-10 rounded-full bg-white border border-[#E6DFD3] flex items-center justify-center text-[#1B1B1B] active:scale-95 transition-transform"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FF6B00] text-white text-[9px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>

            <Link
              to="/dashboard/profile"
              aria-label="Profile"
              className="rounded-full active:scale-95 transition-transform"
            >
              <Avatar src={user?.avatar} name={user?.name} size="sm" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main
        className="flex-1 w-full max-w-full overflow-x-hidden px-3.5 pt-3.5"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 90px)' }}
      >
        <div key={location.pathname} className="ace-mobile-page-enter">
          <Outlet />
        </div>
      </main>

      {/* Fixed 5-Slot Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#E6DFD3] shadow-[0_-6px_24px_rgba(27,27,27,0.06)]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-5 items-center h-[64px] px-1">
          {/* 1. Home */}
          <NavLink to="/dashboard" end className={() => navLinkClass(location.pathname === '/dashboard')}>
            <Home
              className="w-5 h-5"
              strokeWidth={location.pathname === '/dashboard' ? 2.4 : 1.9}
            />
            <span className="text-[9.5px] min-[375px]:text-[10px] font-bold leading-none truncate max-w-full">
              Home
            </span>
          </NavLink>

          {/* 2. Explore */}
          <NavLink
            to="/dashboard/explore"
            className={() => navLinkClass(location.pathname.startsWith('/dashboard/explore'))}
          >
            <Compass
              className="w-5 h-5"
              strokeWidth={location.pathname.startsWith('/dashboard/explore') ? 2.4 : 1.9}
            />
            <span className="text-[9.5px] min-[375px]:text-[10px] font-bold leading-none truncate max-w-full">
              Explore
            </span>
          </NavLink>

          {/* 3. Central Primary Quick-Action Button */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              aria-label="Quick Actions"
              onClick={() => {
                setQuickGoalOpen(false);
                setActionSheetOpen(true);
              }}
              className="w-12 h-12 -mt-4 rounded-full bg-[#FF6B00] hover:bg-[#E86100] text-white border-[3px] border-[#FFFDF8] shadow-[0_8px_20px_rgba(255,107,0,0.38)] flex items-center justify-center active:scale-95 transition-transform"
            >
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </button>
          </div>

          {/* 4. Notifications */}
          <NavLink
            to="/dashboard/notifications"
            className={() => navLinkClass(location.pathname.startsWith('/dashboard/notifications'))}
          >
            <span className="relative">
              <Bell
                className="w-5 h-5"
                strokeWidth={location.pathname.startsWith('/dashboard/notifications') ? 2.4 : 1.9}
              />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#FF6B00]" />
              )}
            </span>
            <span className="text-[9px] min-[375px]:text-[10px] font-bold leading-none truncate max-w-full">
              Notifications
            </span>
          </NavLink>

          {/* 5. Profile */}
          <NavLink
            to="/dashboard/profile"
            className={() => navLinkClass(location.pathname.startsWith('/dashboard/profile'))}
          >
            <UserIcon
              className="w-5 h-5"
              strokeWidth={location.pathname.startsWith('/dashboard/profile') ? 2.4 : 1.9}
            />
            <span className="text-[9.5px] min-[375px]:text-[10px] font-bold leading-none truncate max-w-full">
              Profile
            </span>
          </NavLink>
        </div>
      </nav>

      {/* Central Real Quick Action Bottom Sheet */}
      <MobileBottomSheet
        isOpen={actionSheetOpen}
        onClose={() => {
          setActionSheetOpen(false);
          setQuickGoalOpen(false);
        }}
        title={quickGoalOpen ? 'Add Daily Task' : 'Quick Actions'}
      >
        {quickGoalOpen ? (
          <form onSubmit={handleSaveQuickGoal} className="space-y-4">
            <div>
              <label htmlFor="quick-goal-title" className="block text-xs font-bold text-[#4A433B] mb-1.5">
                Task Title
              </label>
              <input
                id="quick-goal-title"
                type="text"
                required
                value={quickGoalTitle}
                onChange={(e) => setQuickGoalTitle(e.target.value)}
                placeholder={
                  isSchoolStudent
                    ? 'e.g., Practice 10 chapter questions'
                    : 'e.g., Complete DSA graph problem'
                }
                className="w-full h-12 px-3.5 rounded-xl bg-white border border-[#DFD6C9] text-sm"
              />
            </div>

            <div>
              <label htmlFor="quick-goal-cat" className="block text-xs font-bold text-[#4A433B] mb-1.5">
                Category
              </label>
              <select
                id="quick-goal-cat"
                value={quickGoalCategory}
                onChange={(e) => setQuickGoalCategory(e.target.value)}
                className="w-full h-12 px-3.5 rounded-xl bg-white border border-[#DFD6C9] text-sm"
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

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setQuickGoalOpen(false)}
                className="flex-1 h-12 rounded-full bg-white border border-[#E6DFD3] text-sm font-bold text-[#1B1B1B]"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submittingAction}
                className="flex-[2] h-12 rounded-full bg-[#FF6B00] text-white text-sm font-bold disabled:opacity-60"
              >
                {submittingAction ? 'Saving...' : 'Save Task'}
              </button>
            </div>
          </form>
        ) : isSchoolStudent ? (
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={submittingAction}
              onClick={handleMarkAttendance}
              className="w-full p-3.5 rounded-2xl bg-[#EEFBF1] border border-[#CBEFD2] text-left flex items-center gap-3 active:scale-[0.99] transition-transform"
            >
              <span className="w-10 h-10 rounded-xl bg-white text-[#2E8F43] flex items-center justify-center shrink-0">
                <CalendarCheck2 className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#1B1B1B]">Mark Today Present</p>
                <p className="text-xs text-[#2E8F43]">Log attendance &amp; power your streak</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setQuickGoalOpen(true)}
              className="w-full p-3.5 rounded-2xl bg-white border border-[#EAE2D6] text-left flex items-center gap-3 active:scale-[0.99] transition-transform"
            >
              <span className="w-10 h-10 rounded-xl bg-[#FFF1E6] text-[#FF6B00] flex items-center justify-center shrink-0">
                <Target className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#1B1B1B]">Add Daily Study Task</p>
                <p className="text-xs text-[#6B7280]">Create a goal synced to your account</p>
              </div>
            </button>

            <Link
              to="/dashboard/school-practice?mode=problems"
              onClick={() => setActionSheetOpen(false)}
              className="w-full p-3.5 rounded-2xl bg-white border border-[#EAE2D6] flex items-center gap-3"
            >
              <span className="w-10 h-10 rounded-xl bg-[#1B1B1B] text-[#FF6B00] flex items-center justify-center shrink-0">
                <Code2 className="w-5 h-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#1B1B1B]">Start Daily Practice</p>
                <p className="text-xs text-[#6B7280]">Solve problems from your class bank</p>
              </div>
            </Link>

            <Link
              to="/dashboard/school-practice?mode=games"
              onClick={() => setActionSheetOpen(false)}
              className="w-full p-3.5 rounded-2xl bg-white border border-[#EAE2D6] flex items-center gap-3"
            >
              <span className="w-10 h-10 rounded-xl bg-[#EEFBF1] text-[#2E8F43] flex items-center justify-center shrink-0">
                <Gamepad2 className="w-5 h-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#1B1B1B]">Play Learning Games</p>
                <p className="text-xs text-[#6B7280]">Math rush, science match &amp; puzzles</p>
              </div>
            </Link>

            <Link
              to="/dashboard/assessment"
              onClick={() => setActionSheetOpen(false)}
              className="w-full p-3.5 rounded-2xl bg-white border border-[#EAE2D6] flex items-center gap-3"
            >
              <span className="w-10 h-10 rounded-xl bg-[#FAF3E8] text-[#8A6E4E] flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-5 h-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#1B1B1B]">Take a Mock Test</p>
                <p className="text-xs text-[#6B7280]">Check chapter accuracy &amp; score</p>
              </div>
            </Link>
          </div>
        ) : (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setQuickGoalOpen(true)}
              className="w-full p-3.5 rounded-2xl bg-[#FFF1E6] border border-[#FFD6B8] text-left flex items-center gap-3 active:scale-[0.99] transition-transform"
            >
              <span className="w-10 h-10 rounded-xl bg-white text-[#FF6B00] flex items-center justify-center shrink-0">
                <Target className="w-5 h-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#1B1B1B]">Add Daily Study Goal</p>
                <p className="text-xs text-[#9C4200]">Plan your next coding or course sprint</p>
              </div>
            </button>

            <button
              type="button"
              disabled={submittingAction}
              onClick={handleSyncCoding}
              className="w-full p-3.5 rounded-2xl bg-white border border-[#EAE2D6] text-left flex items-center gap-3 active:scale-[0.99] transition-transform"
            >
              <span className="w-10 h-10 rounded-xl bg-[#1B1B1B] text-[#FF6B00] flex items-center justify-center shrink-0">
                <RefreshCw className={`w-5 h-5 ${submittingAction ? 'animate-spin' : ''}`} />
              </span>
              <div>
                <p className="text-sm font-bold text-[#1B1B1B]">Sync Coding Telemetry</p>
                <p className="text-xs text-[#6B7280]">Refresh LeetCode, GFG &amp; platform stats</p>
              </div>
            </button>

            <button
              type="button"
              disabled={submittingAction}
              onClick={handleRecordStreakPing}
              className="w-full p-3.5 rounded-2xl bg-white border border-[#EAE2D6] text-left flex items-center gap-3 active:scale-[0.99] transition-transform"
            >
              <span className="w-10 h-10 rounded-xl bg-[#EEFBF1] text-[#2E8F43] flex items-center justify-center shrink-0">
                <Flame className="w-5 h-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#1B1B1B]">Check In Daily Streak</p>
                <p className="text-xs text-[#6B7280]">Record today&apos;s learning activity</p>
              </div>
            </button>

            <Link
              to="/dashboard/projects"
              onClick={() => setActionSheetOpen(false)}
              className="w-full p-3.5 rounded-2xl bg-white border border-[#EAE2D6] flex items-center gap-3"
            >
              <span className="w-10 h-10 rounded-xl bg-[#FAF3E8] text-[#8A6E4E] flex items-center justify-center shrink-0">
                <FolderOpen className="w-5 h-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#1B1B1B]">Add Project</p>
                <p className="text-xs text-[#6B7280]">Publish project links to your portfolio</p>
              </div>
            </Link>

            <Link
              to="/dashboard/resume"
              onClick={() => setActionSheetOpen(false)}
              className="w-full p-3.5 rounded-2xl bg-white border border-[#EAE2D6] flex items-center gap-3"
            >
              <span className="w-10 h-10 rounded-xl bg-[#EFEAE2] text-[#1B1B1B] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#1B1B1B]">Open ATS Resume</p>
                <p className="text-xs text-[#6B7280]">Export or edit your verified resume</p>
              </div>
            </Link>
          </div>
        )}
      </MobileBottomSheet>
    </div>
  );
}

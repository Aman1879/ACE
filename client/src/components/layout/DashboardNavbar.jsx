import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu,
  Bell,
  Flame,
  Coins,
  CheckCheck,
  ExternalLink,
  User as UserIcon,
  Settings,
  LogOut,
  Search,
  Star,
  Command,
  Code2,
  FolderOpen,
  Award,
  Trophy,
  ShoppingBag,
  FileText,
  Target,
  Briefcase,
  BarChart2,
  StickyNote,
  ArrowRight,
  Sparkles,
  Crown,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isAdminRole } from '../../utils/adminAuth';
import Avatar from '../common/Avatar';
import {
  getNotifications,
  markRead,
  markAllRead,
  getUnreadCount,
} from '../../services/notificationService';
import { formatRelativeTime } from '../../utils/formatters';
import { EASE_PREMIUM } from '../common/MotionPrimitives';

const QUICK_ROUTES = [
  { label: 'Overview Dashboard', path: '/dashboard', category: 'Core', icon: Star },
  { label: 'Practice & Brain Games', path: '/dashboard/school-practice', category: 'School Space', icon: Sparkles },
  { label: 'Coding Tracker & LeetCode Sync', path: '/dashboard/coding', category: 'Telemetry', icon: Code2, schoolHidden: true },
  { label: 'My Profile & Badges', path: '/dashboard/profile', category: 'Identity', icon: UserIcon },
  { label: 'Projects Showcase', path: '/dashboard/projects', category: 'Academic', icon: FolderOpen },
  { label: 'Certificates Vault', path: '/dashboard/certificates', category: 'Credentials', icon: Award },
  { label: 'Achievements & Honors', path: '/dashboard/achievements', category: 'Badges', icon: Trophy },
  { label: 'Streak & Rewards Center', path: '/dashboard/streak', category: 'Gamification', icon: Flame },
  { label: 'ACE Coin Store', path: '/dashboard/store', category: 'Rewards', icon: ShoppingBag },
  { label: 'ATS Resume Builder', path: '/dashboard/resume', category: 'Career', icon: FileText, schoolHidden: true },
  { label: 'Daily Study & Goals', path: '/dashboard/goals', category: 'Productivity', icon: Target },
  { label: 'Internships Tracker', path: '/dashboard/internships', category: 'Career', icon: Briefcase, schoolHidden: true },
  { label: 'Placement Pipeline', path: '/dashboard/placements', category: 'Career', icon: Briefcase, schoolHidden: true },
  { label: 'Student Leaderboard', path: '/dashboard/leaderboard', category: 'Community', icon: BarChart2 },
  { label: 'Study & Prep Notes', path: '/dashboard/notes', category: 'Study', icon: StickyNote },
  { label: 'Account Settings', path: '/dashboard/settings', category: 'System', icon: Settings },
];

export default function DashboardNavbar({ onMobileToggle, collapsed }) {
  const { user, logout } = useAuth();
  const isSchoolStudent = String(user?.studentType || user?.profile?.studentType || '')
    .toLowerCase()
    .includes('school');
  const navigate = useNavigate();

  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showCommandModal, setShowCommandModal] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const commandInputRef = useRef(null);

  useEffect(() => {
    fetchUnread();
    const onFocus = () => fetchUnread();
    window.addEventListener('focus', onFocus);
    const interval = setInterval(fetchUnread, 60000);
    return () => {
      window.removeEventListener('focus', onFocus);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandModal((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setShowCommandModal(false);
        setShowNotifDropdown(false);
        setShowUserDropdown(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (showCommandModal) {
      setTimeout(() => commandInputRef.current?.focus(), 60);
    } else {
      setCommandQuery('');
    }
  }, [showCommandModal]);

  const fetchUnread = async () => {
    try {
      const res = await getUnreadCount();
      setUnreadCount(res.data.count || 0);
    } catch {
      // ignore
    }
  };

  const handleOpenNotif = async () => {
    const next = !showNotifDropdown;
    setShowNotifDropdown(next);
    setShowUserDropdown(false);
    if (next) {
      try {
        const res = await getNotifications({ limit: 6 });
        const notifs = Array.isArray(res.data?.data)
          ? res.data.data
          : Array.isArray(res.data)
          ? res.data
          : [];
        setNotifications(notifs);
      } catch {
        // ignore
      }
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllRead();
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // ignore
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      try {
        await markRead(notif._id);
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // ignore
      }
    }
    const target = notif.deepLink || notif.data?.deepLink;
    setShowNotifDropdown(false);
    if (target && target.startsWith('/')) {
      navigate(target);
    } else {
      navigate('/dashboard/notifications');
    }
  };

  const filteredCommands = QUICK_ROUTES.filter((r) => {
    if (isSchoolStudent && r.schoolHidden) return false;
    return (
      r.label.toLowerCase().includes(commandQuery.toLowerCase()) ||
      r.category.toLowerCase().includes(commandQuery.toLowerCase())
    );
  });

  return (
    <>
      <header
        className={`fixed top-0 right-0 z-30 h-16 bg-[#FAF7F2]/90 backdrop-blur-xl border-b border-[#E6DFD3] flex items-center justify-between px-4 sm:px-6 transition-all duration-300 ${
          collapsed ? 'left-0 md:left-20' : 'left-0 md:left-64'
        }`}
      >
        {/* Left: Mobile Toggle & Interactive Quick Command Search */}
        <div className="flex items-center gap-3 flex-1 max-w-md">
          <button
            onClick={onMobileToggle}
            className="md:hidden p-2 rounded-xl text-[#1C1814] hover:bg-[#EFEAE2] transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setShowCommandModal(true)}
            className="hidden sm:flex items-center justify-between w-full h-9 px-3.5 bg-white hover:bg-[#FFFDF9] border border-[#E6DFD3] hover:border-[#9F8566]/70 rounded-xl text-xs text-[#645D54] transition-all shadow-sm group"
          >
            <span className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-[#9B9388] group-hover:text-[#9F8566] transition-colors" />
              <span>
                {isSchoolStudent
                  ? 'Quick jump to goals, achievements, notes, store...'
                  : 'Quick jump to coding, projects, store...'}
              </span>
            </span>
            <kbd className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#FAF7F2] border border-[#E2DBD0] font-mono text-[10px] font-semibold text-[#645D54]">
              <Command className="w-2.5 h-2.5" />K
            </kbd>
          </button>
        </div>

        {/* Right: Gamification Badges, Notifications, Avatar */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Streak Pill */}
          <Link
            to="/dashboard/streak"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFF1E6] border border-[#FFD9B3] text-xs font-bold text-[#FF6B00] hover:scale-105 transition-transform shadow-sm"
            title="Daily Streak"
          >
            <Flame className="w-3.5 h-3.5 fill-[#FF6B00]" />
            <span className="font-mono">
              {user?.streak !== undefined ? user.streak : 1}d
            </span>
            <span className="hidden xl:inline">Streak</span>
          </Link>

          {/* ACE Coin Balance Pill */}
          <Link
            to="/dashboard/store"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#171310] border border-[#2F271F] text-xs font-bold text-[#E1B683] hover:scale-105 transition-transform shadow-sm"
            title="ACE Coin Balance"
          >
            <Coins className="w-3.5 h-3.5 text-[#D8B692]" />
            <span className="font-mono">
              {(user?.tokenBalance !== undefined ? user.tokenBalance : 50).toLocaleString()}
            </span>
            <span className="text-[10px] text-[#C8C0B6] font-semibold">ACE Coins</span>
          </Link>

          {/* ACE Premium Pill (Matches Reference Top-Right Pill in ACE Theme) */}
          {isSchoolStudent && (
            <Link
              to="/dashboard/premium"
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold transition-all shadow-sm ${
                user?.subscription?.status === 'active'
                  ? 'bg-gradient-to-r from-[#FF6B00] to-[#FFA116] text-white'
                  : 'bg-[#FFF5E8] border border-[#E1B683] text-[#C84B00] hover:bg-[#FFEAD2]'
              }`}
              title="ACE Premium & Cheatsheets"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>
                {user?.subscription?.status === 'active'
                  ? `Premium (${user?.subscription?.plan || 'Pro'})`
                  : 'Premium'}
              </span>
            </Link>
          )}

          {/* Level Badge Pill */}
          <Link
            to="/dashboard/streak"
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3FBF3] border border-[#D4F0DA] text-xs font-bold text-[#359449] hover:scale-105 transition-transform shadow-sm"
            title="XP Level"
          >
            <Star className="w-3.5 h-3.5 fill-[#57C76F]" />
            <span className="font-mono">
              Lvl {user?.level || 1} · {(user?.xp !== undefined ? user.xp : 100).toLocaleString()} XP
            </span>
          </Link>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              onClick={handleOpenNotif}
              className="relative p-2 rounded-xl text-[#6B7280] hover:text-[#1B1B1B] hover:bg-gray-100 transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-3.5 h-3.5 bg-[#FF6B00] text-white text-[9px] font-bold rounded-full flex items-center justify-center animate-pulse">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {showNotifDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.2, ease: EASE_PREMIUM }}
                  className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#FFFEFC] rounded-2xl shadow-2xl border border-[#E6DFD3] p-4 z-50"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-[#E6DFD3] mb-3">
                    <h4 className="font-serif text-base font-semibold text-[#1C1814]">Notifications</h4>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="text-xs font-semibold text-[#359449] hover:underline flex items-center gap-1"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-center text-[#645D54] py-6">
                        You're all caught up!
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n._id}
                          onClick={() => handleNotificationClick(n)}
                          className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                            n.isRead
                              ? 'bg-white border-[#E6DFD3] opacity-75'
                              : 'bg-[#FAF3E8] border-[#DFC7A7]'
                          }`}
                        >
                          <div className="flex justify-between items-start mb-1">
                            <span className="font-bold text-[#1B1B1B]">{n.title}</span>
                            <span className="text-[10px] text-[#6B7280]">
                              {formatRelativeTime(n.createdAt)}
                            </span>
                          </div>
                          <p className="text-[#6B7280] leading-snug">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="pt-3 mt-2 border-t border-[#E6DFD3] text-center">
                    <Link
                      to="/dashboard/notifications"
                      onClick={() => setShowNotifDropdown(false)}
                      className="text-xs font-bold text-[#FF6B00] hover:underline"
                    >
                      Open Notification Centre →
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* User Pill */}
          <div className="relative">
            <button
              onClick={() => {
                setShowUserDropdown(!showUserDropdown);
                setShowNotifDropdown(false);
              }}
              className="flex items-center gap-2 p-1 pl-2 rounded-full border border-[#E6DFD3] bg-white hover:border-[#9F8566] transition-all text-left shadow-sm"
            >
              <div className="hidden lg:block pr-1">
                <p className="text-[11px] font-bold text-[#1C1814] leading-tight">
                  {user?.name || 'Student'}{' '}
                  <span className="text-[10px] font-semibold text-[#9F8566]">
                    (
                    {isAdminRole(user?.role)
                      ? user?.role === 'super_admin'
                        ? 'Super Admin'
                        : 'Admin'
                      : 'Student'}
                    )
                  </span>
                </p>
                <p className="text-[9px] text-[#645D54] leading-none">
                  {isSchoolStudent
                    ? `${
                        user?.profile?.grade
                          ? String(user.profile.grade).toLowerCase().includes('class')
                            ? user.profile.grade
                            : `Class ${user.profile.grade}`
                          : 'School Student'
                      } · ${user?.profile?.college || user?.college || 'School Track'}`
                    : user?.college || user?.profile?.college || 'Collegiate Track'}
                </p>
              </div>
              <Avatar
                src={user?.profile?.avatar || user?.avatar}
                name={user?.name || 'Student'}
                size="sm"
              />
            </button>

            <AnimatePresence>
              {showUserDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.2, ease: EASE_PREMIUM }}
                  className="absolute right-0 mt-2 w-56 bg-[#FFFEFC] rounded-2xl shadow-2xl border border-[#E6DFD3] py-2 z-50"
                >
                  <div className="px-4 py-2.5 border-b border-[#E6DFD3] mb-1">
                    <p className="text-xs font-extrabold text-[#1C1814] truncate">{user?.name}</p>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-[11px] font-mono text-[#645D54] truncate">
                        @{user?.username || 'student'}
                      </p>
                      {user?.aceId && (
                        <span className="text-[10px] font-mono font-bold text-[#FF6B00] bg-orange-50 px-1.5 py-0.5 rounded border border-orange-200">
                          {user.aceId}
                        </span>
                      )}
                    </div>
                  </div>

                  <Link
                    to="/dashboard/profile"
                    onClick={() => setShowUserDropdown(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#1C1814] hover:bg-[#FAF3E8] hover:text-[#785F42] transition-colors"
                  >
                    <UserIcon className="w-4 h-4" />
                    {isSchoolStudent ? 'My School Profile' : 'My Profile'}
                  </Link>

                  <Link
                    to={`/u/${user?.username || 'aman-kumar'}`}
                    target="_blank"
                    onClick={() => setShowUserDropdown(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#1B1B1B] hover:bg-[#F3FBF3] hover:text-[#57C76F] transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                    {isSchoolStudent ? 'Student Showcase' : 'Public Portfolio'}
                  </Link>

                  <Link
                    to="/dashboard/settings"
                    onClick={() => setShowUserDropdown(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#1B1B1B] hover:bg-gray-100 transition-colors"
                  >
                    <Settings className="w-4 h-4" />
                    Settings
                  </Link>

                  <div className="border-t border-[#EAEAEA] my-1" />

                  <button
                    onClick={() => {
                      setShowUserDropdown(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-red-500 hover:bg-red-50 transition-colors text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* ─── Command Palette Quick Search Modal (Ctrl+K) ─────────────────────── */}
      <AnimatePresence>
        {showCommandModal && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-[#14100D]/65 backdrop-blur-sm"
              onClick={() => setShowCommandModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -8 }}
              transition={{ duration: 0.2, ease: EASE_PREMIUM }}
              className="relative w-full max-w-lg bg-[#FFFEFC] rounded-2xl shadow-2xl border border-[#E6DFD3] overflow-hidden z-10"
            >
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E6DFD3]">
                <Search className="w-4 h-4 text-[#9F8566]" />
                <input
                  ref={commandInputRef}
                  type="text"
                  value={commandQuery}
                  onChange={(e) => setCommandQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && filteredCommands.length > 0) {
                      navigate(filteredCommands[0].path);
                      setShowCommandModal(false);
                    }
                  }}
                  placeholder="Jump to module (e.g. Coding, Store, Profile, Badges)..."
                  className="flex-1 text-sm text-[#1B1B1B] placeholder-gray-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowCommandModal(false)}
                  className="p-1 rounded-lg hover:bg-gray-100 text-gray-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-72 overflow-y-auto p-2 space-y-1">
                {filteredCommands.length === 0 ? (
                  <p className="text-xs text-center text-gray-400 py-8">No matching module found.</p>
                ) : (
                  filteredCommands.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.path}
                        type="button"
                        onClick={() => {
                          navigate(item.path);
                          setShowCommandModal(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#FAF3E8] text-left group transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[#FAF7F2] border border-[#E6DFD3] group-hover:bg-white text-[#645D54] group-hover:text-[#9F8566] flex items-center justify-center transition-colors">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-[#1C1814]">{item.label}</p>
                            <p className="text-[10px] font-mono text-[#8B8175]">{item.category}</p>
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#C8BEB0] group-hover:text-[#9F8566] transition-colors" />
                      </button>
                    );
                  })
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

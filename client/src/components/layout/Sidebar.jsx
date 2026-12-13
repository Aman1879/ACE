import React, { useCallback, useEffect, useState } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Bell,
  User,
  FolderOpen,
  Award,
  Trophy,
  Code2,
  Zap,
  FileText,
  Globe,
  Briefcase,
  Target,
  CheckSquare,
  Flame,
  ShoppingBag,
  BarChart2,
  StickyNote,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  MessageSquare,
  BookOpen,
  Crown,
  ListChecks,
  Lock,
  Plus,
  Star,
  Bookmark,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Shield,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { isAdminRole } from '../../utils/adminAuth';
import { createMySchoolList, getMySchoolLists } from '../../services/schoolService';
import BrandLogo from '../common/BrandLogo';

export default function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showMoreSchoolNav, setShowMoreSchoolNav] = useState(false);
  const [myLists, setMyLists] = useState([]);
  const [showNewListInput, setShowNewListInput] = useState(false);
  const [newListTitle, setNewListTitle] = useState('');
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const practiceModeParam = searchParams.get('mode') || 'problems';
  const isSchoolStudent = String(user?.studentType || user?.profile?.studentType || '')
    .toLowerCase()
    .includes('school');
  const isPremiumActive = user?.subscription?.status === 'active';

  const loadSidebarLists = useCallback(async () => {
    if (!isSchoolStudent) return;
    try {
      const res = await getMySchoolLists();
      setMyLists(res?.data?.data?.lists || []);
    } catch {
      // non-blocking
    }
  }, [isSchoolStudent]);

  useEffect(() => {
    loadSidebarLists();
    const handler = () => loadSidebarLists();
    window.addEventListener('ace-lists-updated', handler);
    return () => window.removeEventListener('ace-lists-updated', handler);
  }, [loadSidebarLists]);

  const handleQuickCreateList = async (e) => {
    e.preventDefault();
    if (!newListTitle.trim()) return;
    try {
      const res = await createMySchoolList({ title: newListTitle.trim(), isPrivate: true });
      const created = res?.data?.data;
      setNewListTitle('');
      setShowNewListInput(false);
      toast.success(`List "${created?.title || 'Custom'}" created!`);
      loadSidebarLists();
      if (created?.slug) navigate(`/dashboard/lists/${created.slug}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create list');
    }
  };
  const schoolGrade = user?.profile?.grade || user?.grade || 'Class 3';
  const schoolBoard = user?.profile?.board || user?.board || 'CBSE';
  const formattedGrade = String(schoolGrade).toLowerCase().includes('class')
    ? schoolGrade
    : `Class ${schoolGrade}`;

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#120E0B]/60 backdrop-blur-sm md:hidden"
          onClick={onMobileClose}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 bg-[#16120F] border-r border-[#2B231C] text-[#E5DFD6] flex flex-col transition-all duration-300 ease-in-out md:translate-x-0 overflow-hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'w-20' : 'w-64'}`}
      >
        {/* Subtle Warm Architectural Amber Ambient Light at Top */}
        <div
          className="absolute -top-12 left-1/2 -translate-x-1/2 w-56 h-40 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 65% 65% at 50% 20%, rgba(216, 182, 146, 0.14) 0%, transparent 75%)',
          }}
        />

        {/* Header & Logo */}
        <div className="relative z-10 h-16 flex items-center justify-between px-4 border-b border-white/10">
          <Link to="/dashboard" className="flex items-center gap-3 overflow-hidden group">
            <BrandLogo size="md" className="group-hover:scale-105 transition-transform" />
            {!collapsed && (
              <div>
                <span className="font-serif font-semibold text-lg text-[#F7F4EE] tracking-wide block leading-none">
                  ACE
                </span>
                <span className="text-[9px] font-mono font-semibold text-[#D8B692] tracking-wider uppercase block mt-1">
                  {isSchoolStudent ? 'School Workspace' : 'Studio Workspace'}
                </span>
              </div>
            )}
          </Link>

          <button
            onClick={onToggle}
            className="hidden md:flex p-1.5 rounded-lg text-[#A89E92] hover:text-white hover:bg-white/10 transition-colors"
            title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Student Verified Status Pill */}
        {!collapsed && (
          <div className="relative z-10 px-3.5 py-2.5 mx-3 mt-3 bg-white/[0.04] rounded-xl border border-[#57C76F]/25 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-1.5 text-[#D8EEDB] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-[#57C76F]" />
              <span>Atlas Live Sync</span>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[#57C76F]/20 border border-[#57C76F]/40 text-[#57C76F] text-[9px] font-bold">
              Active
            </span>
          </div>
        )}

        {/* Navigation Section Groups */}
        <div className="relative z-10 flex-1 overflow-y-auto px-3 py-3 space-y-4 hide-scrollbar">
          {isSchoolStudent ? (
            <>
              {/* Top 5 Primary School Options + More Toggle (Matching Reference Sidebar) */}
              <div className="space-y-0.5">
                <NavLink
                  to="/dashboard/school-practice?mode=problems"
                  onClick={onMobileClose}
                  className={() =>
                    `sidebar-link ${
                      location.pathname === '/dashboard/school-practice' &&
                      (practiceModeParam === 'problems' || !searchParams.get('mode'))
                        ? 'sidebar-link-active'
                        : ''
                    }`
                  }
                >
                  <Target className="w-4 h-4 flex-shrink-0" />
                  {!collapsed && <span>Problems</span>}
                </NavLink>

                <NavLink
                  to="/dashboard/study-plan"
                  onClick={onMobileClose}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                >
                  <BookOpen className="w-4 h-4 flex-shrink-0" />
                  {!collapsed && <span>Study Plan</span>}
                </NavLink>

                <NavLink
                  to="/dashboard/assessment"
                  onClick={onMobileClose}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                >
                  <ClipboardCheck className="w-4 h-4 flex-shrink-0" />
                  {!collapsed && <span>Assessment</span>}
                </NavLink>

                <NavLink
                  to="/dashboard/school-practice?mode=games"
                  onClick={onMobileClose}
                  className={() =>
                    `sidebar-link ${
                      location.pathname === '/dashboard/school-practice' &&
                      practiceModeParam === 'games'
                        ? 'sidebar-link-active'
                        : ''
                    }`
                  }
                >
                  <Sparkles className="w-4 h-4 flex-shrink-0" />
                  {!collapsed && <span>Games</span>}
                </NavLink>

                <NavLink
                  to="/dashboard/discuss"
                  onClick={onMobileClose}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                >
                  <MessageSquare className="w-4 h-4 flex-shrink-0" />
                  {!collapsed && <span>Discuss</span>}
                </NavLink>
              </div>

              {/* More / Collapse Toggle */}
              <div className="pt-1 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowMoreSchoolNav((prev) => !prev)}
                  className={`sidebar-link w-full text-left text-[#C4BCB2] hover:text-white cursor-pointer ${
                    collapsed ? 'justify-center' : ''
                  }`}
                >
                  {showMoreSchoolNav ? (
                    <ChevronUp className="w-4 h-4 flex-shrink-0 text-[#D8B692]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 flex-shrink-0 text-[#D8B692]" />
                  )}
                  {!collapsed && <span>{showMoreSchoolNav ? 'Collapse' : 'More'}</span>}
                </button>
              </div>

              {/* Expanded School Workspace Options after clicking More */}
              {showMoreSchoolNav && (
                <div className="space-y-4 pt-1">
                  <div>
                    {!collapsed && (
                      <span className="px-3 text-[10px] font-mono font-bold tracking-widest text-[#8B8175] uppercase block mb-1.5">
                        My School Space
                      </span>
                    )}
                    <div className="space-y-0.5">
                      <NavLink
                        to="/dashboard"
                        end
                        onClick={onMobileClose}
                        className={({ isActive }) =>
                          `sidebar-link ${isActive ? '!bg-[#9F8566] !text-[#FBF9F5] !font-semibold shadow-sm' : ''}`
                        }
                      >
                        <LayoutDashboard className="w-4 h-4 flex-shrink-0" />
                        {!collapsed && <span>Overview</span>}
                      </NavLink>
                      <NavLink
                        to="/dashboard/school-practice?mode=curriculum"
                        onClick={onMobileClose}
                        className={() =>
                          `sidebar-link ${
                            location.pathname === '/dashboard/school-practice' &&
                            practiceModeParam === 'curriculum'
                              ? 'sidebar-link-active'
                              : ''
                          }`
                        }
                      >
                        <FileText className="w-4 h-4 flex-shrink-0" />
                        {!collapsed && <span>Chapters &amp; Syllabus</span>}
                      </NavLink>
                      <NavLink
                        to="/dashboard/profile"
                        onClick={onMobileClose}
                        className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                      >
                        <User className="w-4 h-4 flex-shrink-0" />
                        {!collapsed && <span>My School Profile</span>}
                      </NavLink>
                      <NavLink
                        to="/dashboard/achievements"
                        onClick={onMobileClose}
                        className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                      >
                        <Trophy className="w-4 h-4 flex-shrink-0" />
                        {!collapsed && <span>Achievements &amp; Medals</span>}
                      </NavLink>
                      <NavLink
                        to="/dashboard/certificates"
                        onClick={onMobileClose}
                        className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                      >
                        <Award className="w-4 h-4 flex-shrink-0" />
                        {!collapsed && <span>Certificates</span>}
                      </NavLink>
                      <NavLink
                        to="/dashboard/projects"
                        onClick={onMobileClose}
                        className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                      >
                        <FolderOpen className="w-4 h-4 flex-shrink-0" />
                        {!collapsed && <span>School Projects</span>}
                      </NavLink>
                    </div>
                  </div>

                  <div>
                    {!collapsed && (
                      <span className="px-3 text-[10px] font-mono font-bold tracking-widest text-[#8B8175] uppercase block mb-1.5">
                        Study &amp; Habits
                      </span>
                    )}
                    <div className="space-y-0.5">
                      <NavLink
                        to="/dashboard/goals"
                        onClick={onMobileClose}
                        className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                      >
                        <CheckSquare className="w-4 h-4 flex-shrink-0" />
                        {!collapsed && <span>Daily Study Goals</span>}
                      </NavLink>
                      <NavLink
                        to="/dashboard/notes"
                        onClick={onMobileClose}
                        className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                      >
                        <StickyNote className="w-4 h-4 flex-shrink-0" />
                        {!collapsed && <span>Subject Notes</span>}
                      </NavLink>
                      <NavLink
                        to="/dashboard/streak"
                        onClick={onMobileClose}
                        className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                      >
                        <Flame className="w-4 h-4 flex-shrink-0" />
                        {!collapsed && <span>Streak &amp; Rewards</span>}
                      </NavLink>
                      <NavLink
                        to="/dashboard/store"
                        onClick={onMobileClose}
                        className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                      >
                        <ShoppingBag className="w-4 h-4 flex-shrink-0" />
                        {!collapsed && <span>ACE Store</span>}
                      </NavLink>
                      <NavLink
                        to="/dashboard/leaderboard"
                        onClick={onMobileClose}
                        className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                      >
                        <BarChart2 className="w-4 h-4 flex-shrink-0" />
                        {!collapsed && <span>Leaderboard</span>}
                      </NavLink>
                      <NavLink
                        to="/dashboard/school-practice?mode=progress"
                        onClick={onMobileClose}
                        className={() =>
                          `sidebar-link ${
                            location.pathname === '/dashboard/school-practice' &&
                            practiceModeParam === 'progress'
                              ? 'sidebar-link-active'
                              : ''
                          }`
                        }
                      >
                        <TrendingUp className="w-4 h-4 flex-shrink-0" />
                        {!collapsed && <span>Analytics &amp; Progress</span>}
                      </NavLink>
                    </div>
                  </div>
                </div>
              )}

              {/* My Lists Section (Mirrors Screenshot: Favorite + Best Questions + Add New) */}
              <div className="pt-2 border-t border-white/10">
                {!collapsed && (
                  <div className="px-3 flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-bold text-[#A89E92]">My Lists</span>
                    <button
                      type="button"
                      onClick={() => setShowNewListInput((v) => !v)}
                      title="Create new list"
                      className="p-0.5 rounded hover:bg-white/10 text-[#C4BCB2] hover:text-white cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {!collapsed && showNewListInput && (
                  <form onSubmit={handleQuickCreateList} className="px-2 mb-2 flex gap-1">
                    <input
                      type="text"
                      value={newListTitle}
                      onChange={(e) => setNewListTitle(e.target.value)}
                      placeholder="New list name..."
                      className="w-full px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-[11px] text-white placeholder-[#8B8175] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="px-2 py-1 rounded-lg bg-[#FF6B00] text-white text-[10px] font-bold cursor-pointer"
                    >
                      Add
                    </button>
                  </form>
                )}

                <div className="space-y-0.5">
                  {(myLists.length > 0
                    ? myLists
                    : [
                        { slug: 'favorite', title: 'Favorite', iconType: 'star', isPrivate: true },
                        { slug: 'best-questions', title: 'Best Questions', iconType: 'list', isPrivate: false },
                      ]
                  ).map((lst) => (
                    <NavLink
                      key={lst.slug || lst._id}
                      to={`/dashboard/lists/${lst.slug || lst._id}`}
                      onClick={onMobileClose}
                      className={({ isActive }) =>
                        `sidebar-link justify-between ${isActive ? 'sidebar-link-active' : ''}`
                      }
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {lst.iconType === 'star' ? (
                          <Star className="w-4 h-4 flex-shrink-0 text-[#FFA116] fill-[#FFA116]" />
                        ) : lst.iconType === 'list' ? (
                          <ListChecks className="w-4 h-4 flex-shrink-0 text-[#D8B692]" />
                        ) : (
                          <Bookmark className="w-4 h-4 flex-shrink-0 text-[#9F8566]" />
                        )}
                        {!collapsed && <span className="truncate">{lst.title}</span>}
                      </span>
                      {!collapsed &&
                        (lst.isPrivate ? (
                          <Lock className="w-3 h-3 text-[#8B8175] shrink-0" />
                        ) : (
                          <Globe className="w-3 h-3 text-[#8B8175] shrink-0" />
                        ))}
                    </NavLink>
                  ))}
                </div>
              </div>

              {/* Cheatsheets (Unlocked upon subscription) & Premium */}
              <div className="pt-2 border-t border-white/10 space-y-0.5">
                <NavLink
                  to="/dashboard/cheatsheets"
                  onClick={onMobileClose}
                  className={({ isActive }) =>
                    `sidebar-link justify-between ${isActive ? 'sidebar-link-active' : ''}`
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <FileText className="w-4 h-4 flex-shrink-0 text-[#D8B692]" />
                    {!collapsed && <span>Cheatsheets</span>}
                  </span>
                  {!collapsed && !isPremiumActive && (
                    <Lock className="w-3 h-3 text-[#FFA116] shrink-0" />
                  )}
                </NavLink>

                <NavLink
                  to="/dashboard/premium"
                  onClick={onMobileClose}
                  className={({ isActive }) =>
                    `sidebar-link justify-between text-[#FFA116] hover:text-[#FFB74D] ${
                      isActive ? 'sidebar-link-active' : ''
                    }`
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <Crown className="w-4 h-4 flex-shrink-0 text-[#FFA116]" />
                    {!collapsed && <span className="font-bold">Premium</span>}
                  </span>
                  {!collapsed && isPremiumActive && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#57C76F]/20 text-[#57C76F] font-extrabold">
                      PRO
                    </span>
                  )}
                </NavLink>
              </div>
            </>
          ) : (
            <>
              {/* Group 1: CORE TRACKS */}
              <div>
                {!collapsed && (
                  <span className="px-3 text-[10px] font-mono font-bold tracking-widest text-[#8B8175] uppercase block mb-1.5">
                    Core Tracks
                  </span>
                )}
                <div className="space-y-0.5">
                  <NavLink
                    to="/dashboard"
                    end
                    onClick={onMobileClose}
                    className={({ isActive }) =>
                      `sidebar-link ${isActive ? '!bg-[#9F8566] !text-[#FBF9F5] !font-semibold shadow-sm' : ''}`
                    }
                  >
                    <LayoutDashboard className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span>Overview</span>}
                  </NavLink>
                  <NavLink
                    to="/dashboard/profile"
                    onClick={onMobileClose}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  >
                    <User className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span>My Profile</span>}
                  </NavLink>
                  <NavLink
                    to="/dashboard/projects"
                    onClick={onMobileClose}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  >
                    <FolderOpen className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span>Projects</span>}
                  </NavLink>
                  <NavLink
                    to="/dashboard/certificates"
                    onClick={onMobileClose}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  >
                    <Award className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span>Certificates</span>}
                  </NavLink>
                  <NavLink
                    to="/dashboard/achievements"
                    onClick={onMobileClose}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  >
                    <Trophy className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span>Achievements</span>}
                  </NavLink>
                </div>
              </div>

              {/* Group 2: ENGINEERING & SKILLS */}
              <div>
                {!collapsed && (
                  <span className="px-3 text-[10px] font-mono font-bold tracking-widest text-[#8B8175] uppercase block mb-1.5">
                    Engineering &amp; Code
                  </span>
                )}
                <div className="space-y-0.5">
                  <NavLink
                    to="/dashboard/coding"
                    onClick={onMobileClose}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  >
                    <Code2 className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && (
                      <div className="flex items-center justify-between flex-1">
                        <span>Coding Tracker</span>
                        <span className="w-1.5 h-1.5 rounded-full bg-[#57C76F]" />
                      </div>
                    )}
                  </NavLink>
                  <NavLink
                    to="/dashboard/skills"
                    onClick={onMobileClose}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  >
                    <Zap className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span>Skills Matrix</span>}
                  </NavLink>
                  <NavLink
                    to="/dashboard/resume"
                    onClick={onMobileClose}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  >
                    <FileText className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span>Resume Builder</span>}
                  </NavLink>
                  <NavLink
                    to="/dashboard/portfolio"
                    onClick={onMobileClose}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  >
                    <Globe className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && (
                      <div className="flex items-center justify-between flex-1">
                        <span>Portfolio</span>
                        <span className="text-[9px] font-mono font-bold text-[#E1B683] bg-[#9F8566]/20 border border-[#9F8566]/35 px-1.5 py-0.5 rounded">
                          Live
                        </span>
                      </div>
                    )}
                  </NavLink>
                </div>
              </div>

              {/* Group 3: CAREER & GROWTH */}
              <div>
                {!collapsed && (
                  <span className="px-3 text-[10px] font-mono font-bold tracking-widest text-[#8B8175] uppercase block mb-1.5">
                    Career &amp; Growth
                  </span>
                )}
                <div className="space-y-0.5">
                  <NavLink
                    to="/dashboard/internships"
                    onClick={onMobileClose}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  >
                    <Briefcase className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span>Internships</span>}
                  </NavLink>
                  <NavLink
                    to="/dashboard/placements"
                    onClick={onMobileClose}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  >
                    <Target className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span>Placements</span>}
                  </NavLink>
                  <NavLink
                    to="/dashboard/goals"
                    onClick={onMobileClose}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  >
                    <CheckSquare className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span>Goals &amp; Sprints</span>}
                  </NavLink>
                  <NavLink
                    to="/dashboard/notes"
                    onClick={onMobileClose}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  >
                    <StickyNote className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span>Prep Notes</span>}
                  </NavLink>
                  <NavLink
                    to="/dashboard/streak"
                    onClick={onMobileClose}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  >
                    <Flame className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span>Streak &amp; Rewards</span>}
                  </NavLink>
                  <NavLink
                    to="/dashboard/store"
                    onClick={onMobileClose}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  >
                    <ShoppingBag className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span>ACE Store</span>}
                  </NavLink>
                  <NavLink
                    to="/dashboard/leaderboard"
                    onClick={onMobileClose}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  >
                    <BarChart2 className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span>Leaderboard</span>}
                  </NavLink>
                </div>
              </div>
            </>
          )}

          {/* Group 4: SYSTEM (for school students shown cleanly when More is expanded) */}
          {(!isSchoolStudent || showMoreSchoolNav) && (
            <div>
              {!collapsed && (
                <span className="px-3 text-[10px] font-mono font-bold tracking-widest text-[#8B8175] uppercase block mb-1.5">
                  System
                </span>
              )}
              <div className="space-y-0.5">
                <NavLink
                  to="/dashboard/notifications"
                  onClick={onMobileClose}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                >
                  <Bell className="w-4 h-4 flex-shrink-0" />
                  {!collapsed && <span>Notifications</span>}
                </NavLink>
                <NavLink
                  to="/dashboard/settings"
                  onClick={onMobileClose}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                >
                  <Settings className="w-4 h-4 flex-shrink-0" />
                  {!collapsed && <span>Settings</span>}
                </NavLink>
                {isAdminRole(user?.role) && (
                  <NavLink
                    to="/admin"
                    onClick={onMobileClose}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  >
                    <Shield className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span>Admin Console</span>}
                  </NavLink>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Academic / Placement Readiness Badge */}
        {!collapsed && (
          <div className="relative z-10 p-3 mx-3 mb-3 bg-[#211B16] text-[#F7F4EE] border border-[#342A22] rounded-2xl flex items-center gap-3 shadow-sm">
            <div className="w-8 h-8 rounded-xl bg-[#57C76F]/15 text-[#57C76F] border border-[#57C76F]/30 flex items-center justify-center font-bold">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] text-[#A89E92] font-semibold block">
                {isSchoolStudent ? 'Academic Focus' : 'Placement Readiness'}
              </span>
              <span className="text-xs font-extrabold font-mono text-[#D8B692]">
                {isSchoolStudent ? `${formattedGrade} · ${schoolBoard}` : 'Cohort Sync Ready'}
              </span>
            </div>
          </div>
        )}

        {/* Bottom Actions */}
        <div className="relative z-10 p-3 border-t border-white/10">
          <button
            onClick={logout}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:bg-white/[0.06] hover:text-rose-300 transition-colors ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <LogOut className="w-4 h-4" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}

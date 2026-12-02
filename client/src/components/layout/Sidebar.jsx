import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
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
  ShieldCheck,
  TrendingUp,
  Shield,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../common/BrandLogo';

export default function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }) {
  const { user, logout } = useAuth();
  const isSchoolStudent = String(user?.studentType || user?.profile?.studentType || '')
    .toLowerCase()
    .includes('school');
  const schoolGrade = user?.profile?.grade || user?.grade || 'Class 6-10';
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
              {/* School Group 1: MY SCHOOL SPACE */}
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

              {/* School Group 2: STUDY & REWARDS */}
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
                </div>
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

          {/* Group 4: SYSTEM */}
          <div>
            {!collapsed && (
              <span className="px-3 text-[10px] font-mono font-bold tracking-widest text-[#8B8175] uppercase block mb-1.5">
                System
              </span>
            )}
            <div className="space-y-0.5">
              <NavLink
                to="/dashboard/settings"
                onClick={onMobileClose}
                className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
              >
                <Settings className="w-4 h-4 flex-shrink-0" />
                {!collapsed && <span>Settings</span>}
              </NavLink>
              {user?.role === 'admin' && (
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

import React, { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  History,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isSuperAdmin } from '../../utils/adminAuth';
import BrandLogo from '../../components/common/BrandLogo';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const superAdmin = isSuperAdmin(user);

  const nav = [
    { path: '/admin', label: 'Control Overview', icon: LayoutDashboard, end: true },
    { path: '/admin/users', label: 'Students', icon: Users },
    { path: '/admin/content', label: 'Learning CMS', icon: BookOpen },
    { path: '/admin/rewards', label: 'Rewards & Coins', icon: Sliders },
    ...(superAdmin
      ? [{ path: '/admin/announcements', label: 'Announcements & Push', icon: Megaphone }]
      : []),
    { path: '/admin/store', label: 'ACE Store', icon: ShoppingBag },
    { path: '/admin/orders', label: 'Store Orders', icon: Package },
    ...(superAdmin
      ? [{ path: '/admin/audit-logs', label: 'Audit Logs', icon: History }]
      : []),
    { path: '/admin/settings', label: 'Admin Security', icon: Settings },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#FFFDF8] bg-studio-grid flex flex-col lg:flex-row text-[#1B1B1B]">
      {/* Mobile / Tablet Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#1B1B1B] text-[#FFFDF8] px-4 h-14 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <BrandLogo variant="badge" size="sm" />
          <div>
            <span className="font-serif font-bold text-sm block leading-tight">ACE Control Centre</span>
            <span className="text-[10px] text-[#FF6B00] font-bold uppercase tracking-wider">
              {superAdmin ? 'Super Admin' : 'Admin'}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((p) => !p)}
          aria-label="Toggle Admin Navigation"
          className="p-2 rounded-xl bg-white/10 text-white"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Dark Charcoal Admin Sidebar */}
      <aside
        className={`${
          mobileOpen ? 'flex' : 'hidden'
        } lg:flex w-full lg:w-64 bg-[#1B1B1B] text-[#E5DFD6] border-r border-white/10 flex-col p-4 lg:min-h-screen lg:sticky lg:top-0`}
      >
        <div className="hidden lg:flex items-center gap-2.5 pb-5 border-b border-white/10 mb-5">
          <BrandLogo size="md" />
          <div className="min-w-0">
            <h3 className="font-serif font-semibold text-base text-[#FFFDF8] truncate">
              ACE Control Centre
            </h3>
            <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold text-[#57C76F] tracking-wider">
              <ShieldCheck className="w-3 h-3" />
              {superAdmin ? 'Super Admin' : 'Administrator'}
            </span>
          </div>
        </div>

        <nav className="space-y-1 flex-1">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-[#FF6B00] text-white shadow-sm'
                      : 'text-[#B8B0A6] hover:bg-white/[0.08] hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="pt-4 mt-4 border-t border-white/10 space-y-2">
          <div className="px-3 py-2 rounded-xl bg-white/[0.04] text-[11px]">
            <p className="font-bold text-white truncate">{user?.name || 'Super Admin'}</p>
            <p className="text-[#9E958B] truncate">{user?.email}</p>
          </div>
          {!superAdmin && (
            <Link
              to="/dashboard"
              className="flex items-center gap-2 px-3 py-2 text-xs font-bold text-[#D8B692] hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Student View
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-400 hover:bg-white/[0.06] transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Secure Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto min-w-0">
        <Outlet />
      </main>
    </div>
  );
}

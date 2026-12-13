import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  History,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Package,
  Settings,
  ShoppingBag,
  Sliders,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isSuperAdmin } from '../../utils/adminAuth';
import BrandLogo from '../../components/common/BrandLogo';

export default function MobileAdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const superAdmin = isSuperAdmin(user);

  const ADMIN_TABS = [
    { path: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { path: '/admin/users', label: 'Students', icon: Users },
    { path: '/admin/content', label: 'Content', icon: BookOpen },
    { path: '/admin/rewards', label: 'Rewards', icon: Sliders },
    ...(superAdmin
      ? [{ path: '/admin/announcements', label: 'Push & News', icon: Megaphone }]
      : []),
    { path: '/admin/store', label: 'Store', icon: ShoppingBag },
    { path: '/admin/orders', label: 'Orders', icon: Package },
    ...(superAdmin ? [{ path: '/admin/audit-logs', label: 'Audit', icon: History }] : []),
    { path: '/admin/settings', label: 'Security', icon: Settings },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="ace-mobile-shell min-h-[100dvh] bg-[#FFFDF8] text-[#1B1B1B] flex flex-col">
      <header
        className="sticky top-0 z-30 bg-[#1B1B1B] text-[#FFFDF8] border-b border-[#2F271F]"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="h-14 px-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {!superAdmin && (
              <Link
                to="/dashboard"
                aria-label="Back to Student App"
                className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
            )}
            <BrandLogo variant="badge" size="sm" />
            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight truncate">ACE Control Centre</p>
              <p className="text-[10px] text-[#57C76F] font-semibold truncate">
                {superAdmin ? 'Super Admin' : 'Admin'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!superAdmin && (
              <Link
                to="/dashboard"
                className="h-8 px-2.5 rounded-full bg-white/10 text-white text-[11px] font-bold flex items-center"
              >
                Student
              </Link>
            )}
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Admin Logout"
              className="w-8 h-8 rounded-full bg-[#FF6B00] text-white flex items-center justify-center"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <nav
          aria-label="Admin Navigation"
          className="flex items-center gap-1.5 px-3 pb-2.5 overflow-x-auto hide-scrollbar"
        >
          {ADMIN_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.path}
                to={tab.path}
                end={tab.end}
                className={({ isActive }) =>
                  `h-9 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                    isActive
                      ? 'bg-[#FF6B00] text-white'
                      : 'bg-white/10 text-[#E5DFD6]'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </header>

      <main
        className="flex-1 w-full max-w-full overflow-x-hidden px-3.5 pt-4"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 24px)' }}
      >
        <Outlet />
      </main>
    </div>
  );
}

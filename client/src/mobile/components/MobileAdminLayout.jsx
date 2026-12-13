import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  ArrowLeft,
  LayoutDashboard,
  Package,
  ShoppingBag,
  Sliders,
  Users,
} from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';

const ADMIN_TABS = [
  { path: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { path: '/admin/users', label: 'Students', icon: Users },
  { path: '/admin/store', label: 'Store', icon: ShoppingBag },
  { path: '/admin/orders', label: 'Orders', icon: Package },
  { path: '/admin/rewards', label: 'XP Rules', icon: Sliders },
];

export default function MobileAdminLayout() {
  return (
    <div className="ace-mobile-shell min-h-[100dvh] bg-[#FFFDF8] text-[#1B1B1B] flex flex-col">
      {/* Top Safe-Area Admin Header */}
      <header
        className="sticky top-0 z-30 bg-[#1B1B1B] text-[#F7F4EE] border-b border-[#2F271F]"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="h-14 px-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              to="/dashboard"
              aria-label="Back to Student App"
              className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <BrandLogo variant="badge" size="sm" />
            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight truncate">ACE Admin</p>
              <p className="text-[10px] text-[#D8B692] truncate">Control Center</p>
            </div>
          </div>

          <Link
            to="/dashboard"
            className="h-8 px-3 rounded-full bg-[#FF6B00] text-white text-[11px] font-bold flex items-center shrink-0"
          >
            Student View
          </Link>
        </div>

        {/* Scrollable Admin Tab Strip */}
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

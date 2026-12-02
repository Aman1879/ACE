import React from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ShoppingBag,
  Package,
  Sliders,
  ArrowLeft,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../../components/common/BrandLogo';

export default function AdminLayout() {
  const { user } = useAuth();

  const nav = [
    { path: '/admin', label: 'Platform Overview', icon: LayoutDashboard, end: true },
    { path: '/admin/users', label: 'Manage Students', icon: Users },
    { path: '/admin/store', label: 'Store Products', icon: ShoppingBag },
    { path: '/admin/orders', label: 'Store Orders', icon: Package },
    { path: '/admin/rewards', label: 'XP & Token Rules', icon: Sliders },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F2] bg-studio-grid flex flex-col md:flex-row text-[#1C1814]">
      {/* Warm Espresso Admin Sidebar */}
      <aside className="w-full md:w-64 bg-[#16120F] text-[#E5DFD6] border-r border-[#2B231C] flex flex-col p-4 md:min-h-screen">
        <div className="flex items-center gap-2.5 pb-6 border-b border-white/10 mb-6">
          <BrandLogo size="md" />
          <div>
            <h3 className="font-serif font-semibold text-lg text-[#F7F4EE]">ACE Admin</h3>
            <span className="text-[10px] uppercase font-bold text-[#D8B692] tracking-wider">
              Control Center
            </span>
          </div>
        </div>

        <nav className="space-y-1.5 flex-1">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-[#9F8566] text-[#FBF9F5] shadow-sm'
                      : 'text-[#B8B0A6] hover:bg-white/[0.06] hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-white/10">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 px-3 py-2 text-xs font-bold text-[#D8B692] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Student View
          </Link>
        </div>
      </aside>

      {/* Admin Content Area */}
      <main className="flex-1 p-6 sm:p-10 max-w-6xl w-full mx-auto">
        <Outlet />
      </main>
    </div>
  );
}


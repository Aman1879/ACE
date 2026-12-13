import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Coins,
  Megaphone,
  RefreshCw,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getAdminOverview } from '../../services/adminService';
import StatCard from '../../components/common/StatCard';
import { formatDate, formatRelativeTime } from '../../utils/formatters';

export default function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await getAdminOverview();
      setStats(res.data?.data || null);
    } catch {
      toast.error('Failed to load admin overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1B1B1B]">
            Platform Overview
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            Live student growth, Class 3–10 engagement, quizzes, ACE Coins, and published announcements.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchStats}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#E6DFD3] text-xs font-bold text-[#1B1B1B] hover:border-[#FF6B00] transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#FF6B00]' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          title="Registered Students"
          value={stats?.totalStudents ?? stats?.totalUsers ?? 0}
          icon={Users}
          iconBg="bg-[#FFF1E6]"
          iconColor="text-[#FF6B00]"
        />
        <StatCard
          title="Active Students"
          value={stats?.activeStudents ?? 0}
          icon={UserCheck}
          iconBg="bg-[#EEFBF1]"
          iconColor="text-[#57C76F]"
        />
        <StatCard
          title="New Signups (7d)"
          value={stats?.newRegistrations7d ?? 0}
          icon={UserPlus}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
        />
        <StatCard
          title="Daily Active (24h)"
          value={stats?.dailyActiveUsers ?? 0}
          icon={Activity}
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
        />
        <StatCard
          title="Quizzes Completed"
          value={stats?.totalQuizzesCompleted ?? 0}
          icon={ClipboardCheck}
          iconBg="bg-purple-50"
          iconColor="text-purple-600"
        />
        <StatCard
          title="Questions Attempted"
          value={stats?.totalQuestionsAttempted ?? 0}
          icon={CheckCircle2}
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
        />
        <StatCard
          title="Coins Distributed"
          value={(stats?.totalCoinsDistributed ?? 0).toLocaleString()}
          icon={Coins}
          iconBg="bg-[#FFF5EC]"
          iconColor="text-[#FF6B00]"
        />
        <StatCard
          title="Published Announcements"
          value={stats?.totalAnnouncementsPublished ?? 0}
          icon={Megaphone}
          iconBg="bg-[#F3FBF3]"
          iconColor="text-[#359449]"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#1B1B1B]">Class-Wise Student Distribution</h3>
              <p className="text-[11px] text-[#6B7280]">Classes 3–10 and College track counts</p>
            </div>
            <Award className="w-4 h-4 text-[#FF6B00]" />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.classDistribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE2" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B7280' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6B7280' }} />
                <Tooltip />
                <Bar dataKey="count" name="Students" fill="#FF6B00" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#1B1B1B]">Registrations &amp; Daily Practice (7–14d)</h3>
              <p className="text-[11px] text-[#6B7280]">New student signups and problem attempts</p>
            </div>
            <Activity className="w-4 h-4 text-[#57C76F]" />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={(stats?.registrationTrend || []).map((r) => {
                  const act = (stats?.dailyActivityTrend || []).find((a) => a.date === r.date);
                  return {
                    ...r,
                    attempts: act?.attempts || 0,
                  };
                })}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE2" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B7280' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6B7280' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="registrations"
                  name="New Students"
                  stroke="#FF6B00"
                  fill="#FF6B00"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="attempts"
                  name="Question Attempts"
                  stroke="#57C76F"
                  fill="#57C76F"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Tables: Recent Registrations + Recent Admin Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 sm:p-5 shadow-sm">
          <h3 className="text-sm font-bold text-[#1B1B1B] mb-3">Recently Registered Students</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFFDF8] border-b border-[#E6DFD3] text-[#6B7280] uppercase font-bold">
                <tr>
                  <th className="py-2.5 px-2">Student</th>
                  <th className="py-2.5 px-2">Track</th>
                  <th className="py-2.5 px-2">Joined</th>
                  <th className="py-2.5 px-2 text-right">Coins</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE2]">
                {(stats?.recentUsers || []).map((u) => (
                  <tr key={u._id}>
                    <td className="py-2.5 px-2">
                      <p className="font-bold text-[#1B1B1B]">{u.name}</p>
                      <p className="text-[11px] text-[#6B7280]">{u.email}</p>
                    </td>
                    <td className="py-2.5 px-2 capitalize text-[#5F584F] font-semibold">
                      {u.studentType || 'college'}
                    </td>
                    <td className="py-2.5 px-2 text-[#6B7280]">{formatDate(u.createdAt)}</td>
                    <td className="py-2.5 px-2 text-right font-bold text-[#FF6B00]">
                      {u.tokenBalance || 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 sm:p-5 shadow-sm">
          <h3 className="text-sm font-bold text-[#1B1B1B] mb-3">Recent Admin Activity</h3>
          <div className="space-y-2.5">
            {(stats?.recentActivity || []).length === 0 ? (
              <p className="text-xs text-[#6B7280] py-6 text-center">
                No audit log events recorded yet.
              </p>
            ) : (
              (stats?.recentActivity || []).slice(0, 7).map((item) => (
                <div
                  key={item._id}
                  className="p-3 rounded-xl bg-[#FFFDF8] border border-[#EFEAE2] flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="inline-block px-2 py-0.5 rounded-md bg-[#1B1B1B] text-white text-[10px] font-mono font-bold mr-2">
                      {item.action}
                    </span>
                    <p className="text-xs font-medium text-[#1B1B1B] mt-1">{item.summary}</p>
                  </div>
                  <span className="text-[10px] text-[#6B7280] shrink-0">
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

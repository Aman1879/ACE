import React, { useCallback, useEffect, useState } from 'react';
import { History, RefreshCw, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { getAdminAuditLogs } from '../../services/adminService';
import SearchInput from '../../components/common/SearchInput';
import Pagination from '../../components/common/Pagination';
import { formatDate } from '../../utils/formatters';

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [targetType, setTargetType] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getAdminAuditLogs({
        page,
        limit: 25,
        search,
        targetType: targetType || undefined,
      });
      setLogs(res.data?.data || []);
      setTotalPages(res.data?.pages || 1);
    } catch {
      toast.error('Failed to load audit logs (Super Admin access required).');
    } finally {
      setLoading(false);
    }
  }, [page, search, targetType]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1B1B1B] flex items-center gap-2">
            <History className="w-6 h-6 text-[#FF6B00]" />
            Admin Audit Logs
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            Immutable security and governance trail across logins, student accounts, content, coins, and push broadcasts.
          </p>
        </div>
        <button
          type="button"
          onClick={loadLogs}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E6DFD3] text-xs font-bold"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#FF6B00]' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 shadow-sm">
        <div className="sm:col-span-2">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search action, admin email, or summary..."
          />
        </div>
        <select
          className="input-field py-2.5 text-xs"
          value={targetType}
          onChange={(e) => {
            setTargetType(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Categories</option>
          <option value="auth">Admin Auth</option>
          <option value="user">Students</option>
          <option value="curriculum">Curriculum &amp; Materials</option>
          <option value="question">Questions &amp; Quizzes</option>
          <option value="activity">Games &amp; Tasks</option>
          <option value="reward">Rewards &amp; Coins</option>
          <option value="store">Store Items</option>
          <option value="order">Store Orders</option>
          <option value="announcement">Announcements</option>
          <option value="push">Push Campaigns</option>
        </select>
      </div>

      <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFFDF8] border-b border-[#E6DFD3] text-[#6B7280] uppercase font-bold">
              <tr>
                <th className="p-3.5">Timestamp</th>
                <th className="p-3.5">Admin</th>
                <th className="p-3.5">Action / Category</th>
                <th className="p-3.5">Summary</th>
                <th className="p-3.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE2]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-[#6B7280]">
                    Loading immutable audit records...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-[#6B7280]">
                    No audit entries match this filter.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <React.Fragment key={log._id}>
                    <tr className="hover:bg-[#FFFDF8]">
                      <td className="p-3.5 text-[#6B7280] whitespace-nowrap">
                        {formatDate(log.createdAt)}
                        <div className="text-[10px] font-mono">
                          {new Date(log.createdAt).toLocaleTimeString()}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold text-[#1B1B1B]">{log.adminEmail || log.adminId}</div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#57C76F] uppercase">
                          <ShieldCheck className="w-3 h-3" />
                          {log.adminRole}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-[#1B1B1B] text-white font-mono text-[10px] font-bold">
                          {log.action}
                        </span>
                        <div className="text-[10px] text-[#6B7280] uppercase mt-0.5">
                          {log.targetType} {log.targetId ? `· ${String(log.targetId).slice(-8)}` : ''}
                        </div>
                      </td>
                      <td className="p-3.5 text-[#1B1B1B] font-medium max-w-md">
                        {log.summary}
                      </td>
                      <td className="p-3.5 text-right">
                        {log.changes ? (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId(expandedId === log._id ? null : log._id)
                            }
                            className="px-2.5 py-1 rounded-lg border border-[#E6DFD3] text-[11px] font-bold hover:border-[#FF6B00]"
                          >
                            {expandedId === log._id ? 'Hide' : 'View Diff'}
                          </button>
                        ) : (
                          <span className="text-[10px] text-[#9B9388]">—</span>
                        )}
                      </td>
                    </tr>
                    {expandedId === log._id && log.changes && (
                      <tr className="bg-[#FAF7F2]">
                        <td colSpan={5} className="p-4">
                          <pre className="text-[11px] font-mono text-[#1B1B1B] overflow-x-auto bg-white p-3 rounded-xl border border-[#E6DFD3]">
                            {JSON.stringify(log.changes, null, 2)}
                          </pre>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={(p) => setPage(p)} />
    </div>
  );
}

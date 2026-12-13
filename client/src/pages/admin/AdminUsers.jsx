import React, { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  CheckSquare,
  Coins,
  Edit3,
  Eye,
  RotateCcw,
  Shield,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  adjustStudentRewards,
  bulkUpdateAdminStudents,
  getAdminStudentDetail,
  getAdminStudents,
  restoreAdminStudent,
  softDeleteAdminStudent,
  updateAdminStudent,
} from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import { isSuperAdmin } from '../../utils/adminAuth';
import SearchInput from '../../components/common/SearchInput';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { formatDate } from '../../utils/formatters';

export default function AdminUsers() {
  const { user: currentAdmin } = useAuth();
  const callerIsSuperAdmin = isSuperAdmin(currentAdmin);

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [trackFilter, setTrackFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkActionModal, setBulkActionModal] = useState(null); // { operation, label, reason }
  const [bulkReason, setBulkReason] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  // Student Detail / Edit Drawer Modal
  const [inspectData, setInspectData] = useState(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    studentType: 'school',
    grade: '3',
    section: '',
    board: 'CBSE',
    college: '',
    city: '',
    state: '',
    phone: '',
    rollNumber: '',
  });

  // Coin adjustment inside detail modal
  const [coinDelta, setCoinDelta] = useState(0);
  const [xpDelta, setXpDelta] = useState(0);
  const [coinReason, setCoinReason] = useState('');

  // Confirm single block / delete
  const [singleConfirm, setSingleConfirm] = useState(null); // { type: 'block'|'delete', student, reason }

  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getAdminStudents({
        page,
        limit: 15,
        search,
        grade: gradeFilter || undefined,
        studentType: trackFilter || undefined,
        status: statusFilter || undefined,
      });
      setStudents(res.data?.data || []);
      setTotalPages(res.data?.pages || 1);
      setTotalCount(res.data?.total || 0);
      setSelectedIds([]);
    } catch {
      toast.error('Failed to load student accounts.');
    } finally {
      setLoading(false);
    }
  }, [page, search, gradeFilter, trackFilter, statusFilter]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === students.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(students.map((s) => s._id));
    }
  };

  const openInspector = async (studentId) => {
    try {
      setInspectLoading(true);
      setInspectData({ loading: true });
      const res = await getAdminStudentDetail(studentId);
      const d = res.data?.data;
      setInspectData(d);
      setEditForm({
        name: d?.user?.name || '',
        studentType: d?.user?.studentType || 'college',
        grade: d?.profile?.grade || '3',
        section: d?.profile?.section || '',
        board: d?.profile?.board || 'CBSE',
        college: d?.profile?.college || '',
        city: d?.profile?.city || '',
        state: d?.profile?.state || '',
        phone: d?.profile?.phone || '',
        rollNumber: d?.profile?.rollNumber || '',
      });
      setCoinDelta(0);
      setXpDelta(0);
      setCoinReason('');
    } catch {
      toast.error('Could not load complete student profile.');
      setInspectData(null);
    } finally {
      setInspectLoading(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!inspectData?.user?._id) return;
    try {
      setActionBusy(true);
      await updateAdminStudent(inspectData.user._id, editForm);
      toast.success('Student profile details updated');
      await openInspector(inspectData.user._id);
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update student');
    } finally {
      setActionBusy(false);
    }
  };

  const handleManualRewardAdjust = async (e) => {
    e.preventDefault();
    if (!inspectData?.user?._id) return;
    try {
      setActionBusy(true);
      await adjustStudentRewards({
        userId: inspectData.user._id,
        coinDelta: Number(coinDelta),
        xpDelta: Number(xpDelta),
        reason: coinReason,
        notifyStudent: true,
      });
      toast.success('Coin/XP balance adjusted and recorded');
      setCoinDelta(0);
      setXpDelta(0);
      setCoinReason('');
      await openInspector(inspectData.user._id);
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Adjustment failed');
    } finally {
      setActionBusy(false);
    }
  };

  const handleToggleActive = async (student) => {
    try {
      await updateAdminStudent(student._id, { isActive: !student.isActive });
      toast.success(student.isActive ? 'Account deactivated' : 'Account activated');
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed');
    }
  };

  const handleUnblock = async (student) => {
    try {
      await updateAdminStudent(student._id, { isBlocked: false, blockReason: '' });
      toast.success('Student account unblocked');
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not unblock user');
    }
  };

  const handleRestore = async (student) => {
    try {
      await restoreAdminStudent(student._id);
      toast.success('Deleted account restored');
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not restore account');
    }
  };

  const handleRoleToggle = async (student) => {
    const nextRole = student.role === 'admin' ? 'student' : 'admin';
    try {
      await updateAdminStudent(student._id, { role: nextRole });
      toast.success(`Role updated to ${nextRole}`);
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update role');
    }
  };

  const executeSingleConfirm = async () => {
    if (!singleConfirm?.student) return;
    const { type, student, reason } = singleConfirm;
    try {
      setActionBusy(true);
      if (type === 'block') {
        await updateAdminStudent(student._id, {
          isBlocked: true,
          blockReason: reason || 'Blocked by ACE Admin',
        });
        toast.success('Account blocked and active sessions revoked');
      } else if (type === 'delete') {
        await softDeleteAdminStudent(student._id);
        toast.success('Student account soft-deleted');
      }
      setSingleConfirm(null);
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    } finally {
      setActionBusy(false);
    }
  };

  const executeBulkAction = async () => {
    if (!bulkActionModal || selectedIds.length === 0) return;
    try {
      setActionBusy(true);
      const res = await bulkUpdateAdminStudents({
        ids: selectedIds,
        operation: bulkActionModal.operation,
        reason: bulkReason,
        confirmed: true,
      });
      toast.success(res.data?.message || 'Bulk action completed');
      setBulkActionModal(null);
      setBulkReason('');
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Bulk action failed');
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1B1B1B]">
            Student Management
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            Search by name, email or ACE ID, filter by Class 3–10, inspect learning progress, and manage accounts ({totalCount}).
          </p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center shadow-sm">
        <div className="md:col-span-5">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search name, email, username or ACE ID..."
          />
        </div>
        <div className="md:col-span-2">
          <select
            value={trackFilter}
            onChange={(e) => {
              setTrackFilter(e.target.value);
              if (e.target.value === 'college') setGradeFilter('');
              setPage(1);
            }}
            className="input-field py-2.5 text-xs"
          >
            <option value="">All Tracks</option>
            <option value="school">School (3–10)</option>
            <option value="college">College</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <select
            value={gradeFilter}
            onChange={(e) => {
              setGradeFilter(e.target.value);
              if (e.target.value) setTrackFilter('school');
              setPage(1);
            }}
            className="input-field py-2.5 text-xs"
          >
            <option value="">All Classes</option>
            {[3, 4, 5, 6, 7, 8, 9, 10].map((c) => (
              <option key={c} value={String(c)}>
                Class {c}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="input-field py-2.5 text-xs"
          >
            <option value="">Active &amp; Blocked</option>
            <option value="active">Active Only</option>
            <option value="inactive">Deactivated</option>
            <option value="blocked">Blocked</option>
            <option value="deleted">Soft-Deleted</option>
          </select>
        </div>
      </div>

      {/* Bulk Operations Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-[#1B1B1B] text-white rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-[#FF6B00]" />
            {selectedIds.length} student(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { op: 'activate', label: 'Activate', cls: 'bg-[#57C76F] text-white' },
              { op: 'deactivate', label: 'Deactivate', cls: 'bg-amber-600 text-white' },
              { op: 'block', label: 'Block', cls: 'bg-red-600 text-white' },
              { op: 'unblock', label: 'Unblock', cls: 'bg-emerald-700 text-white' },
              { op: 'soft_delete', label: 'Soft Delete', cls: 'bg-rose-700 text-white' },
              { op: 'restore', label: 'Restore', cls: 'bg-blue-600 text-white' },
            ].map((b) => (
              <button
                key={b.op}
                type="button"
                onClick={() =>
                  setBulkActionModal({ operation: b.op, label: b.label })
                }
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold ${b.cls}`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Students Table */}
      <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFFDF8] border-b border-[#E6DFD3] text-[#6B7280] uppercase font-bold">
              <tr>
                <th className="p-3.5 w-10">
                  <input
                    type="checkbox"
                    checked={students.length > 0 && selectedIds.length === students.length}
                    onChange={toggleSelectAll}
                    aria-label="Select all visible students"
                  />
                </th>
                <th className="p-3.5">Student / ACE ID</th>
                <th className="p-3.5">Class / Track</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">XP &amp; Coins</th>
                <th className="p-3.5">Joined</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE2]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[#6B7280]">
                    Loading student records...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[#6B7280]">
                    No students match these filters.
                  </td>
                </tr>
              ) : (
                students.map((u) => (
                  <tr key={u._id} className="hover:bg-[#FFFDF8]">
                    <td className="p-3.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(u._id)}
                        onChange={() => toggleSelect(u._id)}
                        disabled={u.role === 'super_admin'}
                        aria-label={`Select ${u.name}`}
                      />
                    </td>
                    <td className="p-3.5">
                      <div className="font-bold text-[#1B1B1B] text-sm">{u.name}</div>
                      <div className="text-[#6B7280]">{u.email}</div>
                      <div className="text-[10px] font-mono text-[#9B9388]">
                        {u.aceId || 'No ACE ID'} · @{u.username}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span className="inline-block px-2 py-0.5 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] font-bold text-[10px] text-[#1B1B1B] capitalize">
                        {u.studentType === 'school'
                          ? `Class ${String(u.grade || '3').replace(/class\s*/i, '')}`
                          : 'College'}
                      </span>
                      <div className="text-[10px] text-[#6B7280] mt-0.5">
                        Role: <span className="font-bold uppercase">{u.role}</span>
                      </div>
                    </td>
                    <td className="p-3.5">
                      {u.isDeleted ? (
                        <span className="px-2 py-0.5 rounded-full bg-gray-200 text-gray-700 font-bold text-[10px]">
                          Deleted
                        </span>
                      ) : u.isBlocked ? (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-bold text-[10px]">
                          Blocked
                        </span>
                      ) : u.isActive ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#EEFBF1] text-[#2E8F43] font-bold text-[10px]">
                          Active
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-bold text-[10px]">
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <div className="font-bold text-[#57C76F]">
                        Lvl {u.level || 1} · {u.xp || 0} XP
                      </div>
                      <div className="font-bold text-[#FF6B00]">{u.tokenBalance || 0} Coins</div>
                    </td>
                    <td className="p-3.5 text-[#6B7280]">{formatDate(u.createdAt)}</td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                        <button
                          type="button"
                          onClick={() => openInspector(u._id)}
                          title="View & Edit Student"
                          className="p-1.5 rounded-lg border border-[#E6DFD3] text-[#1B1B1B] hover:border-[#FF6B00]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {!u.isDeleted && u.role !== 'super_admin' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleActive(u)}
                              title={u.isActive ? 'Deactivate' : 'Activate'}
                              className="p-1.5 rounded-lg border border-[#E6DFD3] text-[#5F584F] hover:border-[#57C76F]"
                            >
                              {u.isActive ? (
                                <UserX className="w-3.5 h-3.5 text-amber-600" />
                              ) : (
                                <UserCheck className="w-3.5 h-3.5 text-[#57C76F]" />
                              )}
                            </button>
                            {u.isBlocked ? (
                              <button
                                type="button"
                                onClick={() => handleUnblock(u)}
                                title="Unblock student"
                                className="px-2 py-1 rounded-lg bg-[#EEFBF1] text-[#2E8F43] font-bold text-[10px]"
                              >
                                Unblock
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setSingleConfirm({ type: 'block', student: u, reason: '' })
                                }
                                title="Block student"
                                className="p-1.5 rounded-lg border border-[#E6DFD3] text-red-600 hover:bg-red-50"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setSingleConfirm({ type: 'delete', student: u, reason: '' })
                              }
                              title="Soft delete student"
                              className="p-1.5 rounded-lg border border-[#E6DFD3] text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        {u.isDeleted && (
                          <button
                            type="button"
                            onClick={() => handleRestore(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold text-[10px]"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Restore
                          </button>
                        )}
                        {callerIsSuperAdmin && u.role !== 'super_admin' && !u.isDeleted && (
                          <button
                            type="button"
                            onClick={() => handleRoleToggle(u)}
                            title="Toggle Admin Role"
                            className="p-1.5 rounded-lg border border-[#E6DFD3] text-purple-600 hover:border-purple-500"
                          >
                            <Shield className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={(p) => setPage(p)} />

      {/* Student Detail & Edit Modal */}
      <Modal
        isOpen={!!inspectData}
        onClose={() => setInspectData(null)}
        title={inspectData?.user ? `${inspectData.user.name} · Profile & Progress` : 'Loading Student'}
        maxWidth="max-w-3xl"
      >
        {inspectLoading || inspectData?.loading ? (
          <p className="text-xs text-[#6B7280] py-8 text-center">Loading full profile...</p>
        ) : inspectData?.user ? (
          <div className="space-y-6">
            {/* Quick Summary Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-[#FFFDF8] border border-[#E6DFD3]">
                <span className="text-[10px] text-[#6B7280] uppercase font-bold">ACE Coins</span>
                <p className="text-lg font-bold text-[#FF6B00]">{inspectData.user.tokenBalance || 0}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#FFFDF8] border border-[#E6DFD3]">
                <span className="text-[10px] text-[#6B7280] uppercase font-bold">XP / Level</span>
                <p className="text-lg font-bold text-[#57C76F]">
                  Lvl {inspectData.user.level || 1} · {inspectData.user.xp || 0}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#FFFDF8] border border-[#E6DFD3]">
                <span className="text-[10px] text-[#6B7280] uppercase font-bold">Questions / Accuracy</span>
                <p className="text-lg font-bold text-[#1B1B1B]">
                  {inspectData.learningProgress?.questionsAttempted || 0} ({inspectData.learningProgress?.accuracy || 0}%)
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#FFFDF8] border border-[#E6DFD3]">
                <span className="text-[10px] text-[#6B7280] uppercase font-bold">Android FCM Devices</span>
                <p className="text-lg font-bold text-[#1B1B1B]">{inspectData.activePushDevices || 0}</p>
              </div>
            </div>

            {/* Edit Permitted Student Fields */}
            <form onSubmit={handleSaveEdit} className="space-y-3 border-t border-[#EFEAE2] pt-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#6B7280] flex items-center gap-1.5">
                <Edit3 className="w-3.5 h-3.5 text-[#FF6B00]" />
                Edit Student Details
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="label text-xs">Full Name</label>
                  <input
                    className="input-field"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="label text-xs">Track</label>
                  <select
                    className="input-field"
                    value={editForm.studentType}
                    onChange={(e) => setEditForm({ ...editForm, studentType: e.target.value })}
                  >
                    <option value="school">School Student</option>
                    <option value="college">College Student</option>
                  </select>
                </div>
                {editForm.studentType === 'school' ? (
                  <div>
                    <label className="label text-xs">Class (3–10)</label>
                    <select
                      className="input-field"
                      value={String(editForm.grade || '3').replace(/class\s*/i, '')}
                      onChange={(e) => setEditForm({ ...editForm, grade: e.target.value })}
                    >
                      {[3, 4, 5, 6, 7, 8, 9, 10].map((c) => (
                        <option key={c} value={String(c)}>
                          Class {c}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="label text-xs">College / University</label>
                    <input
                      className="input-field"
                      value={editForm.college}
                      onChange={(e) => setEditForm({ ...editForm, college: e.target.value })}
                    />
                  </div>
                )}
                <div>
                  <label className="label text-xs">Board / Section</label>
                  <input
                    className="input-field"
                    value={editForm.board}
                    onChange={(e) => setEditForm({ ...editForm, board: e.target.value })}
                    placeholder="CBSE"
                  />
                </div>
                <div>
                  <label className="label text-xs">City</label>
                  <input
                    className="input-field"
                    value={editForm.city}
                    onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label text-xs">Phone</label>
                  <input
                    className="input-field"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={actionBusy}
                  className="px-4 py-2 rounded-xl bg-[#1B1B1B] text-white text-xs font-bold hover:bg-[#332E29]"
                >
                  Save Profile Changes
                </button>
              </div>
            </form>

            {/* Manual Coin / XP Adjustment with Audit Reason */}
            <form onSubmit={handleManualRewardAdjust} className="space-y-3 border-t border-[#EFEAE2] pt-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#6B7280] flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-[#FF6B00]" />
                Manual Coin / XP Adjustment (Audited)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="label text-xs">Coin Delta (+/-)</label>
                  <input
                    type="number"
                    className="input-field"
                    value={coinDelta}
                    onChange={(e) => setCoinDelta(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label text-xs">XP Delta (+/-)</label>
                  <input
                    type="number"
                    className="input-field"
                    value={xpDelta}
                    onChange={(e) => setXpDelta(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label text-xs">Mandatory Reason</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    placeholder="e.g., Winner bonus for Olympiad Quiz"
                    className="input-field"
                    value={coinReason}
                    onChange={(e) => setCoinReason(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={actionBusy}
                  className="px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold"
                >
                  Apply Balance Adjustment
                </button>
              </div>
            </form>
          </div>
        ) : null}
      </Modal>

      {/* Single Block / Delete Modal */}
      <Modal
        isOpen={!!singleConfirm}
        onClose={() => setSingleConfirm(null)}
        title={singleConfirm?.type === 'block' ? 'Block Student Account' : 'Soft Delete Student Account'}
        maxWidth="max-w-md"
      >
        {singleConfirm && (
          <div className="space-y-4">
            <p className="text-xs text-[#6B7280]">
              {singleConfirm.type === 'block'
                ? `Blocking ${singleConfirm.student.name} immediately revokes their active login sessions and disables push delivery.`
                : `Soft-deleting ${singleConfirm.student.name} hides the account and revokes active tokens. You can restore it later from the Deleted filter.`}
            </p>
            {singleConfirm.type === 'block' && (
              <div>
                <label className="label text-xs">Reason for Block</label>
                <input
                  type="text"
                  value={singleConfirm.reason}
                  onChange={(e) =>
                    setSingleConfirm({ ...singleConfirm, reason: e.target.value })
                  }
                  placeholder="Optional reason displayed on sign-in"
                  className="input-field"
                />
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSingleConfirm(null)}
                className="btn-secondary !py-2 !px-4 !text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={executeSingleConfirm}
                className="btn-danger !py-2 !px-4 !text-xs"
              >
                {actionBusy ? 'Processing...' : singleConfirm.type === 'block' ? 'Confirm Block' : 'Confirm Soft Delete'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Bulk Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!bulkActionModal}
        onClose={() => setBulkActionModal(null)}
        onConfirm={executeBulkAction}
        title={`Confirm Bulk "${bulkActionModal?.label || ''}"`}
        message={`Apply "${bulkActionModal?.label || ''}" to ${selectedIds.length} selected student account(s)? Blocking, deactivating, or deleting immediately revokes active sessions and records an audit entry.`}
        confirmText={`Yes, ${bulkActionModal?.label || 'Proceed'}`}
        loading={actionBusy}
      />
    </div>
  );
}

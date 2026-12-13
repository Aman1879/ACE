import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Bell,
  CalendarClock,
  CheckCircle2,
  Edit2,
  Megaphone,
  Send,
  Smartphone,
  Trash2,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  archiveAdminAnnouncement,
  createAdminAnnouncement,
  deleteAdminAnnouncement,
  getAdminAnnouncements,
  getAdminDeliveryLogs,
  previewAnnouncementAudience,
  searchStudentsLite,
  sendAdminAnnouncementNow,
  updateAdminAnnouncement,
} from '../../services/adminService';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import { formatDate } from '../../utils/formatters';

const CATEGORIES = [
  { id: 'general', label: 'General Announcement' },
  { id: 'new_feature', label: 'New Feature Available' },
  { id: 'new_game', label: 'New Educational Game' },
  { id: 'learning_content', label: 'New Learning Content' },
  { id: 'app_update', label: 'New App Version Update' },
  { id: 'maintenance', label: 'Maintenance Notice' },
  { id: 'reminder', label: 'Student Reminder' },
];

const DEEP_LINKS = [
  { value: '/dashboard/notifications', label: 'Notification Centre (/dashboard/notifications)' },
  { value: '/dashboard', label: 'Student Home Dashboard (/dashboard)' },
  { value: '/dashboard/school-practice', label: 'School Practice & Games (/dashboard/school-practice)' },
  { value: '/dashboard/assessment', label: 'Mock Tests & Quizzes (/dashboard/assessment)' },
  { value: '/dashboard/study-plan', label: 'Study Plan (/dashboard/study-plan)' },
  { value: '/dashboard/store', label: 'ACE Store (/dashboard/store)' },
  { value: '/dashboard/streak', label: 'Streak & Rewards (/dashboard/streak)' },
  { value: '/dashboard/leaderboard', label: 'Leaderboard (/dashboard/leaderboard)' },
];

export default function AdminAnnouncements() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all');
  const [deliveryLogs, setDeliveryLogs] = useState(null);
  const [loading, setLoading] = useState(true);

  // Composer State
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    title: '',
    message: '',
    category: 'general',
    targetAudience: 'all',
    targetClasses: [],
    recipientUsers: [],
    imageUrl: '',
    deepLink: '/dashboard/notifications',
    isImportant: false,
    sendPush: true,
    sendInApp: true,
    publishMode: 'now',
    scheduledFor: '',
  });

  // Autocomplete for individual / selected students
  const [studentQuery, setStudentQuery] = useState('');
  const [studentResults, setStudentResults] = useState([]);

  // Live Audience Preview + Bulk Confirmation
  const [audiencePreview, setAudiencePreview] = useState(null);
  const [confirmSendModal, setConfirmSendModal] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [detailCampaign, setDetailCampaign] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [annRes, logRes] = await Promise.all([
        getAdminAnnouncements({
          page,
          limit: 10,
          status: statusFilter !== 'all' ? statusFilter : undefined,
        }),
        getAdminDeliveryLogs(),
      ]);
      setItems(annRes.data?.data || []);
      setTotalPages(annRes.data?.pages || 1);
      setDeliveryLogs(logRes.data?.data || null);
    } catch {
      toast.error('Failed to load announcements & FCM delivery status.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!studentQuery.trim()) {
      setStudentResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await searchStudentsLite(studentQuery.trim());
        setStudentResults(res.data?.data || []);
      } catch {
        // ignore
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [studentQuery]);

  const toggleClass = (cls) => {
    setForm((prev) => {
      const exists = prev.targetClasses.includes(cls);
      const next = exists
        ? prev.targetClasses.filter((c) => c !== cls)
        : [...prev.targetClasses, cls].sort((a, b) => a - b);
      return { ...prev, targetClasses: next };
    });
  };

  const resetComposer = () => {
    setEditingId(null);
    setAudiencePreview(null);
    setForm({
      title: '',
      message: '',
      category: 'general',
      targetAudience: 'all',
      targetClasses: [],
      recipientUsers: [],
      imageUrl: '',
      deepLink: '/dashboard/notifications',
      isImportant: false,
      sendPush: true,
      sendInApp: true,
      publishMode: 'now',
      scheduledFor: '',
    });
  };

  const buildPayload = (confirmed = false) => ({
    title: form.title,
    message: form.message,
    category: form.category,
    notificationType: form.sendPush ? 'push_campaign' : 'announcement',
    targetAudience: form.targetAudience,
    targetClasses: form.targetClasses,
    recipientUserIds: form.recipientUsers.map((u) => u._id),
    imageUrl: form.imageUrl,
    deepLink: form.deepLink,
    isImportant: form.isImportant,
    sendPush: form.sendPush,
    sendInApp: form.sendInApp,
    publishMode: form.publishMode,
    scheduledFor: form.publishMode === 'schedule' ? form.scheduledFor : null,
    confirmed,
  });

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.message.trim()) {
      toast.error('Title and message are required.');
      return;
    }

    if (form.publishMode === 'now' && !editingId) {
      try {
        setBusy(true);
        const prevRes = await previewAnnouncementAudience(buildPayload(false));
        const preview = prevRes.data?.data;
        setAudiencePreview(preview);
        if ((preview?.totalTargetedStudents || 0) >= 5) {
          setConfirmSendModal(true);
          return;
        }
        // Small target (<5 students): execute immediately
        await dispatchCreate(true);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to compute target audience.');
      } finally {
        setBusy(false);
      }
      return;
    }

    try {
      setBusy(true);
      if (editingId) {
        await updateAdminAnnouncement(editingId, buildPayload(false));
        toast.success('Announcement updated');
      } else {
        await createAdminAnnouncement(buildPayload(false));
        toast.success(
          form.publishMode === 'schedule' ? 'Announcement scheduled' : 'Saved as draft'
        );
      }
      resetComposer();
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save announcement');
    } finally {
      setBusy(false);
    }
  };

  const dispatchCreate = async (confirmed) => {
    try {
      setBusy(true);
      const res = await createAdminAnnouncement(buildPayload(confirmed));
      const d = res.data?.data;
      const stats = d?.deliveryStats;
      if (stats) {
        toast.success(
          `Published to ${stats.totalTargetedStudents} student(s) · FCM accepted ${stats.pushAcceptedCount}/${stats.totalDeviceTokens}`
        );
      } else {
        toast.success('Announcement published');
      }
      setConfirmSendModal(false);
      resetComposer();
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to publish announcement');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckAudience = async () => {
    try {
      const res = await previewAnnouncementAudience(buildPayload(false));
      setAudiencePreview(res.data?.data || null);
    } catch {
      toast.error('Failed to preview audience count');
    }
  };

  const applyTemplate = (preset) => {
    if (preset === 'new_game') {
      setForm((p) => ({
        ...p,
        category: 'new_game',
        title: 'New Feature Available!',
        message:
          'A new Mathematics Practice Game has been added to ACE. Open the app and start earning ACE Coins.',
        deepLink: '/dashboard/school-practice?mode=games',
        isImportant: true,
      }));
    } else if (preset === 'app_update') {
      setForm((p) => ({
        ...p,
        category: 'app_update',
        title: 'ACE App Update Available',
        message:
          'A new ACE Android version is ready with faster quizzes, rewards, and real-time study alerts.',
        deepLink: '/dashboard/notifications',
        isImportant: true,
      }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1B1B1B]">
            Announcements &amp; Push Campaigns
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            Publish in-app announcements, schedule updates, and dispatch real Firebase Cloud Messaging (FCM) notifications to ACE Android devices.
          </p>
        </div>
      </div>

      {/* FCM & Registered Device Status Strip */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div
          className={`p-4 rounded-2xl border ${
            deliveryLogs?.fcmConfigured
              ? 'bg-[#EEFBF1] border-[#CBEFD2]'
              : 'bg-amber-50 border-amber-200'
          }`}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F584F]">
            Firebase Admin SDK
          </span>
          <p className="text-sm font-bold text-[#1B1B1B] mt-1 flex items-center gap-1.5">
            {deliveryLogs?.fcmConfigured ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#57C76F]" /> Connected
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-amber-600" /> Env Credentials Needed
              </>
            )}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#E6DFD3]">
          <span className="text-[10px] font-bold uppercase text-[#6B7280]">Active Android Devices</span>
          <p className="text-xl font-bold text-[#FF6B00] mt-1">
            {deliveryLogs?.activeAndroidDevices || 0}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#E6DFD3]">
          <span className="text-[10px] font-bold uppercase text-[#6B7280]">Students Reachable via Push</span>
          <p className="text-xl font-bold text-[#1B1B1B] mt-1">
            {deliveryLogs?.uniqueStudentsWithPush || 0}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#E6DFD3]">
          <span className="text-[10px] font-bold uppercase text-[#6B7280]">Quick Presets</span>
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            <button
              type="button"
              onClick={() => applyTemplate('new_game')}
              className="px-2 py-1 rounded bg-[#FFF1E6] text-[#FF6B00] text-[10px] font-bold"
            >
              New Math Game
            </button>
            <button
              type="button"
              onClick={() => applyTemplate('app_update')}
              className="px-2 py-1 rounded bg-[#EEFBF1] text-[#2E8F43] text-[10px] font-bold"
            >
              App Update
            </button>
          </div>
        </div>
      </div>

      {/* Composer + Live Mobile Notification Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <form
          onSubmit={handleSubmitForm}
          className="xl:col-span-8 bg-white border border-[#E6DFD3] rounded-2xl p-5 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-[#EFEAE2] pb-3">
            <h3 className="text-sm font-bold text-[#1B1B1B] flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#FF6B00]" />
              {editingId ? 'Edit Announcement' : 'Compose Announcement / Push Campaign'}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetComposer}
                className="text-xs font-bold text-[#FF6B00]"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label text-xs">Notification Title</label>
              <input
                type="text"
                required
                maxLength={140}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., New Feature Available!"
                className="input-field"
              />
            </div>
            <div>
              <label className="label text-xs">Category</label>
              <select
                className="input-field"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label text-xs">Message</label>
            <textarea
              rows={3}
              required
              maxLength={2000}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Write the announcement or notification message..."
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label text-xs">Deep-Link Destination on Tap</label>
              <select
                className="input-field"
                value={form.deepLink}
                onChange={(e) => setForm({ ...form, deepLink: e.target.value })}
              >
                {DEEP_LINKS.map((dl) => (
                  <option key={dl.value} value={dl.value}>{dl.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label text-xs">Optional Image / Banner URL</label>
              <input
                type="text"
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                placeholder="https://... (optional)"
                className="input-field"
              />
            </div>
          </div>

          {/* Target Audience Controls */}
          <div className="p-4 rounded-xl bg-[#FFFDF8] border border-[#EFEAE2] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-[#1B1B1B]">Target Audience</label>
              <button
                type="button"
                onClick={handleCheckAudience}
                className="text-[11px] font-bold text-[#FF6B00] hover:underline inline-flex items-center gap-1"
              >
                <Users className="w-3.5 h-3.5" />
                Check Target Count
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { id: 'all', label: 'All Students' },
                { id: 'classes', label: 'Classes 3–10' },
                { id: 'selected_users', label: 'Selected / Individual' },
                { id: 'school', label: 'All School Track' },
                { id: 'college', label: 'All College Track' },
              ].map((aud) => (
                <button
                  key={aud.id}
                  type="button"
                  onClick={() => setForm({ ...form, targetAudience: aud.id })}
                  className={`px-3 py-2 rounded-lg text-xs font-bold border ${
                    form.targetAudience === aud.id
                      ? 'bg-[#1B1B1B] text-white border-[#1B1B1B]'
                      : 'bg-white text-[#5F584F] border-[#E6DFD3]'
                  }`}
                >
                  {aud.label}
                </button>
              ))}
            </div>

            {form.targetAudience === 'classes' && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[3, 4, 5, 6, 7, 8, 9, 10].map((cls) => {
                  const selected = form.targetClasses.includes(cls);
                  return (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => toggleClass(cls)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold ${
                        selected
                          ? 'bg-[#FF6B00] text-white'
                          : 'bg-white border border-[#E6DFD3] text-[#1B1B1B]'
                      }`}
                    >
                      Class {cls}
                    </button>
                  );
                })}
              </div>
            )}

            {(form.targetAudience === 'selected_users' || form.targetAudience === 'individual') && (
              <div className="space-y-2 relative">
                <input
                  type="text"
                  value={studentQuery}
                  onChange={(e) => setStudentQuery(e.target.value)}
                  placeholder="Search student by name, email or ACE ID to add..."
                  className="input-field bg-white"
                />
                {studentResults.length > 0 && (
                  <div className="bg-white border border-[#E6DFD3] rounded-xl shadow-md max-h-40 overflow-y-auto">
                    {studentResults.map((s) => (
                      <button
                        key={s._id}
                        type="button"
                        onClick={() => {
                          setForm((p) =>
                            p.recipientUsers.some((u) => u._id === s._id)
                              ? p
                              : { ...p, recipientUsers: [...p.recipientUsers, s] }
                          );
                          setStudentQuery('');
                          setStudentResults([]);
                        }}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-[#FFFDF8] border-b border-[#EFEAE2]"
                      >
                        <span className="font-bold">{s.name}</span> · {s.email} ({s.aceId || s.studentType})
                      </button>
                    ))}
                  </div>
                )}
                {form.recipientUsers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {form.recipientUsers.map((u) => (
                      <span
                        key={u._id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFF1E6] text-[#1B1B1B] text-[11px] font-bold"
                      >
                        {u.name}
                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              recipientUsers: p.recipientUsers.filter((x) => x._id !== u._id),
                            }))
                          }
                          className="text-red-600"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {audiencePreview && (
              <p className="text-[11px] font-semibold text-[#2E8F43]">
                Estimated Reach: {audiencePreview.totalTargetedStudents} eligible student(s) ·{' '}
                {audiencePreview.totalDeviceTokens} registered Android/device token(s)
              </p>
            )}
          </div>

          {/* Channels & Publish Scheduling */}
          <div className="flex flex-wrap items-center gap-5">
            <label className="flex items-center gap-2 text-xs font-bold text-[#1B1B1B]">
              <input
                type="checkbox"
                checked={form.sendPush}
                onChange={(e) => setForm({ ...form, sendPush: e.target.checked })}
              />
              Android FCM Push Notification
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-[#1B1B1B]">
              <input
                type="checkbox"
                checked={form.sendInApp}
                onChange={(e) => setForm({ ...form, sendInApp: e.target.checked })}
              />
              In-App Notification Centre
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-[#FF6B00]">
              <input
                type="checkbox"
                checked={form.isImportant}
                onChange={(e) => setForm({ ...form, isImportant: e.target.checked })}
              />
              Mark Important (High Priority)
            </label>
          </div>

          {!editingId && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="label text-xs">Publish Timing</label>
                <select
                  className="input-field"
                  value={form.publishMode}
                  onChange={(e) => setForm({ ...form, publishMode: e.target.value })}
                >
                  <option value="now">Publish &amp; Send Immediately</option>
                  <option value="schedule">Schedule for Later</option>
                  <option value="draft">Save as Draft</option>
                </select>
              </div>
              {form.publishMode === 'schedule' && (
                <div>
                  <label className="label text-xs">Scheduled Date &amp; Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={form.scheduledFor}
                    onChange={(e) => setForm({ ...form, scheduledFor: e.target.value })}
                    className="input-field"
                  />
                </div>
              )}
              <div className={form.publishMode === 'schedule' ? '' : 'sm:col-span-2 flex justify-end'}>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#FF6B00] hover:bg-[#E86100] text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-sm"
                >
                  {form.publishMode === 'schedule' ? (
                    <>
                      <CalendarClock className="w-4 h-4" />
                      Schedule Announcement
                    </>
                  ) : form.publishMode === 'draft' ? (
                    'Save Draft'
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Preview &amp; Publish Now
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {editingId && (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busy}
                className="px-6 py-2.5 rounded-xl bg-[#1B1B1B] text-white text-xs font-bold"
              >
                Save Announcement Changes
              </button>
            </div>
          )}
        </form>

        {/* Live Android Phone Preview Card */}
        <div className="xl:col-span-4 bg-[#1B1B1B] text-[#FFFDF8] rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF6B00] flex items-center gap-1.5">
                <Smartphone className="w-4 h-4" />
                Live Android Push Preview
              </span>
              {form.isImportant && (
                <span className="px-2 py-0.5 rounded-full bg-[#FF6B00] text-white text-[10px] font-bold">
                  IMPORTANT
                </span>
              )}
            </div>

            <div className="rounded-2xl bg-[#27221E] border border-white/10 p-4 space-y-2 shadow-lg">
              <div className="flex items-center justify-between text-[11px] text-[#C8C0B6]">
                <span className="flex items-center gap-1.5 font-bold">
                  <Bell className="w-3.5 h-3.5 text-[#FF6B00]" />
                  ACE · {form.category.replace('_', ' ')}
                </span>
                <span>now</span>
              </div>
              <p className="text-sm font-bold text-white leading-snug">
                {form.title || 'New Feature Available!'}
              </p>
              <p className="text-xs text-[#D5CEC4] leading-relaxed">
                {form.message ||
                  'Your notification body text will appear here on student Android devices and in their Notification Centre.'}
              </p>
              {form.imageUrl && (
                <img
                  src={form.imageUrl}
                  alt="Preview"
                  className="w-full h-28 object-cover rounded-xl border border-white/10 mt-2"
                />
              )}
              <p className="text-[10px] font-mono text-[#57C76F] pt-1">
                Tap opens: {form.deepLink}
              </p>
            </div>
          </div>

          <p className="text-[11px] text-[#A89E92]">
            Notice: Delivery statistics distinguish Firebase-accepted requests vs failed/invalid tokens rather than claiming guaranteed OS display when notifications are muted on a student device.
          </p>
        </div>
      </div>

      {/* Campaign History & Delivery Results */}
      <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-[#EFEAE2] flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#1B1B1B]">
            Announcements &amp; FCM Delivery Reports
          </h3>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="input-field py-1.5 px-3 w-auto text-xs"
          >
            <option value="all">Active (Non-Archived)</option>
            <option value="published">Published</option>
            <option value="scheduled">Scheduled</option>
            <option value="draft">Drafts</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFFDF8] border-b border-[#E6DFD3] text-[#6B7280] uppercase font-bold">
              <tr>
                <th className="p-3.5">Title &amp; Audience</th>
                <th className="p-3.5">Status / Timing</th>
                <th className="p-3.5">In-App &amp; Push Stats</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE2]">
              {loading ? (
                <tr><td colSpan={4} className="p-8 text-center">Loading campaigns...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={4} className="p-8 text-center text-[#6B7280]">No announcements found.</td></tr>
              ) : (
                items.map((a) => (
                  <tr key={a._id} className="hover:bg-[#FFFDF8]">
                    <td className="p-3.5 max-w-sm">
                      <div className="font-bold text-[#1B1B1B] flex items-center gap-1.5">
                        {a.isImportant && <span className="px-1.5 py-0.5 rounded bg-[#FF6B00] text-white text-[9px]">IMPORTANT</span>}
                        {a.title}
                      </div>
                      <p className="text-[11px] text-[#6B7280] line-clamp-2 mt-0.5">{a.message}</p>
                      <div className="text-[10px] font-mono text-[#5F584F] mt-1">
                        Target: {a.targetAudience}
                        {a.targetAudience === 'classes' && a.targetClasses?.length ? ` (Classes ${a.targetClasses.join(', ')})` : ''}
                      </div>
                    </td>
                    <td className="p-3.5 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          a.status === 'published'
                            ? 'bg-[#EEFBF1] text-[#2E8F43]'
                            : a.status === 'scheduled'
                            ? 'bg-blue-50 text-blue-700'
                            : a.status === 'failed'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {a.status}
                      </span>
                      <div className="text-[10px] text-[#6B7280] mt-1">
                        {a.sentAt
                          ? `Sent ${formatDate(a.sentAt)}`
                          : a.scheduledFor
                          ? `Due ${formatDate(a.scheduledFor)}`
                          : formatDate(a.createdAt)}
                      </div>
                    </td>
                    <td className="p-3.5 text-[11px]">
                      {a.status === 'published' ? (
                        <div className="space-y-0.5">
                          <div>Students: <strong>{a.deliveryStats?.totalTargetedStudents || 0}</strong> · In-App: <strong>{a.deliveryStats?.inAppCreated || 0}</strong></div>
                          <div>
                            FCM Tokens: <strong>{a.deliveryStats?.totalDeviceTokens || 0}</strong> ·{' '}
                            <span className="text-[#2E8F43] font-bold">Accepted {a.deliveryStats?.pushAcceptedCount || 0}</span> ·{' '}
                            <span className="text-red-600 font-bold">Failed {a.deliveryStats?.pushFailedCount || 0}</span> ·{' '}
                            <span>Pruned {a.deliveryStats?.invalidTokensRemoved || 0}</span>
                          </div>
                        </div>
                      ) : (
                        <span className="text-[#9B9388]">Pending send</span>
                      )}
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap space-x-1.5">
                      {(a.status === 'draft' || a.status === 'scheduled') && (
                        <button
                          type="button"
                          onClick={async () => {
                            await sendAdminAnnouncementNow(a._id, true);
                            toast.success('Announcement dispatched');
                            loadAll();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#FF6B00] text-white text-[10px] font-bold"
                        >
                          Send Now
                        </button>
                      )}
                      {a.deliveryErrors?.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setDetailCampaign(a)}
                          className="px-2 py-1 rounded-lg border border-red-200 text-red-600 text-[10px] font-bold"
                        >
                          Errors ({a.deliveryErrors.length})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(a._id);
                          setForm({
                            title: a.title,
                            message: a.message,
                            category: a.category,
                            targetAudience: a.targetAudience,
                            targetClasses: a.targetClasses || [],
                            recipientUsers: [],
                            imageUrl: a.imageUrl || '',
                            deepLink: a.deepLink || '/dashboard/notifications',
                            isImportant: Boolean(a.isImportant),
                            sendPush: a.sendPush !== false,
                            sendInApp: a.sendInApp !== false,
                            publishMode: a.status === 'scheduled' ? 'schedule' : 'draft',
                            scheduledFor: '',
                          });
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="p-1.5 rounded-lg border border-[#E6DFD3]"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {!a.isArchived && (
                        <button
                          type="button"
                          onClick={async () => {
                            await archiveAdminAnnouncement(a._id);
                            toast.success('Announcement archived');
                            loadAll();
                          }}
                          title="Archive"
                          className="p-1.5 rounded-lg border border-[#E6DFD3] text-[#6B7280]"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(a._id)}
                        className="p-1.5 rounded-lg border border-[#E6DFD3] text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={(p) => setPage(p)} />

      {/* Confirmation Dialog for Bulk Push Campaigns */}
      <ConfirmDialog
        isOpen={confirmSendModal}
        onClose={() => setConfirmSendModal(false)}
        onConfirm={() => dispatchCreate(true)}
        title="Confirm Bulk Notification Broadcast"
        message={`Send "${form.title}" to ${audiencePreview?.totalTargetedStudents || 0} targeted student(s) (${audiencePreview?.totalDeviceTokens || 0} registered push devices)?`}
        confirmText="Send Now"
        loading={busy}
      />

      <ConfirmDialog
        isOpen={!!confirmDeleteId}
        onClose={() => setConfirmDeleteId(null)}
        onConfirm={async () => {
          await deleteAdminAnnouncement(confirmDeleteId);
          setConfirmDeleteId(null);
          toast.success('Announcement deleted');
          loadAll();
        }}
        title="Delete Announcement"
        message="Permanently delete this announcement campaign record?"
        confirmText="Delete"
      />

      <Modal
        isOpen={!!detailCampaign}
        onClose={() => setDetailCampaign(null)}
        title="FCM Delivery Error Summary"
        maxWidth="max-w-lg"
      >
        <div className="space-y-2 text-xs">
          {(detailCampaign?.deliveryErrors || []).map((err, i) => (
            <div key={i} className="p-3 rounded-xl bg-red-50 border border-red-200">
              <div className="font-mono font-bold text-red-700">
                {err.code} ({err.tokenSuffix})
              </div>
              <p className="text-red-600 mt-0.5">{err.message}</p>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  Mail,
  Package,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  UserCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../../components/common/Modal';
import { useAuth } from '../../context/AuthContext';
import { changePassword, forgotPassword } from '../../services/authService';
import { getMyProfile, updateProfile } from '../../services/profileService';
import { getTransactions } from '../../services/gamificationService';
import { getOrders } from '../../services/storeService';
import {
  deleteNotification,
  getNotifications,
  markAllRead,
  markRead,
} from '../../services/notificationService';

function maskEmail(email = '') {
  const str = String(email || '').trim();
  const atIdx = str.indexOf('@');
  if (atIdx <= 2) return str;
  const prefix = str.slice(0, Math.min(5, Math.max(2, atIdx - 3)));
  const stars = '*'.repeat(Math.max(3, atIdx - prefix.length));
  return `${prefix}${stars}${str.slice(atIdx)}`;
}

const ORDER_STATUS_STYLES = {
  completed: 'bg-[#F3FBF3] text-[#2F8A43] border-[#57C76F]/35',
  processing: 'bg-[#FFF7EA] text-[#B45309] border-[#F59E0B]/35',
  pending: 'bg-[#FAF3E8] text-[#8A6E4E] border-[#9F8566]/35',
  cancelled: 'bg-red-50 text-red-600 border-red-200',
};

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState('account');

  // Live workspace data
  const [profile, setProfile] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [orders, setOrders] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loadingTab, setLoadingTab] = useState(false);

  // Account row interactivity
  const [revealEmail, setRevealEmail] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  // Phone Modal
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneSaving, setPhoneSaving] = useState(false);

  // Password Modal
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPassText, setShowPassText] = useState(false);
  const [passLoading, setPassLoading] = useState(false);
  const [recoverySending, setRecoverySending] = useState(false);

  // Privacy saving
  const [privacySaving, setPrivacySaving] = useState(false);
  const [locationInput, setLocationInput] = useState('');
  const [timezoneInput, setTimezoneInput] = useState('');

  // Danger Zone Modal
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const loadSettingsData = useCallback(async () => {
    try {
      setLoadingTab(true);
      const [profRes, txRes, ordRes, notifRes] = await Promise.allSettled([
        getMyProfile(),
        getTransactions({ limit: 15 }),
        getOrders(),
        getNotifications({ limit: 20 }),
      ]);

      if (profRes.status === 'fulfilled') {
        const p = profRes.value?.data?.data || profRes.value?.data || null;
        setProfile(p);
        setPhoneInput(p?.phone || '');
        setLocationInput(p?.location || '');
        setTimezoneInput(p?.timezone || '');
      }
      if (txRes.status === 'fulfilled') {
        const list = txRes.value?.data?.data?.transactions || txRes.value?.data?.data || [];
        setTransactions(Array.isArray(list) ? list : []);
      }
      if (ordRes.status === 'fulfilled') {
        const list = ordRes.value?.data?.data?.orders || ordRes.value?.data?.data || [];
        setOrders(Array.isArray(list) ? list : []);
      }
      if (notifRes.status === 'fulfilled') {
        const list = notifRes.value?.data?.data?.notifications || notifRes.value?.data?.data || [];
        setNotifications(Array.isArray(list) ? list : []);
      }
    } finally {
      setLoadingTab(false);
    }
  }, []);

  useEffect(() => {
    loadSettingsData();
  }, [loadSettingsData]);

  const handleCopy = (label, value) => {
    if (!value) return;
    navigator.clipboard.writeText(String(value));
    setCopiedKey(label);
    toast.success(`${label} copied`);
    setTimeout(() => setCopiedKey(''), 1800);
  };

  const handleSavePhone = async (e) => {
    e.preventDefault();
    try {
      setPhoneSaving(true);
      const res = await updateProfile({ phone: phoneInput.trim() });
      const updated = res.data?.data || { ...profile, phone: phoneInput.trim() };
      setProfile((prev) => ({ ...(prev || {}), ...updated, phone: phoneInput.trim() }));
      toast.success('Phone number updated');
      setShowPhoneModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update phone number.');
    } finally {
      setPhoneSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmNewPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }

    try {
      setPassLoading(true);
      await changePassword({ currentPassword, newPassword });
      toast.success('Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setShowPasswordModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setPassLoading(false);
    }
  };

  const handleSendRecoveryEmail = async () => {
    if (!user?.email) return;
    try {
      setRecoverySending(true);
      await forgotPassword({ email: user.email });
      toast.success(`Password recovery email sent to ${maskEmail(user.email)}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send recovery email.');
    } finally {
      setRecoverySending(false);
    }
  };

  const handleTogglePublicPortfolio = async () => {
    const nextPublic = !(profile?.isPublic ?? true);
    try {
      setPrivacySaving(true);
      await updateProfile({ isPublic: nextPublic });
      setProfile((prev) => ({ ...(prev || {}), isPublic: nextPublic }));
      if (refreshUser) refreshUser();
      toast.success(
        nextPublic
          ? 'Public portfolio & QR profile is now visible'
          : 'Public portfolio is now private'
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update visibility');
    } finally {
      setPrivacySaving(false);
    }
  };

  const handleSavePrivacyRegion = async (e) => {
    e.preventDefault();
    try {
      setPrivacySaving(true);
      await updateProfile({
        location: locationInput.trim(),
        timezone: timezoneInput.trim(),
      });
      setProfile((prev) => ({
        ...(prev || {}),
        location: locationInput.trim(),
        timezone: timezoneInput.trim(),
      }));
      toast.success('Location & region preferences saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save preferences');
    } finally {
      setPrivacySaving(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Failed to update notifications');
    }
  };

  const handleMarkSingleRead = async (id) => {
    try {
      await markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch {
      // ignore silently
    }
  };

  const handleDeleteNotification = async (id) => {
    try {
      await deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      toast.success('Notification removed');
    } catch {
      toast.error('Failed to delete notification');
    }
  };

  const navItems = useMemo(
    () => [
      { id: 'account', label: 'Account' },
      { id: 'privacy', label: 'Privacy' },
      { id: 'coins', label: 'ACE Coins' },
      { id: 'orders', label: 'Orders' },
      { id: 'notifications', label: 'Notifications' },
    ],
    []
  );

  const publicProfileUrl =
    typeof window !== 'undefined' && user?.username
      ? `${window.location.origin}/u/${user.username}`
      : '';

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="max-w-6xl mx-auto py-2 sm:py-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* ─── Left Settings Navigation Rail (Matching Uploaded Reference) ───── */}
        <aside className="lg:col-span-3 space-y-5">
          <div>
            <h1 className="text-2xl sm:text-[1.75rem] font-bold text-[#1C1814] tracking-tight">
              Settings
            </h1>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0 hide-scrollbar">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-between whitespace-nowrap text-left px-3.5 py-2.5 rounded-xl text-sm transition-colors cursor-pointer shrink-0 ${
                    active
                      ? 'bg-[#EFE9DF] text-[#171310] font-semibold'
                      : 'text-[#6B645C] hover:text-[#171310] hover:bg-[#FAF7F2] font-medium'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'notifications' && unreadCount > 0 && (
                    <span className="ml-2 px-1.5 py-0.5 rounded-full bg-[#FF6B00] text-white text-[10px] font-bold leading-none">
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="hidden lg:block my-2 border-t border-[#EAE2D6]" />

            <Link
              to="/dashboard/profile"
              className="flex items-center justify-between whitespace-nowrap px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#6B645C] hover:text-[#171310] hover:bg-[#FAF7F2] transition-colors shrink-0"
            >
              <span>Profile Settings</span>
              <ExternalLink className="w-3.5 h-3.5 ml-2 opacity-70" />
            </Link>
          </nav>
        </aside>

        {/* ─── Right Settings Workspace Content ────────────────────────────── */}
        <div className="lg:col-span-9 space-y-8">
          {/* ══════════════════ TAB 1: ACCOUNT ══════════════════ */}
          {activeTab === 'account' && (
            <>
              {/* Section: General */}
              <section className="space-y-3">
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-[#171310]">
                    General
                  </h2>
                  <p className="text-xs text-[#7A7168] mt-0.5">
                    You can sign in using your registered email or view your ACE student identity.
                  </p>
                </div>

                {/* Clean Row-Divided Card (Exact Reference Structure) */}
                <div className="rounded-2xl bg-white border border-[#E6DFD3] shadow-sm divide-y divide-[#EFEAE2] overflow-hidden">
                  {/* Row 1: ACE ID */}
                  <button
                    type="button"
                    onClick={() => handleCopy('ACE ID', user?.aceId || user?.username)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#FAF7F2]/80 transition-colors text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <UserCheck className="w-4 h-4 text-[#8E857B] shrink-0" />
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <span className="text-sm font-semibold text-[#171310]">
                          ACE ID
                        </span>
                        <span className="text-xs sm:text-sm font-mono text-[#7A7168]">
                          {user?.aceId || 'Pending'}
                        </span>
                        {user?.username && (
                          <span className="text-[11px] text-[#9F8566] font-medium">
                            @{user.username}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-[#8E857B] group-hover:text-[#171310] transition-colors shrink-0">
                      {copiedKey === 'ACE ID' ? (
                        <Check className="w-4 h-4 text-[#57C76F]" />
                      ) : (
                        <ArrowRight className="w-4 h-4" />
                      )}
                    </span>
                  </button>

                  {/* Row 2: Email */}
                  <button
                    type="button"
                    onClick={() => setRevealEmail((prev) => !prev)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#FAF7F2]/80 transition-colors text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <Mail className="w-4 h-4 text-[#8E857B] shrink-0" />
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
                        <span className="text-sm font-semibold text-[#171310]">
                          Email
                        </span>
                        <span className="text-xs sm:text-sm text-[#7A7168] truncate">
                          {revealEmail ? user?.email : maskEmail(user?.email)}
                        </span>
                        {user?.emailVerified && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F3FBF3] border border-[#57C76F]/30 text-[10px] font-bold text-[#2F8A43]">
                            Verified
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-[#8E857B] group-hover:text-[#171310] transition-colors shrink-0 flex items-center gap-1.5">
                      <span className="text-[11px] hidden sm:inline">
                        {revealEmail ? 'Hide' : 'Show'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </button>

                  {/* Row 3: Phone Number */}
                  <button
                    type="button"
                    onClick={() => setShowPhoneModal(true)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#FAF7F2]/80 transition-colors text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <Phone className="w-4 h-4 text-[#8E857B] shrink-0" />
                      <div className="flex items-baseline gap-2.5">
                        <span className="text-sm font-semibold text-[#171310]">
                          Phone Number
                        </span>
                        <span
                          className={`text-xs sm:text-sm ${
                            profile?.phone ? 'text-[#5C544B]' : 'text-[#9A9187]'
                          }`}
                        >
                          {profile?.phone || 'Not Set'}
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#8E857B] group-hover:text-[#171310] transition-colors shrink-0" />
                  </button>

                  {/* Row 4: Password */}
                  <button
                    type="button"
                    onClick={() => setShowPasswordModal(true)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#FAF7F2]/80 transition-colors text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <KeyRound className="w-4 h-4 text-[#8E857B] shrink-0" />
                      <div className="flex items-baseline gap-2.5">
                        <span className="text-sm font-semibold text-[#171310]">
                          Password
                        </span>
                        <span className="text-xs sm:text-sm text-[#7A7168]">
                          Configured
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#8E857B] group-hover:text-[#171310] transition-colors shrink-0" />
                  </button>
                </div>
              </section>

              {/* Section: Security / Verification Card (Mirrors Two-Step Authentication Card) */}
              <section className="space-y-3">
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-[#171310]">
                    Security &amp; Recovery
                  </h2>
                  <p className="text-xs text-[#7A7168] mt-0.5">
                    Protect your student workspace with verified email OTP recovery and password controls.
                  </p>
                </div>

                <div className="rounded-2xl bg-white border border-[#E6DFD3] shadow-sm p-8 sm:p-10 text-center flex flex-col items-center">
                  <div className="w-12 h-12 rounded-2xl bg-[#FAF3E8] border border-[#E6D7C3] flex items-center justify-center mb-4">
                    <ShieldCheck
                      className={`w-6 h-6 ${
                        user?.emailVerified ? 'text-[#57C76F]' : 'text-[#9F8566]'
                      }`}
                    />
                  </div>
                  <h3 className="text-base font-bold text-[#171310]">
                    {user?.emailVerified
                      ? 'Verified recovery email is active'
                      : 'Protect your account recovery'}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#6E655B] mt-1.5 max-w-md leading-relaxed">
                    Your account uses email verification and one-time recovery codes so you can safely reset your password anytime.
                  </p>

                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setShowPasswordModal(true)}
                      className="px-5 py-2.5 rounded-xl bg-[#171310] hover:bg-[#2B231C] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer"
                    >
                      Change Password
                    </button>
                    <button
                      type="button"
                      disabled={recoverySending}
                      onClick={handleSendRecoveryEmail}
                      className="px-5 py-2.5 rounded-xl bg-[#FAF7F2] hover:bg-[#EFE9DF] border border-[#DCD2C3] text-[#171310] text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {recoverySending ? 'Sending Email...' : 'Send Recovery Email'}
                    </button>
                  </div>
                </div>
              </section>

              {/* Danger Zone */}
              <section className="rounded-2xl bg-red-50/35 border border-red-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-red-600 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-500" />
                    Delete Account
                  </h3>
                  <p className="text-xs text-[#6B7280] mt-1">
                    Permanently remove your student account, badges, and public portfolio.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsDeleteModalOpen(true)}
                  className="btn-danger !py-2 !px-4 !text-xs whitespace-nowrap self-start sm:self-auto"
                >
                  Delete Account
                </button>
              </section>
            </>
          )}

          {/* ══════════════════ TAB 2: PRIVACY ══════════════════ */}
          {activeTab === 'privacy' && (
            <section className="space-y-6">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-[#171310]">
                  Privacy &amp; Visibility
                </h2>
                <p className="text-xs text-[#7A7168] mt-0.5">
                  Control how your portfolio and student profile appear when shared publicly.
                </p>
              </div>

              <div className="rounded-2xl bg-white border border-[#E6DFD3] shadow-sm divide-y divide-[#EFEAE2] overflow-hidden">
                <div className="p-5 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <Globe className="w-4 h-4 text-[#9F8566] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-[#171310]">
                        Public Portfolio &amp; QR Scan Access
                      </p>
                      <p className="text-xs text-[#7A7168] mt-0.5">
                        Allow anyone with your profile link or QR code to view your verified portfolio.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={privacySaving}
                    onClick={handleTogglePublicPortfolio}
                    aria-pressed={profile?.isPublic ?? true}
                    className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
                      profile?.isPublic ?? true ? 'bg-[#57C76F]' : 'bg-[#D6CFC5]'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                        profile?.isPublic ?? true ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                {publicProfileUrl && (
                  <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAF7F2]/60">
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#8E857B] block">
                        Shareable Profile URL
                      </span>
                      <span className="text-xs sm:text-sm font-mono text-[#171310] truncate block mt-0.5">
                        {publicProfileUrl}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopy('Portfolio URL', publicProfileUrl)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#DCD2C3] text-xs font-semibold text-[#171310] hover:border-[#9F8566] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </button>
                      <Link
                        to={`/u/${user?.username}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#171310] text-white text-xs font-semibold"
                      >
                        <span>Open</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <form
                onSubmit={handleSavePrivacyRegion}
                className="rounded-2xl bg-white border border-[#E6DFD3] shadow-sm p-6 space-y-4"
              >
                <h3 className="text-sm font-bold text-[#171310]">
                  Display Region &amp; Timezone
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">City / Region</label>
                    <input
                      type="text"
                      value={locationInput}
                      onChange={(e) => setLocationInput(e.target.value)}
                      placeholder="e.g. New Delhi, India"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label">Timezone</label>
                    <input
                      type="text"
                      value={timezoneInput}
                      onChange={(e) => setTimezoneInput(e.target.value)}
                      placeholder="e.g. Asia/Kolkata"
                      className="input-field"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={privacySaving}
                    className="btn-primary !py-2 !px-5 !text-xs"
                  >
                    {privacySaving ? 'Saving...' : 'Save Preferences'}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* ══════════════════ TAB 3: ACE COINS ══════════════════ */}
          {activeTab === 'coins' && (
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-[#171310]">
                    ACE Coins
                  </h2>
                  <p className="text-xs text-[#7A7168] mt-0.5">
                    Track coins earned from daily streaks, solves, and projects or spent in the Store.
                  </p>
                </div>
                <Link
                  to="/dashboard/store"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#171310] text-white text-xs font-semibold self-start"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-[#FF6B00]" />
                  Visit ACE Store
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-[#171310] text-[#F7F4EE] p-6 border border-[#2E251D]">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#D8B692]">
                    Available Balance
                  </span>
                  <div className="mt-2 flex items-baseline gap-2">
                    <Coins className="w-5 h-5 text-[#FF6B00]" />
                    <span className="text-3xl font-black font-mono">
                      {(user?.tokenBalance || 0).toLocaleString()}
                    </span>
                    <span className="text-xs text-[#C7BFB5] font-semibold">ACE Coins</span>
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-[#E6DFD3] p-6">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#8E857B]">
                    Mastery Progress
                  </span>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-3xl font-black font-mono text-[#171310]">
                      {(user?.xp || 0).toLocaleString()}
                    </span>
                    <span className="text-xs font-bold text-[#57C76F]">
                      XP · Lvl {user?.level || 1} ({user?.levelName || 'Beginner'})
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#E6DFD3] shadow-sm overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#EFEAE2] flex items-center justify-between">
                  <span className="text-sm font-bold text-[#171310]">Recent Coin Activity</span>
                  {loadingTab && <span className="text-xs text-[#8E857B]">Syncing...</span>}
                </div>
                {transactions.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#7A7168]">
                    No ACE Coin transactions recorded yet. Complete goals or maintain streaks to earn rewards.
                  </div>
                ) : (
                  <div className="divide-y divide-[#EFEAE2]">
                    {transactions.map((tx) => {
                      const isPositive = tx.type === 'earned' || tx.type === 'refunded';
                      return (
                        <div
                          key={tx._id}
                          className="px-5 py-3.5 flex items-center justify-between gap-4 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-[#171310]">{tx.reason}</p>
                            <p className="text-[11px] text-[#8E857B] mt-0.5">
                              {new Date(tx.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <span
                            className={`font-mono font-bold whitespace-nowrap ${
                              isPositive ? 'text-[#2F8A43]' : 'text-[#FF6B00]'
                            }`}
                          >
                            {isPositive ? '+' : '-'}
                            {tx.amount} ACE Coins
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ══════════════════ TAB 4: ORDERS ══════════════════ */}
          {activeTab === 'orders' && (
            <section className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-[#171310]">
                    Orders
                  </h2>
                  <p className="text-xs text-[#7A7168] mt-0.5">
                    Merchandise and rewards redeemed with your ACE Coins.
                  </p>
                </div>
                <Link
                  to="/dashboard/store"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#171310] text-white text-xs font-semibold self-start"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-[#FF6B00]" />
                  Browse Store
                </Link>
              </div>

              <div className="rounded-2xl bg-white border border-[#E6DFD3] shadow-sm overflow-hidden">
                {orders.length === 0 ? (
                  <div className="p-10 text-center space-y-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] flex items-center justify-center mx-auto">
                      <Package className="w-5 h-5 text-[#9F8566]" />
                    </div>
                    <p className="text-sm font-semibold text-[#171310]">No orders yet</p>
                    <p className="text-xs text-[#7A7168] max-w-sm mx-auto">
                      When you redeem ACE Store gear or collectibles with your coins, your orders will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#EFEAE2]">
                    {orders.map((order) => (
                      <div
                        key={order._id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3.5">
                          <div className="w-12 h-12 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] flex items-center justify-center overflow-hidden shrink-0">
                            {order.product?.image ? (
                              <img
                                src={order.product.image}
                                alt={order.product?.name || 'ACE Store Item'}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Package className="w-5 h-5 text-[#9F8566]" />
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[#171310]">
                              {order.product?.name || 'ACE Store Reward'}
                            </p>
                            <p className="text-xs text-[#7A7168] mt-0.5">
                              {new Date(order.createdAt).toLocaleDateString()} ·{' '}
                              <span className="font-mono font-semibold text-[#9F8566]">
                                {order.tokensSpent} ACE Coins
                              </span>
                            </p>
                          </div>
                        </div>

                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border self-start sm:self-center ${
                            ORDER_STATUS_STYLES[order.status] || ORDER_STATUS_STYLES.pending
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ══════════════════ TAB 5: NOTIFICATIONS ══════════════════ */}
          {activeTab === 'notifications' && (
            <section className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-[#171310]">
                    Notifications
                  </h2>
                  <p className="text-xs text-[#7A7168] mt-0.5">
                    Alerts for badge unlocks, streak milestones, and store order updates.
                  </p>
                </div>

                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#EFE9DF] border border-[#DCD2C3] text-xs font-semibold text-[#171310] cursor-pointer self-start"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#57C76F]" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="rounded-2xl bg-white border border-[#E6DFD3] shadow-sm overflow-hidden">
                {notifications.length === 0 ? (
                  <div className="p-10 text-center space-y-2">
                    <Bell className="w-7 h-7 text-[#9F8566] mx-auto" />
                    <p className="text-sm font-semibold text-[#171310]">All caught up</p>
                    <p className="text-xs text-[#7A7168]">
                      New streak, badge, and order updates will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#EFEAE2]">
                    {notifications.map((n) => (
                      <div
                        key={n._id}
                        className={`p-4 sm:p-5 flex items-start justify-between gap-4 ${
                          n.isRead ? 'bg-white' : 'bg-[#FAF7F2]'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                              n.isRead ? 'bg-[#D8CFC3]' : 'bg-[#FF6B00]'
                            }`}
                          />
                          <div>
                            <p className="text-sm font-semibold text-[#171310]">
                              {n.title || 'Workspace Update'}
                            </p>
                            {n.message && (
                              <p className="text-xs text-[#6E655B] mt-0.5 leading-relaxed">
                                {n.message}
                              </p>
                            )}
                            <span className="text-[10px] text-[#9A9187] mt-1 block">
                              {new Date(n.createdAt).toLocaleString()}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {!n.isRead && (
                            <button
                              type="button"
                              onClick={() => handleMarkSingleRead(n._id)}
                              title="Mark as read"
                              className="p-1.5 rounded-lg text-[#57C76F] hover:bg-[#F3FBF3] cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteNotification(n._id)}
                            title="Delete"
                            className="p-1.5 rounded-lg text-[#8E857B] hover:text-red-500 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* ─── Edit Phone Modal ───────────────────────────────────────────────── */}
      <Modal
        isOpen={showPhoneModal}
        onClose={() => setShowPhoneModal(false)}
        title="Update Phone Number"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSavePhone} className="space-y-4">
          <div>
            <label className="label">Phone Number</label>
            <div className="relative">
              <Phone className="w-4 h-4 text-[#8E857B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="+91 98765 43210"
                className="input-field pl-10"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-[#E6DFD3]">
            <button
              type="button"
              onClick={() => setShowPhoneModal(false)}
              className="btn-secondary !py-2.5 !px-4 !text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={phoneSaving}
              className="btn-primary !py-2.5 !px-5 !text-xs"
            >
              {phoneSaving ? 'Saving...' : 'Save Phone'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── Change Password Modal ──────────────────────────────────────────── */}
      <Modal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        title="Change Password"
        maxWidth="max-w-md"
      >
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <label className="label">Current Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#8E857B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassText ? 'text' : 'password'}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="input-field pl-10 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassText((p) => !p)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B7280]"
              >
                {showPassText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="label">New Password</label>
            <input
              type={showPassText ? 'text' : 'password'}
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 6 characters"
              className="input-field"
            />
          </div>

          <div>
            <label className="label">Confirm New Password</label>
            <input
              type={showPassText ? 'text' : 'password'}
              required
              minLength={6}
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className="input-field"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-[#E6DFD3]">
            <button
              type="button"
              onClick={() => setShowPasswordModal(false)}
              className="btn-secondary !py-2.5 !px-4 !text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={passLoading}
              className="btn-primary !py-2.5 !px-5 !text-xs"
            >
              {passLoading ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── Delete Account Modal ───────────────────────────────────────────── */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Confirm Account Deletion"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#6B7280]">
            Are you sure you want to delete your ACE student account? All earned XP, streaks, badges,
            and your public portfolio will be permanently removed.
          </p>
          <div className="flex justify-end gap-3 pt-4 border-t border-[#E6DFD3]">
            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(false)}
              className="btn-secondary !py-2.5 !px-5 !text-sm"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                toast.success('Account deletion request submitted.');
                setIsDeleteModalOpen(false);
              }}
              className="btn-danger !py-2.5 !px-5 !text-sm"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

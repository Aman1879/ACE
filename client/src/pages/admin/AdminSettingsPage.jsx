import React, { useEffect, useState } from 'react';
import { Lock, Save, ShieldCheck, User } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getAdminMe,
  updateAdminPassword,
  updateAdminProfile,
} from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';

export default function AdminSettingsPage() {
  const { updateUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    phone: '',
    bio: '',
    avatar: '',
  });
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    getAdminMe()
      .then((res) => {
        const d = res.data?.data;
        if (d) {
          setProfileForm({
            name: d.name || '',
            email: d.email || '',
            phone: d.profile?.phone || '',
            bio: d.profile?.bio || '',
            avatar: d.avatar || '',
          });
        }
      })
      .catch(() => toast.error('Could not load admin details'))
      .finally(() => setLoading(false));
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      const res = await updateAdminProfile({
        name: profileForm.name,
        phone: profileForm.phone,
        bio: profileForm.bio,
        avatar: profileForm.avatar,
      });
      updateUser({ name: res.data?.data?.name, avatar: res.data?.data?.avatar });
      toast.success('Admin profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters long');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    try {
      setSavingPw(true);
      const res = await updateAdminPassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      if (res.data?.data?.token) {
        localStorage.setItem('ace_token', res.data.data.token);
      }
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password rotated cleanly and logged');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update password');
    } finally {
      setSavingPw(false);
    }
  };

  if (loading) {
    return <p className="text-xs text-[#6B7280] py-8">Loading administrator settings...</p>;
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1B1B1B]">
          Admin Account &amp; Security
        </h1>
        <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
          Update Super Admin profile metadata or rotate your password (other sessions invalidate automatically).
        </p>
      </div>

      <form
        onSubmit={handleSaveProfile}
        className="bg-white border border-[#E6DFD3] rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm"
      >
        <div className="flex items-center justify-between border-b border-[#EFEAE2] pb-3">
          <h3 className="text-sm font-bold text-[#1B1B1B] flex items-center gap-2">
            <User className="w-4 h-4 text-[#FF6B00]" />
            Administrator Profile
          </h3>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EEFBF1] text-[#2E8F43] text-[10px] font-bold">
            <ShieldCheck className="w-3 h-3" />
            Protected Account
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label text-xs">Display Name</label>
            <input
              type="text"
              required
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label text-xs">Admin Email</label>
            <input
              type="email"
              disabled
              value={profileForm.email}
              className="input-field bg-[#FAF7F2] text-[#6B7280]"
            />
          </div>
          <div>
            <label className="label text-xs">Contact Phone</label>
            <input
              type="text"
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label text-xs">Avatar URL (optional)</label>
            <input
              type="text"
              value={profileForm.avatar}
              onChange={(e) => setProfileForm({ ...profileForm, avatar: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label text-xs">Role Bio / Notes</label>
            <textarea
              rows={2}
              value={profileForm.bio}
              onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B1B1B] text-white text-xs font-bold hover:bg-[#332E29]"
          >
            <Save className="w-3.5 h-3.5" />
            {savingProfile ? 'Saving...' : 'Update Profile'}
          </button>
        </div>
      </form>

      <form
        onSubmit={handleUpdatePassword}
        className="bg-white border border-[#E6DFD3] rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm"
      >
        <div className="border-b border-[#EFEAE2] pb-3">
          <h3 className="text-sm font-bold text-[#1B1B1B] flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#FF6B00]" />
            Rotate Administrator Password
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="label text-xs">Current Password</label>
            <input
              type="password"
              required
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label text-xs">New Password (min 8)</label>
            <input
              type="password"
              required
              minLength={8}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label text-xs">Confirm Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPw}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF6B00] text-white text-xs font-bold hover:bg-[#E86100]"
          >
            <Lock className="w-3.5 h-3.5" />
            {savingPw ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}

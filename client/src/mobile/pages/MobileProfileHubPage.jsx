import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart2,
  BookOpen,
  Briefcase,
  Camera,
  ChevronRight,
  Code2,
  Coins,
  CreditCard,
  Crown,
  Edit3,
  FileText,
  Flame,
  FolderOpen,
  Globe,
  HelpCircle,
  LogOut,
  Mail,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  StickyNote,
  Target,
  Trophy,
  User as UserIcon,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getMyProfile, updateProfile, uploadAvatar } from '../../services/profileService';
import Avatar from '../../components/common/Avatar';
import AvatarCropModal from '../../components/profile/AvatarCropModal';
import VirtualIdCard from '../../components/profile/VirtualIdCard';
import { SCHOOL_BOARDS, SCHOOL_GRADES, GRADUATION_YEARS } from '../../data/indianInstitutions';
import { normalizeClassNumber } from '../../data/schoolQuestionBank';
import {
  MobileBottomSheet,
  MobileErrorState,
  MobilePullToRefresh,
  MobileSkeletonCard,
} from '../components/MobileUI';

export default function MobileProfileHubPage() {
  const { user, loadUser, logout } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [profileData, setProfileData] = useState(null);

  // Modals & sheets
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [idCardSheetOpen, setIdCardSheetOpen] = useState(false);
  const [helpSheetOpen, setHelpSheetOpen] = useState(false);
  const [cropTargetFile, setCropTargetFile] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [formState, setFormState] = useState({
    name: '',
    bio: '',
    college: '',
    schoolName: '',
    grade: '3',
    board: 'CBSE',
    degree: '',
    branch: '',
    graduationYear: '2026',
    city: '',
    state: '',
    phone: '',
    github: '',
    linkedin: '',
  });

  const isSchoolStudent = String(user?.studentType || profileData?.studentType || '')
    .toLowerCase()
    .includes('school');

  const fetchProfile = useCallback(async (isRefresh = false) => {
    try {
      setError('');
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const res = await getMyProfile();
      const raw = res?.data?.data || res?.data || {};
      const prof = raw.profile || raw;
      setProfileData(prof);

      setFormState({
        name: raw.user?.name || user?.name || prof?.name || '',
        bio: prof?.bio || '',
        college: prof?.college || user?.college || '',
        schoolName: prof?.schoolName || prof?.college || '',
        grade: String(normalizeClassNumber(prof?.grade || user?.grade || '3')),
        board: prof?.board || user?.board || 'CBSE',
        degree: prof?.degree || '',
        branch: prof?.branch || '',
        graduationYear: String(prof?.graduationYear || '2026'),
        city: prof?.city || '',
        state: prof?.state || '',
        phone: prof?.phone || '',
        github: prof?.socialLinks?.github || prof?.github || '',
        linkedin: prof?.socialLinks?.linkedin || prof?.linkedin || '',
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load profile details.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    fetchProfile(false);
  }, [fetchProfile]);

  const handleSelectRawFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please pick a valid PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      toast.error('Image must be smaller than 12 MB.');
      return;
    }
    setCropTargetFile(file);
  };

  const handleUploadCroppedAvatar = async (croppedFile) => {
    try {
      setUploadingPhoto(true);
      const data = new FormData();
      data.append('avatar', croppedFile);
      await uploadAvatar(data);
      setCropTargetFile(null);
      toast.success('Profile photo updated!');
      await Promise.all([loadUser(), fetchProfile(true)]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not upload profile photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      const location = [formState.city.trim(), formState.state.trim()]
        .filter(Boolean)
        .join(', ');

      await updateProfile({
        name: formState.name.trim(),
        bio: formState.bio.trim(),
        college: isSchoolStudent ? formState.schoolName.trim() : formState.college.trim(),
        schoolName: isSchoolStudent ? formState.schoolName.trim() : '',
        grade: isSchoolStudent ? String(formState.grade) : undefined,
        board: isSchoolStudent ? formState.board : undefined,
        degree: isSchoolStudent ? `Class ${formState.grade}` : formState.degree.trim(),
        branch: isSchoolStudent ? formState.board : formState.branch.trim(),
        graduationYear: isSchoolStudent ? undefined : Number(formState.graduationYear) || 2026,
        city: formState.city.trim(),
        state: formState.state.trim(),
        location,
        phone: formState.phone.trim(),
        socialLinks: {
          github: formState.github.trim(),
          linkedin: formState.linkedin.trim(),
        },
      });
      setEditSheetOpen(false);
      toast.success('Profile updated!');
      await Promise.all([loadUser(), fetchProfile(true)]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/mobile/welcome', { replace: true });
  };

  const quickMenuLinks = isSchoolStudent
    ? [
        { label: 'Class Syllabus & Practice', to: '/dashboard/school-practice?mode=curriculum', icon: BookOpen },
        { label: 'School Projects', to: '/dashboard/projects', icon: FolderOpen },
        { label: 'Certificates Vault', to: '/dashboard/certificates', icon: Award },
        { label: 'Achievements & Medals', to: '/dashboard/achievements', icon: Trophy },
        { label: 'Daily Study Goals', to: '/dashboard/goals', icon: Target },
        { label: 'Subject Notes', to: '/dashboard/notes', icon: StickyNote },
        { label: 'ACE Coin Store', to: '/dashboard/store', icon: ShoppingBag },
        { label: 'Leaderboard', to: '/dashboard/leaderboard', icon: BarChart2 },
        { label: 'ACE Premium Pass', to: '/dashboard/premium', icon: Crown },
        { label: 'Full Analytics Profile', to: '/dashboard/profile/details', icon: Sparkles },
        { label: 'Account Settings', to: '/dashboard/settings', icon: Settings },
      ]
    : [
        { label: 'Coding Profiles', to: '/dashboard/coding', icon: Code2 },
        { label: 'Projects Showcase', to: '/dashboard/projects', icon: FolderOpen },
        { label: 'Certificates Vault', to: '/dashboard/certificates', icon: Award },
        { label: 'Achievements & Badges', to: '/dashboard/achievements', icon: Trophy },
        { label: 'ATS Resume Builder', to: '/dashboard/resume', icon: FileText },
        { label: 'Public Portfolio', to: '/dashboard/portfolio', icon: Globe },
        { label: 'Internships & Placements', to: '/dashboard/internships', icon: Briefcase },
        { label: 'Daily Study Goals', to: '/dashboard/goals', icon: Target },
        { label: 'ACE Coin Store', to: '/dashboard/store', icon: ShoppingBag },
        { label: 'Leaderboard', to: '/dashboard/leaderboard', icon: BarChart2 },
        { label: 'Full Analytics Profile', to: '/dashboard/profile/details', icon: UserIcon },
        { label: 'Account Settings', to: '/dashboard/settings', icon: Settings },
      ];

  return (
    <MobilePullToRefresh refreshing={refreshing} onRefresh={() => fetchProfile(true)}>
      <div className="space-y-4 pb-3">
        {error && <MobileErrorState message={error} onRetry={() => fetchProfile(false)} />}

        {loading ? (
          <div className="space-y-3">
            <MobileSkeletonCard lines={3} />
            <MobileSkeletonCard lines={4} />
          </div>
        ) : (
          <>
            {/* Student Profile Hero Card */}
            <section className="rounded-3xl bg-white border border-[#EAE2D6] p-4 shadow-sm space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="relative shrink-0">
                  <Avatar src={user?.avatar} name={user?.name} size="lg" />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Upload profile photo"
                    className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#FF6B00] text-white border-2 border-white flex items-center justify-center shadow-sm"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleSelectRawFile(f);
                      e.target.value = '';
                    }}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <h1 className="font-serif text-xl font-bold text-[#1B1B1B] truncate">
                    {user?.name || 'ACE Student'}
                  </h1>
                  <p className="text-xs text-[#6B7280] truncate">{user?.email || ''}</p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    {user?.aceId && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FAF3E8] border border-[#E6D7C3] text-[10px] font-mono font-bold text-[#785F42]">
                        {user.aceId}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-[#FFF1E6] border border-[#FFD6B8] text-[10px] font-bold text-[#FF6B00]">
                      {isSchoolStudent
                        ? `Class ${normalizeClassNumber(profileData?.grade || user?.grade || '3')} · ${profileData?.board || user?.board || 'CBSE'}`
                        : profileData?.degree || 'College Track'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Real Gamification Pills */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-2xl bg-[#FFFDF8] border border-[#EFEAE2] p-2.5 text-center">
                  <div className="flex items-center justify-center gap-1 text-[#FF6B00] text-[10px] font-bold">
                    <Flame className="w-3 h-3 fill-[#FF6B00]" />
                    Streak
                  </div>
                  <p className="text-sm font-extrabold text-[#1B1B1B] mt-0.5">
                    {user?.streak ?? 0}d
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FFFDF8] border border-[#EFEAE2] p-2.5 text-center">
                  <div className="flex items-center justify-center gap-1 text-[#9F8566] text-[10px] font-bold">
                    <Coins className="w-3 h-3" />
                    Coins
                  </div>
                  <p className="text-sm font-extrabold text-[#1B1B1B] mt-0.5">
                    {Number(user?.tokenBalance ?? 0).toLocaleString()}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FFFDF8] border border-[#EFEAE2] p-2.5 text-center">
                  <div className="flex items-center justify-center gap-1 text-[#2E8F43] text-[10px] font-bold">
                    <Star className="w-3 h-3 fill-[#57C76F]" />
                    Lvl {user?.level ?? 1}
                  </div>
                  <p className="text-sm font-extrabold text-[#1B1B1B] mt-0.5">
                    {Number(user?.xp ?? 0).toLocaleString()} XP
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditSheetOpen(true)}
                  className="h-11 rounded-2xl bg-[#1B1B1B] text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={() => setIdCardSheetOpen(true)}
                  className="h-11 rounded-2xl bg-[#FFFDF8] border border-[#E6DFD3] text-[#1B1B1B] text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
                >
                  <CreditCard className="w-3.5 h-3.5 text-[#FF6B00]" />
                  ACE ID Card
                </button>
              </div>
            </section>

            {/* Academic Details Card */}
            <section className="rounded-3xl bg-white border border-[#EAE2D6] p-4 space-y-2.5 shadow-sm">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#8B8175]">
                Academic Details
              </h2>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2 py-1 border-b border-[#F3EFE8]">
                  <span className="text-[#6B7280]">Institution</span>
                  <span className="font-bold text-[#1B1B1B] text-right truncate max-w-[60%]">
                    {profileData?.schoolName || profileData?.college || 'Not set'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 py-1 border-b border-[#F3EFE8]">
                  <span className="text-[#6B7280]">
                    {isSchoolStudent ? 'Class & Board' : 'Degree & Branch'}
                  </span>
                  <span className="font-bold text-[#1B1B1B] text-right truncate max-w-[60%]">
                    {isSchoolStudent
                      ? `Class ${normalizeClassNumber(profileData?.grade || user?.grade || '3')} · ${profileData?.board || 'CBSE'}`
                      : [profileData?.degree, profileData?.branch].filter(Boolean).join(' · ') || 'Not set'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 py-1">
                  <span className="text-[#6B7280]">Location</span>
                  <span className="font-bold text-[#1B1B1B] text-right truncate max-w-[60%]">
                    {profileData?.location ||
                      [profileData?.city, profileData?.state].filter(Boolean).join(', ') ||
                      'Not set'}
                  </span>
                </div>
              </div>
            </section>

            {/* Menu Shortcuts List */}
            <section className="rounded-3xl bg-white border border-[#EAE2D6] overflow-hidden shadow-sm">
              <div className="px-4 pt-3.5 pb-1">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#8B8175]">
                  Workspace &amp; Portfolio
                </h2>
              </div>
              <div className="divide-y divide-[#F3EFE8]">
                {quickMenuLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="flex items-center justify-between gap-3 px-4 py-3.5 active:bg-[#FFFDF8] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-[#FFF7ED] text-[#FF6B00] flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="text-sm font-semibold text-[#1B1B1B] truncate">
                          {item.label}
                        </span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#9B9388] shrink-0" />
                    </Link>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setHelpSheetOpen(true)}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left active:bg-[#FFFDF8]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-[#EEFBF1] text-[#2E8F43] flex items-center justify-center shrink-0">
                      <HelpCircle className="w-4 h-4" />
                    </span>
                    <span className="text-sm font-semibold text-[#1B1B1B] truncate">
                      Help &amp; Support
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#9B9388] shrink-0" />
                </button>
              </div>
            </section>

            {/* Admin Console Card if role === 'admin' */}
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className="flex items-center justify-between p-4 rounded-2xl bg-[#1B1B1B] text-white shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#57C76F]" />
                  <span className="text-sm font-bold">Open Admin Control Center</span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#C4BCB2]" />
              </Link>
            )}

            {/* Logout Button */}
            <button
              type="button"
              onClick={handleLogout}
              className="w-full h-12 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </>
        )}

        {/* Edit Profile Sheet */}
        <MobileBottomSheet
          isOpen={editSheetOpen}
          onClose={() => setEditSheetOpen(false)}
          title="Edit Profile & Academic Details"
        >
          <form onSubmit={handleSaveProfile} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-[#4A433B] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={formState.name}
                onChange={(e) => setFormState((p) => ({ ...p, name: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#DFD6C9] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4A433B] mb-1">Bio</label>
              <textarea
                rows={2}
                value={formState.bio}
                onChange={(e) => setFormState((p) => ({ ...p, bio: e.target.value }))}
                placeholder="Tell peers & mentors about your interests..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DFD6C9] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4A433B] mb-1">
                {isSchoolStudent ? 'School Name' : 'College / University'}
              </label>
              <input
                type="text"
                value={isSchoolStudent ? formState.schoolName : formState.college}
                onChange={(e) =>
                  setFormState((p) =>
                    isSchoolStudent ? { ...p, schoolName: e.target.value } : { ...p, college: e.target.value }
                  )
                }
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#DFD6C9] text-sm"
              />
            </div>

            {isSchoolStudent ? (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-[#4A433B] mb-1">Class</label>
                  <select
                    value={formState.grade}
                    onChange={(e) => setFormState((p) => ({ ...p, grade: e.target.value }))}
                    className="w-full h-11 px-3 rounded-xl bg-white border border-[#DFD6C9] text-sm"
                  >
                    {SCHOOL_GRADES.map((g) => (
                      <option key={g} value={g}>
                        Class {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4A433B] mb-1">Board</label>
                  <select
                    value={formState.board}
                    onChange={(e) => setFormState((p) => ({ ...p, board: e.target.value }))}
                    className="w-full h-11 px-3 rounded-xl bg-white border border-[#DFD6C9] text-sm"
                  >
                    {SCHOOL_BOARDS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-[#4A433B] mb-1">Degree</label>
                    <input
                      type="text"
                      value={formState.degree}
                      onChange={(e) => setFormState((p) => ({ ...p, degree: e.target.value }))}
                      className="w-full h-11 px-3 rounded-xl bg-white border border-[#DFD6C9] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#4A433B] mb-1">Grad Year</label>
                    <select
                      value={formState.graduationYear}
                      onChange={(e) => setFormState((p) => ({ ...p, graduationYear: e.target.value }))}
                      className="w-full h-11 px-3 rounded-xl bg-white border border-[#DFD6C9] text-sm"
                    >
                      {GRADUATION_YEARS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4A433B] mb-1">Branch</label>
                  <input
                    type="text"
                    value={formState.branch}
                    onChange={(e) => setFormState((p) => ({ ...p, branch: e.target.value }))}
                    className="w-full h-11 px-3 rounded-xl bg-white border border-[#DFD6C9] text-sm"
                  />
                </div>
              </>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-[#4A433B] mb-1">City</label>
                <input
                  type="text"
                  value={formState.city}
                  onChange={(e) => setFormState((p) => ({ ...p, city: e.target.value }))}
                  className="w-full h-11 px-3 rounded-xl bg-white border border-[#DFD6C9] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4A433B] mb-1">State</label>
                <input
                  type="text"
                  value={formState.state}
                  onChange={(e) => setFormState((p) => ({ ...p, state: e.target.value }))}
                  className="w-full h-11 px-3 rounded-xl bg-white border border-[#DFD6C9] text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full h-12 rounded-full bg-[#FF6B00] text-white font-bold text-sm disabled:opacity-60"
            >
              {savingProfile ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </form>
        </MobileBottomSheet>

        {/* ACE Virtual ID Card Sheet */}
        <MobileBottomSheet
          isOpen={idCardSheetOpen}
          onClose={() => setIdCardSheetOpen(false)}
          title="ACE Digital Student ID"
        >
          <div className="flex justify-center py-2 overflow-x-auto">
            <VirtualIdCard
              user={{ ...user, name: formState.name || user?.name }}
              profile={profileData}
            />
          </div>
        </MobileBottomSheet>

        {/* Help & Support Sheet */}
        <MobileBottomSheet
          isOpen={helpSheetOpen}
          onClose={() => setHelpSheetOpen(false)}
          title="Help & Support"
        >
          <div className="space-y-3 text-xs text-[#4A433B]">
            <div className="p-3.5 rounded-2xl bg-white border border-[#EAE2D6] space-y-1">
              <p className="font-bold text-[#1B1B1B]">Student Support</p>
              <p className="text-[#6B7280]">
                Need help with your ACE account, coin redemptions, or curriculum? Reach out anytime.
              </p>
              <a
                href="mailto:acecarrer02@gmail.com"
                className="inline-flex items-center gap-1.5 font-bold text-[#FF6B00] pt-1"
              >
                <Mail className="w-3.5 h-3.5" />
                acecarrer02@gmail.com
              </a>
            </div>
            <Link
              to="/dashboard/settings"
              onClick={() => setHelpSheetOpen(false)}
              className="w-full h-11 rounded-2xl bg-[#1B1B1B] text-white font-bold text-xs flex items-center justify-center gap-2"
            >
              <Settings className="w-4 h-4" />
              Open Security &amp; Account Settings
            </Link>
          </div>
        </MobileBottomSheet>

        {/* Avatar Crop Modal */}
        {cropTargetFile && (
          <AvatarCropModal
            file={cropTargetFile}
            uploading={uploadingPhoto}
            onCancel={() => setCropTargetFile(null)}
            onConfirm={handleUploadCroppedAvatar}
          />
        )}
      </div>
    </MobilePullToRefresh>
  );
}

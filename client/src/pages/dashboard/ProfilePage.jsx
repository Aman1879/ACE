import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { getMyProfile, updateProfile, uploadAvatar } from '../../services/profileService';
import { getStreak } from '../../services/streakService';
import {
  getMySchoolLists,
  getSchoolAssessments,
  getSchoolDiscussions,
  getSchoolQuestions,
} from '../../services/schoolService';
import { buildActivityHeatmap } from '../../utils/heatmap';
import Avatar from '../../components/common/Avatar';
import VirtualIdCard from '../../components/profile/VirtualIdCard';
import AvatarCropModal from '../../components/profile/AvatarCropModal';
import HexBadgeShowcaseCard from '../../components/common/HexBadgeShowcase';
import { FadeIn } from '../../components/common/MotionPrimitives';
import {
  INDIAN_STATES_AND_UTS,
  SCHOOL_BOARDS,
  SCHOOL_GRADES,
  GRADUATION_YEARS,
} from '../../data/indianInstitutions';
import { normalizeClassNumber } from '../../data/schoolQuestionBank';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Coins,
  CreditCard,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Flame,
  Github,
  Globe,
  GraduationCap,
  Linkedin,
  ListChecks,
  MapPin,
  MessageSquare,
  Share2,
  Sparkles,
  Tag,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import toast from 'react-hot-toast';

function formatRelativeTime(d) {
  if (!d) return 'Recently';
  const sec = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (sec < 60) return 'Just now';
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  return new Date(d).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
}

export default function ProfilePage() {
  const { user, loadUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [savingRow, setSavingRow] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activeEditRow, setActiveEditRow] = useState(null); // row key inside Edit Profile view
  const [cropTargetFile, setCropTargetFile] = useState(null);

  const [badges, setBadges] = useState([]);
  const [profileUser, setProfileUser] = useState(null);
  const [streakInfo, setStreakInfo] = useState({ activityLog: [], currentStreak: 1, longestStreak: 1 });
  const [problemStats, setProblemStats] = useState({
    total: 100,
    solved: 0,
    easyTotal: 0,
    easySolved: 0,
    medTotal: 0,
    medSolved: 0,
    hardTotal: 0,
    hardSolved: 0,
    recentSolved: [],
  });
  const [myLists, setMyLists] = useState([]);
  const [assessmentHistory, setAssessmentHistory] = useState([]);
  const [discussPosts, setDiscussPosts] = useState([]);
  const [activityTab, setActivityTab] = useState('recent'); // 'recent' | 'lists' | 'assessments' | 'discuss'

  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    gender: '',
    birthday: '',
    phone: '',
    studentType: 'college',
    college: '',
    grade: '3',
    board: 'CBSE',
    academicMarks: '',
    state: '',
    city: '',
    degree: 'B.Tech',
    branch: '',
    graduationYear: '2026',
    location: '',
    timezone: 'Asia/Kolkata',
    avatar: '',
    github: '',
    linkedin: '',
    portfolio: '',
    twitter: '',
    skills: '',
    careerInterests: '',
  });

  const fetchProfileAndAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getMyProfile();
      const pData = res.data?.data?.profile || res.data?.profile || res.data?.data || res.data;
      const uData = res.data?.data?.user || res.data?.user || user;
      const bList = res.data?.data?.badges || res.data?.badges || [];
      setBadges(bList);
      setProfileUser(uData);

      const isSchool = String(pData?.studentType || uData?.studentType || '')
        .toLowerCase()
        .includes('school');

      if (pData || uData) {
        setFormData({
          name: uData?.name || user?.name || '',
          bio: pData?.bio || '',
          gender: pData?.gender || '',
          birthday: pData?.birthday || '',
          phone: pData?.phone || '',
          studentType: pData?.studentType || uData?.studentType || 'college',
          college: pData?.college || uData?.college || '',
          grade: String(normalizeClassNumber(pData?.grade || '3')),
          board: pData?.board || 'CBSE',
          academicMarks: pData?.academicMarks || '',
          state: pData?.state || '',
          city: pData?.city || '',
          degree: pData?.degree || uData?.degree || 'B.Tech',
          branch: pData?.branch || uData?.branch || '',
          graduationYear: String(pData?.graduationYear || uData?.graduationYear || '2026'),
          location: pData?.location || '',
          timezone: pData?.timezone || 'Asia/Kolkata',
          avatar: pData?.avatar || '',
          github: pData?.github || '',
          linkedin: pData?.linkedin || '',
          portfolio: pData?.portfolio || '',
          twitter: pData?.twitter || '',
          skills: Array.isArray(pData?.skills) ? pData.skills.join(', ') : pData?.skills || '',
          careerInterests: Array.isArray(pData?.careerInterests)
            ? pData.careerInterests.join(', ')
            : pData?.careerInterests || '',
        });
      }

      // Fetch Streak Heatmap + School/List Telemetry cleanly in parallel
      const [streakRes, qRes, listsRes, assessRes, discussRes] = await Promise.allSettled([
        getStreak(),
        isSchool ? getSchoolQuestions({ limit: 100 }) : Promise.resolve(null),
        isSchool ? getMySchoolLists() : Promise.resolve(null),
        isSchool ? getSchoolAssessments() : Promise.resolve(null),
        isSchool ? getSchoolDiscussions({ sort: 'newest' }) : Promise.resolve(null),
      ]);

      if (streakRes.status === 'fulfilled' && streakRes.value) {
        const sData = streakRes.value.data?.data || streakRes.value.data || {};
        setStreakInfo({
          activityLog: sData.activityLog || [],
          currentStreak: sData.currentStreak || uData?.streak || 1,
          longestStreak: sData.longestStreak || uData?.streak || 1,
        });
      }

      if (qRes.status === 'fulfilled' && qRes.value) {
        const qs = qRes.value?.data?.data?.questions || [];
        const solvedQs = qs.filter((q) => q.isSolved);
        setProblemStats({
          total: qs.length || 100,
          solved: solvedQs.length,
          easyTotal: qs.filter((q) => q.difficulty === 'easy').length,
          easySolved: solvedQs.filter((q) => q.difficulty === 'easy').length,
          medTotal: qs.filter((q) => q.difficulty === 'medium').length,
          medSolved: solvedQs.filter((q) => q.difficulty === 'medium').length,
          hardTotal: qs.filter((q) => q.difficulty === 'hard').length,
          hardSolved: solvedQs.filter((q) => q.difficulty === 'hard').length,
          recentSolved: solvedQs.slice(0, 8),
        });
      }

      if (listsRes.status === 'fulfilled' && listsRes.value) {
        setMyLists(listsRes.value?.data?.data?.lists || []);
      }

      if (assessRes.status === 'fulfilled' && assessRes.value) {
        setAssessmentHistory(assessRes.value?.data?.data?.history || []);
      }

      if (discussRes.status === 'fulfilled' && discussRes.value) {
        setDiscussPosts(discussRes.value?.data?.data?.posts || []);
      }
    } catch {
      toast.error('Failed to load profile.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchProfileAndAnalytics();
  }, [fetchProfileAndAnalytics]);

  // Step 1 of Avatar Edit: validate file & open interactive Crop Modal
  const handleSelectRawAvatarFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose a valid image file (PNG, JPG, WebP, or GIF).');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      toast.error('Image must be smaller than 12 MB.');
      return;
    }
    setCropTargetFile(file);
  };

  // Step 2: Upload cropped PNG from AvatarCropModal
  const handleUploadCroppedAvatar = async (croppedFile) => {
    const tempPreviewUrl = URL.createObjectURL(croppedFile);
    const previousAvatar = formData.avatar;
    setFormData((prev) => ({ ...prev, avatar: tempPreviewUrl }));

    try {
      setUploadingPhoto(true);
      const data = new FormData();
      data.append('avatar', croppedFile);
      const res = await uploadAvatar(data);
      const uploadedUrl = res.data?.data?.avatar || tempPreviewUrl;
      setFormData((prev) => ({ ...prev, avatar: uploadedUrl }));
      setCropTargetFile(null);
      toast.success('Cropped photo saved across your Profile & Virtual ID Card!');
      await loadUser();
      await fetchProfileAndAnalytics();
    } catch (err) {
      setFormData((prev) => ({ ...prev, avatar: previousAvatar }));
      toast.error(err.response?.data?.message || 'Could not upload profile image.');
    } finally {
      setUploadingPhoto(false);
      URL.revokeObjectURL(tempPreviewUrl);
    }
  };

  const handleRemoveAvatar = async () => {
    try {
      setUploadingPhoto(true);
      setFormData((prev) => ({ ...prev, avatar: '' }));
      await updateProfile({ avatar: '' });
      await loadUser();
      toast.success('Profile photo removed.');
    } catch {
      toast.error('Failed to remove photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  // Inline save for individual Edit Profile rows (mirrors Settings/Edit Profile reference)
  const handleSaveRowFields = async (patchObj, label = 'Profile updated') => {
    try {
      setSavingRow(true);
      const next = { ...formData, ...patchObj };
      const skillsArray = String(next.skills || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const interestsArray = String(next.careerInterests || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const composedLocation =
        [next.city, next.state].filter(Boolean).join(', ') || next.location;
      const isSchool = String(next.studentType || '').toLowerCase().includes('school');

      await updateProfile({
        ...next,
        location: composedLocation,
        skills: skillsArray,
        careerInterests: interestsArray,
        graduationYear: isSchool ? undefined : Number(next.graduationYear) || 2026,
      });
      setFormData({ ...next, location: composedLocation });
      setActiveEditRow(null);
      toast.success(`${label} saved!`);
      await Promise.all([loadUser(), fetchProfileAndAnalytics()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save update');
    } finally {
      setSavingRow(false);
    }
  };

  const activeUser = profileUser || user;
  const isSchoolStudent = String(formData.studentType || activeUser?.studentType || '')
    .toLowerCase()
    .includes('school');

  const livePreviewUser = {
    ...(activeUser || {}),
    name: formData.name || activeUser?.name,
    studentType: formData.studentType,
    college: formData.college,
    degree: formData.degree,
    branch: formData.branch,
    graduationYear: formData.graduationYear,
  };

  const livePreviewProfile = {
    avatar: formData.avatar,
    studentType: formData.studentType,
    college: formData.college,
    grade: formData.grade,
    board: formData.board,
    academicMarks: formData.academicMarks,
    degree: formData.degree,
    branch: formData.branch,
    graduationYear: formData.graduationYear,
    city: formData.city,
    state: formData.state,
  };

  const skillsChips = formData.skills
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const heatmap = useMemo(
    () =>
      buildActivityHeatmap({
        activityLog: streakInfo.activityLog,
        createdAt: activeUser?.createdAt,
        currentStreak: streakInfo.currentStreak || activeUser?.streak || 1,
        tab: 'All',
        weeks: 48,
      }),
    [streakInfo, activeUser?.createdAt, activeUser?.streak]
  );

  // Organize 48 weeks into 48 columns of 7 days for horizontal grid
  const heatmapColumns = useMemo(() => {
    const cols = [];
    for (let c = 0; c < heatmap.cells.length; c += 7) {
      cols.push(heatmap.cells.slice(c, c + 7));
    }
    return cols;
  }, [heatmap.cells]);

  const progressRadius = 46;
  const progressCirc = 2 * Math.PI * progressRadius;
  const solvedPct =
    problemStats.total > 0 ? Math.round((problemStats.solved / problemStats.total) * 100) : 0;
  const progressOffset = progressCirc - (solvedPct / 100) * progressCirc;

  const formattedLocation =
    [formData.city, formData.state].filter(Boolean).join(', ') || formData.location || 'India';

  const handleCopyShareLink = () => {
    const url = `${window.location.origin}/u/${activeUser?.username || 'student'}`;
    navigator.clipboard.writeText(url);
    toast.success('Public profile link copied!');
  };

  if (loading && !profileUser) {
    return (
      <div className="max-w-6xl mx-auto py-16 text-center text-xs text-[#8E857B]">
        Loading Profile...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-14">
      {/* Hidden File Input -> triggers interactive Crop & Edit Modal */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleSelectRawAvatarFile(f);
          e.target.value = '';
        }}
      />

      {/* Interactive Crop & Edit Modal */}
      <AvatarCropModal
        file={cropTargetFile}
        uploading={uploadingPhoto}
        onCancel={() => setCropTargetFile(null)}
        onConfirm={handleUploadCroppedAvatar}
      />

      <AnimatePresence mode="wait">
        {isEditing ? (
          /* ══════════════════ EDIT PROFILE VIEW (MATCHES SCREENSHOT 1 IN ACE THEME) ══════════════════ */
          <motion.div
            key="edit-profile-rows"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="max-w-3xl mx-auto space-y-6"
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setActiveEditRow(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C544B] hover:text-[#171310] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Profile</span>
              </button>
              <span className="text-[11px] font-mono font-bold text-[#9F8566]">
                ACE ID · {livePreviewUser.aceId || 'Active'}
              </span>
            </div>

            {/* Centered Edit Avatar Tile (Exact match to reference screenshot top) */}
            <div className="flex flex-col items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-1.5 rounded-full bg-white border border-[#E6DFD3] hover:border-[#9F8566] text-xs font-bold text-[#171310] shadow-sm cursor-pointer transition-colors"
              >
                Edit Avatar
              </button>

              <div
                onClick={() => fileInputRef.current?.click()}
                className="relative w-28 h-28 rounded-2xl overflow-hidden bg-[#171310] border-2 border-[#D8B692] shadow-md cursor-pointer group"
              >
                {formData.avatar ? (
                  <img
                    src={formData.avatar}
                    alt={formData.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-3xl font-serif font-bold text-[#D8B692]">
                    {(formData.name || 'A').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="absolute inset-0 bg-black/45 group-hover:bg-black/60 flex items-center justify-center transition-colors">
                  <Camera className="w-6 h-6 text-white" />
                </div>
              </div>

              <div className="flex items-center gap-3 text-[11px]">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="font-bold text-[#FF6B00] hover:underline cursor-pointer"
                >
                  Choose Image &amp; Crop
                </button>
                {formData.avatar && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    className="font-semibold text-red-500 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>

            {/* Stacked White Row Card: General */}
            <div className="space-y-2">
              <div className="px-1">
                <h2 className="text-base font-bold text-[#171310]">General</h2>
                <p className="text-xs text-[#7A7168]">
                  Manage your basic profile &amp; academic information.
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-[#E6DFD3] shadow-sm divide-y divide-[#F0EAE0] overflow-hidden">
                {[
                  {
                    key: 'name',
                    icon: UserIcon,
                    label: 'Display Name',
                    value: formData.name || 'Not set',
                  },
                  {
                    key: 'gender',
                    icon: Sparkles,
                    label: 'Gender',
                    value: formData.gender || 'Select Gender',
                  },
                  {
                    key: 'location',
                    icon: MapPin,
                    label: 'Location',
                    value: formattedLocation,
                  },
                  {
                    key: 'birthday',
                    icon: Calendar,
                    label: 'Birthday',
                    value: formData.birthday || 'Add birthday',
                  },
                  {
                    key: 'bio',
                    icon: FileText,
                    label: 'Bio & Summary',
                    value: formData.bio
                      ? `${formData.bio.slice(0, 48)}${formData.bio.length > 48 ? '...' : ''}`
                      : 'Tell classmates about yourself',
                  },
                  {
                    key: 'academic',
                    icon: GraduationCap,
                    label: isSchoolStudent ? 'School, Class & Board' : 'College & Degree',
                    value: isSchoolStudent
                      ? `${formData.college || 'School'} · Class ${formData.grade} (${formData.board})`
                      : `${formData.college || 'College'} · ${formData.degree}`,
                  },
                  {
                    key: 'skills',
                    icon: Tag,
                    label: isSchoolStudent ? 'Subjects & Hobbies' : 'Skills',
                    value: formData.skills || 'Add topics or skills',
                  },
                  {
                    key: 'portfolio',
                    icon: Globe,
                    label: 'Websites',
                    value: formData.portfolio || 'Not provided',
                  },
                  {
                    key: 'github',
                    icon: Github,
                    label: 'GitHub',
                    value: formData.github || 'Not provided',
                  },
                  {
                    key: 'linkedin',
                    icon: Linkedin,
                    label: 'LinkedIn',
                    value: formData.linkedin || 'Not provided',
                  },
                ].map((row) => {
                  const Icon = row.icon;
                  const open = activeEditRow === row.key;
                  return (
                    <div key={row.key} className="transition-colors">
                      <button
                        type="button"
                        onClick={() => setActiveEditRow(open ? null : row.key)}
                        className="w-full px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#FAF7F2] transition-colors cursor-pointer text-left"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon className="w-4 h-4 text-[#8A6E4E] shrink-0" />
                          <span className="text-sm font-semibold text-[#171310] w-36 sm:w-44 shrink-0">
                            {row.label}
                          </span>
                          <span className="text-xs text-[#7A7168] truncate">{row.value}</span>
                        </div>
                        <ArrowRight
                          className={`w-4 h-4 text-[#9F8566] shrink-0 transition-transform ${open ? 'rotate-90 text-[#FF6B00]' : ''
                            }`}
                        />
                      </button>

                      {open && (
                        <RowInlineEditor
                          rowKey={row.key}
                          formData={formData}
                          isSchoolStudent={isSchoolStudent}
                          saving={savingRow}
                          onCancel={() => setActiveEditRow(null)}
                          onSave={(patch) => handleSaveRowFields(patch, row.label)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        ) : (
          /* ══════════════════ PROFILE VIEW (MATCHES SCREENSHOT 2 + KEEPS VIRTUAL ID CARD) ══════════════════ */
          <motion.div
            key="view-profile-studio"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="space-y-6"
          >
            {/* Main 2-Column Reference Profile Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column (4 cols): Avatar, Name, Bio, Edit Profile, Details, Subjects/Skills */}
              <div className="lg:col-span-4 bg-white rounded-3xl border border-[#E6DFD3] p-6 shadow-card space-y-5">
                <div className="flex items-center gap-4">
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    title="Upload, crop & edit profile picture"
                    className="relative w-20 h-20 rounded-2xl overflow-hidden bg-[#171310] border border-[#D8B692] cursor-pointer group shrink-0"
                  >
                    {formData.avatar ? (
                      <img
                        src={formData.avatar}
                        alt={formData.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl font-serif font-bold text-[#D8B692]">
                        {(formData.name || 'A').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <Camera className="w-5 h-5 text-white" />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <h1 className="text-lg font-bold text-[#171310] truncate">
                      {formData.name || activeUser?.name || 'Student'}
                    </h1>
                    <p className="text-xs font-mono text-[#7A7168] truncate">
                      @{activeUser?.username || 'student'}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-[#171310] text-[#D8B692] text-[10px] font-mono font-bold">
                        {isSchoolStudent
                          ? `Class ${formData.grade} · ${formData.board}`
                          : `Rank Lvl ${activeUser?.level || 1}`}
                      </span>
                      {livePreviewUser.aceId && (
                        <span className="text-[10px] font-mono font-bold text-[#9F8566]">
                          #{livePreviewUser.aceId}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[#4C463F] leading-relaxed">
                  {formData.bio ||
                    `Focused ${isSchoolStudent ? `Class ${formData.grade}` : 'ACE'
                    } learner practicing daily on Academic & Career Engine.`}
                </p>

                {/* Green-tinted Edit Profile CTA + Share Button (Matches Screenshot 2) */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#F3FBF3] hover:bg-[#E1F6E4] border border-[#CBEFD2] text-[#2E8F43] text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Profile</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    title="Copy Public Profile Link"
                    className="p-2.5 rounded-xl bg-[#FAF7F2] hover:bg-[#EFE9DF] border border-[#E6DFD3] text-[#171310] cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>

                  <a
                    href={`/u/${activeUser?.username}`}
                    target="_blank"
                    rel="noreferrer"
                    title="Open Public Profile"
                    className="p-2.5 rounded-xl bg-[#171310] text-[#FFA116] hover:bg-[#2F271F]"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>

                {/* Vertical Info Details */}
                <div className="space-y-2.5 pt-2 border-t border-[#F0EAE0] text-xs text-[#5C544B]">
                  <div className="flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-[#8A6E4E] shrink-0" />
                    <span>{formattedLocation}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <GraduationCap className="w-4 h-4 text-[#8A6E4E] shrink-0" />
                    <span className="truncate">
                      {formData.college ||
                        (isSchoolStudent ? `CBSE Class ${formData.grade}` : 'ACE University')}
                    </span>
                  </div>
                  {formData.birthday && (
                    <div className="flex items-center gap-2.5">
                      <Calendar className="w-4 h-4 text-[#8A6E4E] shrink-0" />
                      <span>Born {formData.birthday}</span>
                    </div>
                  )}
                  {formData.gender && (
                    <div className="flex items-center gap-2.5">
                      <UserIcon className="w-4 h-4 text-[#8A6E4E] shrink-0" />
                      <span>{formData.gender}</span>
                    </div>
                  )}
                  {formData.github && (
                    <a
                      href={formData.github}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2.5 hover:text-[#FF6B00] truncate"
                    >
                      <Github className="w-4 h-4 text-[#171310] shrink-0" />
                      <span className="truncate">
                        {formData.github.replace(/^https?:\/\/(www\.)?/, '')}
                      </span>
                    </a>
                  )}
                  {formData.linkedin && (
                    <a
                      href={formData.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2.5 hover:text-[#FF6B00] truncate"
                    >
                      <Linkedin className="w-4 h-4 text-sky-600 shrink-0" />
                      <span className="truncate">
                        {formData.linkedin.replace(/^https?:\/\/(www\.)?/, '')}
                      </span>
                    </a>
                  )}
                  {formData.portfolio && (
                    <a
                      href={formData.portfolio}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2.5 hover:text-[#FF6B00] truncate"
                    >
                      <Globe className="w-4 h-4 text-[#57C76F] shrink-0" />
                      <span className="truncate">
                        {formData.portfolio.replace(/^https?:\/\/(www\.)?/, '')}
                      </span>
                    </a>
                  )}
                </div>

                {/* Subjects / Skills Chips */}
                {skillsChips.length > 0 && (
                  <div className="pt-3 border-t border-[#F0EAE0] flex flex-wrap gap-1.5">
                    {skillsChips.map((chip) => (
                      <span
                        key={chip}
                        className="px-2.5 py-0.5 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] text-[11px] font-semibold text-[#5C544B]"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                )}

                {/* Community & Wallet Stats */}
                <div className="pt-3 border-t border-[#F0EAE0] space-y-2 text-xs">
                  <p className="font-bold text-[#171310]">Student Stats</p>
                  <div className="flex items-center justify-between text-[#5C544B]">
                    <span className="inline-flex items-center gap-1.5">
                      <Coins className="w-3.5 h-3.5 text-[#FFA116]" />
                      ACE Coins
                    </span>
                    <span className="font-mono font-bold text-[#171310]">
                      {activeUser?.tokenBalance || 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#5C544B]">
                    <span className="inline-flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-[#FF6B00]" />
                      Current Streak
                    </span>
                    <span className="font-mono font-bold text-[#171310]">
                      {streakInfo.currentStreak || activeUser?.streak || 1} days
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#5C544B]">
                    <span className="inline-flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-[#9F8566]" />
                      XP Level
                    </span>
                    <span className="font-mono font-bold text-[#171310]">
                      Lvl {activeUser?.level || 1} ({activeUser?.xp || 0} XP)
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column (8 cols): Ring + Badges -> Activity Heatmap -> Tabbed History */}
              <div className="lg:col-span-8 space-y-5 min-w-0">
                {/* Top Split: Solved Ring Card + Badges Card */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Solved Ring + Easy/Med/Hard */}
                  <div className="bg-white rounded-3xl border border-[#E6DFD3] p-5 shadow-card flex items-center justify-between gap-4">
                    <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                      <svg className="w-28 h-28 -rotate-90" viewBox="0 0 110 110">
                        <circle
                          cx="55"
                          cy="55"
                          r={progressRadius}
                          fill="none"
                          stroke="#EFE9DF"
                          strokeWidth="7"
                        />
                        <circle
                          cx="55"
                          cy="55"
                          r={progressRadius}
                          fill="none"
                          stroke="#57C76F"
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeDasharray={progressCirc}
                          strokeDashoffset={progressOffset}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-mono text-xl font-black text-[#171310]">
                          {problemStats.solved}
                          <span className="text-xs text-[#8E857B]">/{problemStats.total}</span>
                        </span>
                        <span className="text-[10px] font-bold text-[#2E8F43]">✓ Solved</span>
                      </div>
                    </div>

                    <div className="flex-1 space-y-2">
                      <div className="px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#EFE9DF] flex items-center justify-between text-xs">
                        <span className="font-bold text-[#2E8F43]">Easy</span>
                        <span className="font-mono font-bold text-[#171310]">
                          {problemStats.easySolved}/{problemStats.easyTotal}
                        </span>
                      </div>
                      <div className="px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#EFE9DF] flex items-center justify-between text-xs">
                        <span className="font-bold text-[#D97706]">Med.</span>
                        <span className="font-mono font-bold text-[#171310]">
                          {problemStats.medSolved}/{problemStats.medTotal}
                        </span>
                      </div>
                      <div className="px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#EFE9DF] flex items-center justify-between text-xs">
                        <span className="font-bold text-[#DC2626]">Hard</span>
                        <span className="font-mono font-bold text-[#171310]">
                          {problemStats.hardSolved}/{problemStats.hardTotal}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Badges Showcase Card (Mirrors Screenshot 2 Badges Card) */}
                  <HexBadgeShowcaseCard
                    badges={badges}
                    viewAllPath="/dashboard/streak"
                    emptyHint="Complete tasks to unlock badges"
                  />
                </div>

                {/* Past Year Submission / Activity Heatmap */}
                <div className="bg-white rounded-3xl border border-[#E6DFD3] p-5 shadow-card space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#171310]">
                      <strong className="font-mono text-sm">{heatmap.activeDaysInTab}</strong>{' '}
                      active study days in the past year
                    </span>
                    <div className="flex items-center gap-4 text-[#7A7168] font-semibold">
                      <span>
                        Max streak:{' '}
                        <strong className="text-[#171310]">
                          {streakInfo.longestStreak || 1}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="overflow-x-auto pb-1">
                    <div className="inline-flex gap-1 min-w-max">
                      {heatmapColumns.map((col, ci) => (
                        <div key={ci} className="flex flex-col gap-1">
                          {col.map((cell) => {
                            const bg =
                              cell.intensity === 0
                                ? 'bg-[#EFE9DF]'
                                : cell.intensity === 2
                                  ? 'bg-[#7CE08E]'
                                  : cell.intensity === 3
                                    ? 'bg-[#57C76F]'
                                    : 'bg-[#2E8F43]';
                            return (
                              <span
                                key={cell.date}
                                title={cell.title}
                                className={`w-2.5 h-2.5 rounded-[2px] ${bg}`}
                              />
                            );
                          })}
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between text-[10px] font-mono text-[#8E857B] mt-1.5 px-1">
                      {heatmap.monthHeaders.map((m, i) => (
                        <span key={`${m}-${i}`}>{m}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bottom Tabbed Card (Recent Solved | My Lists | Assessments | Discuss) */}
                <div className="bg-white rounded-3xl border border-[#E6DFD3] overflow-hidden shadow-card">
                  <div className="flex flex-wrap items-center gap-1.5 p-3 bg-[#FAF7F2] border-b border-[#EFE9DF]">
                    {[
                      { id: 'recent', label: 'Recent Solved', icon: CheckCircle2 },
                      { id: 'lists', label: 'Saved Lists', icon: ListChecks },
                      { id: 'assessments', label: 'Assessments', icon: ClipboardCheck },
                      { id: 'discuss', label: 'Discuss', icon: MessageSquare },
                    ].map((t) => {
                      const Icon = t.icon;
                      const active = activityTab === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setActivityTab(t.id)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${active
                            ? 'bg-[#171310] text-white'
                            : 'text-[#5C544B] hover:bg-[#EFE9DF]'
                            }`}
                        >
                          <Icon className="w-3.5 h-3.5 text-[#FF6B00]" />
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="divide-y divide-[#F3EDE3]">
                    {activityTab === 'recent' &&
                      (problemStats.recentSolved.length === 0 ? (
                        <div className="p-8 text-center text-xs text-[#8E857B]">
                          Solve your first Class problem to see it here!{' '}
                          <Link
                            to="/dashboard/school-practice?mode=problems"
                            className="text-[#FF6B00] font-bold hover:underline"
                          >
                            Open Problems →
                          </Link>
                        </div>
                      ) : (
                        problemStats.recentSolved.map((q) => (
                          <Link
                            key={q._id}
                            to="/dashboard/school-practice?mode=problems"
                            className="px-5 py-3.5 flex items-center justify-between hover:bg-[#FFF5EA] text-xs"
                          >
                            <span className="font-semibold text-[#171310] truncate pr-3">
                              #{q.problemNumber}. {q.question}
                            </span>
                            <span className="text-[11px] font-bold text-[#2E8F43] shrink-0">
                              ✓ Solved
                            </span>
                          </Link>
                        ))
                      ))}

                    {activityTab === 'lists' &&
                      (myLists.length === 0 ? (
                        <div className="p-8 text-center text-xs text-[#8E857B]">
                          No lists yet — open Favorite or Best Questions!
                        </div>
                      ) : (
                        myLists.map((l) => (
                          <Link
                            key={l._id}
                            to={`/dashboard/lists/${l.slug || l._id}`}
                            className="px-5 py-3.5 flex items-center justify-between hover:bg-[#FFF5EA] text-xs"
                          >
                            <span className="font-bold text-[#171310]">{l.title}</span>
                            <span className="font-mono text-[#9F8566]">
                              {l.solvedCount}/{l.totalCount} Solved
                            </span>
                          </Link>
                        ))
                      ))}

                    {activityTab === 'assessments' &&
                      (assessmentHistory.length === 0 ? (
                        <div className="p-8 text-center text-xs text-[#8E857B]">
                          No completed assessments yet.{' '}
                          <Link
                            to="/dashboard/assessment"
                            className="text-[#FF6B00] font-bold hover:underline"
                          >
                            Take a Test →
                          </Link>
                        </div>
                      ) : (
                        assessmentHistory.slice(0, 6).map((a) => (
                          <div
                            key={a._id}
                            className="px-5 py-3.5 flex items-center justify-between text-xs"
                          >
                            <span className="font-bold text-[#171310]">{a.title}</span>
                            <span className="font-mono text-[#2E8F43] font-bold">
                              {a.correctCount}/{a.totalQuestions} ({a.accuracy}%)
                            </span>
                          </div>
                        ))
                      ))}

                    {activityTab === 'discuss' &&
                      (discussPosts.length === 0 ? (
                        <div className="p-8 text-center text-xs text-[#8E857B]">
                          No class discussions yet.
                        </div>
                      ) : (
                        discussPosts.slice(0, 5).map((p) => (
                          <Link
                            key={p._id}
                            to="/dashboard/discuss"
                            className="px-5 py-3.5 flex items-center justify-between hover:bg-[#FFF5EA] text-xs"
                          >
                            <span className="font-semibold text-[#171310] truncate pr-3">
                              {p.title}
                            </span>
                            <span className="text-[11px] text-[#8E857B] shrink-0">
                              {formatRelativeTime(p.createdAt)}
                            </span>
                          </Link>
                        ))
                      ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Official Virtual Student ID & Scannable QR Profile Pass — Always Preserved */}
            <FadeIn delay={0.04}>
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1C1814]">
                    <CreditCard className="w-4 h-4 text-[#FF6B00]" />
                    Virtual Student ID &amp; Scannable QR Profile Pass
                  </span>
                  <span className="text-[11px] font-mono text-[#645D54]">
                    Tap or hover the hanging card to swing · Scan QR anytime
                  </span>
                </div>
                <VirtualIdCard user={livePreviewUser} profile={livePreviewProfile} />
              </div>
            </FadeIn>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Clean Inline Row Editor for each clickable General / Academic / Social item in Edit Profile mode.
 */
function RowInlineEditor({ rowKey, formData, isSchoolStudent, saving, onCancel, onSave }) {
  const [draft, setDraft] = useState(formData);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(draft);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="px-5 py-4 bg-[#FAF7F2] border-t border-[#EFE9DF] space-y-3"
    >
      {rowKey === 'name' && (
        <input
          type="text"
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          placeholder="Your full display name"
          className="input-field !bg-white !text-sm"
          required
        />
      )}

      {rowKey === 'gender' && (
        <select
          value={draft.gender}
          onChange={(e) => setDraft({ ...draft, gender: e.target.value })}
          className="select-field !bg-white !text-sm"
        >
          <option value="">Prefer not to say</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </select>
      )}

      {rowKey === 'birthday' && (
        <input
          type="date"
          value={draft.birthday}
          onChange={(e) => setDraft({ ...draft, birthday: e.target.value })}
          className="input-field !bg-white !text-sm max-w-xs"
        />
      )}

      {rowKey === 'location' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={draft.city}
            onChange={(e) => setDraft({ ...draft, city: e.target.value })}
            placeholder="City (e.g. New Delhi)"
            className="input-field !bg-white !text-sm"
          />
          <select
            value={draft.state}
            onChange={(e) => setDraft({ ...draft, state: e.target.value })}
            className="select-field !bg-white !text-sm"
          >
            <option value="">Select State / UT</option>
            {INDIAN_STATES_AND_UTS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      )}

      {rowKey === 'bio' && (
        <textarea
          rows={3}
          maxLength={500}
          value={draft.bio}
          onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
          placeholder="Write a short introduction about your interests and goals..."
          className="input-field !bg-white !text-sm"
        />
      )}

      {rowKey === 'academic' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={draft.college}
              onChange={(e) => setDraft({ ...draft, college: e.target.value })}
              placeholder={isSchoolStudent ? 'School Name' : 'College Name'}
              className="input-field !bg-white !text-sm"
            />
            <input
              type="text"
              value={draft.academicMarks}
              onChange={(e) => setDraft({ ...draft, academicMarks: e.target.value })}
              placeholder="Marks % or CGPA"
              className="input-field !bg-white !text-sm"
            />
          </div>
          {isSchoolStudent ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={draft.grade}
                onChange={(e) => setDraft({ ...draft, grade: e.target.value })}
                className="select-field !bg-white !text-sm"
              >
                {SCHOOL_GRADES.map((g) => (
                  <option key={g} value={g}>
                    Class {g}
                  </option>
                ))}
              </select>
              <select
                value={draft.board}
                onChange={(e) => setDraft({ ...draft, board: e.target.value })}
                className="select-field !bg-white !text-sm"
              >
                {SCHOOL_BOARDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={draft.degree}
                onChange={(e) => setDraft({ ...draft, degree: e.target.value })}
                placeholder="Degree (e.g. B.Tech)"
                className="input-field !bg-white !text-sm"
              />
              <input
                type="text"
                value={draft.branch}
                onChange={(e) => setDraft({ ...draft, branch: e.target.value })}
                placeholder="Branch"
                className="input-field !bg-white !text-sm"
              />
              <select
                value={draft.graduationYear}
                onChange={(e) => setDraft({ ...draft, graduationYear: e.target.value })}
                className="select-field !bg-white !text-sm"
              >
                {GRADUATION_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {rowKey === 'skills' && (
        <input
          type="text"
          value={draft.skills}
          onChange={(e) => setDraft({ ...draft, skills: e.target.value })}
          placeholder="Comma-separated (e.g. Mathematics, Science, English, Python)"
          className="input-field !bg-white !text-sm"
        />
      )}

      {['portfolio', 'github', 'linkedin'].includes(rowKey) && (
        <input
          type="url"
          value={draft[rowKey]}
          onChange={(e) => setDraft({ ...draft, [rowKey]: e.target.value })}
          placeholder={`https://...`}
          className="input-field !bg-white !text-sm"
        />
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-3.5 py-1.5 rounded-xl border border-[#E6DFD3] bg-white text-xs font-bold text-[#5C544B] cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="btn-primary !py-1.5 !px-4 !text-xs"
        >
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>
    </form>
  );
}

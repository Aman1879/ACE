import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { getMyProfile, updateProfile, uploadAvatar } from '../../services/profileService';
import Avatar from '../../components/common/Avatar';
import VirtualIdCard from '../../components/profile/VirtualIdCard';
import ProgressBar from '../../components/common/ProgressBar';
import { FadeIn, StaggerGrid, StaggerItem } from '../../components/common/MotionPrimitives';
import {
  INDIAN_STATES_AND_UTS,
  SCHOOL_GRADES,
  SCHOOL_BOARDS,
  GRADUATION_YEARS,
} from '../../data/indianInstitutions';
import {
  Save,
  Sparkles,
  ExternalLink,
  Award,
  ShieldCheck,
  Camera,
  Upload,
  Edit3,
  X,
  Trash2,
  MapPin,
  GraduationCap,
  Github,
  Linkedin,
  Globe,
  Link2,
  CheckCircle2,
  CreditCard,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { user, loadUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [badges, setBadges] = useState([]);
  const [profileUser, setProfileUser] = useState(null);
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    phone: '',
    studentType: 'college',
    college: '',
    grade: '9',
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

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await getMyProfile();
      const pData = res.data?.data?.profile || res.data?.profile || res.data?.data || res.data;
      const uData = res.data?.data?.user || res.data?.user || user;
      const bList = res.data?.data?.badges || res.data?.badges || [];
      setBadges(bList);
      setProfileUser(uData);

      if (pData || uData) {
        setFormData({
          name: uData?.name || user?.name || '',
          bio: pData?.bio || '',
          phone: pData?.phone || '',
          studentType: pData?.studentType || uData?.studentType || 'college',
          college: pData?.college || uData?.college || '',
          grade: pData?.grade || '9',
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
    } catch {
      toast.error('Failed to load profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarFileSelected = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose a valid image file (PNG, JPG, WebP, or GIF).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image must be smaller than 10 MB.');
      return;
    }

    const tempPreviewUrl = URL.createObjectURL(file);
    const previousAvatar = formData.avatar;
    setFormData((prev) => ({ ...prev, avatar: tempPreviewUrl }));

    try {
      setUploadingPhoto(true);
      const data = new FormData();
      data.append('avatar', file);
      const res = await uploadAvatar(data);
      const uploadedUrl = res.data?.data?.avatar || tempPreviewUrl;
      setFormData((prev) => ({ ...prev, avatar: uploadedUrl }));
      toast.success('Profile photo uploaded & synced! ✨');
      await loadUser();
      await fetchProfile();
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

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleAvatarFileSelected(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const skillsArray = formData.skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const interestsArray = formData.careerInterests
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const isSchool = String(formData.studentType || '').toLowerCase().includes('school');
      const composedLocation =
        [formData.city, formData.state].filter(Boolean).join(', ') || formData.location;

      await updateProfile({
        ...formData,
        location: composedLocation,
        skills: skillsArray,
        careerInterests: interestsArray,
        degree: isSchool ? `Class ${formData.grade}` : formData.degree,
        branch: isSchool ? formData.board : formData.branch,
        graduationYear: isSchool ? undefined : formData.graduationYear,
      });

      toast.success('Profile saved successfully! ✨');
      setIsEditing(false);
      await loadUser();
      await fetchProfile();
    } catch {
      toast.error('Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const activeUser = profileUser || user;
  const isSchoolStudent = String(formData.studentType || activeUser?.studentType || '')
    .toLowerCase()
    .includes('school');
  const completionPercent = activeUser?.profileCompletionPercent || 65;

  const livePreviewUser = {
    ...(activeUser || {}),
    name: formData.name || activeUser?.name,
    studentType: formData.studentType || activeUser?.studentType,
    aceId: activeUser?.aceId || user?.aceId,
    username: activeUser?.username || user?.username,
    level: activeUser?.level || user?.level || 1,
    levelName: activeUser?.levelName || user?.levelName || 'Beginner',
    streak: activeUser?.streak || user?.streak || 1,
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

  return (
    <div className="space-y-6 pb-14">
      {/* Hidden File Input used across Photo Avatar Triggers */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleAvatarFileSelected(f);
          e.target.value = '';
        }}
      />

      {/* Page Header */}
      <FadeIn className="page-header">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#FF6B00]">
              VERIFIED STUDENT IDENTITY
            </span>
            {livePreviewUser.aceId && (
              <span className="px-2 py-0.5 rounded-full bg-[#171310] text-[#FFA116] text-[10px] font-mono font-bold border border-[#3B2F25]">
                ACE ID · {livePreviewUser.aceId}
              </span>
            )}
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1814] tracking-tight">
            {isSchoolStudent ? 'My School Profile' : 'My Student Profile'}
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">
            Manage your official Virtual ID Card, scannable QR profile, uploaded photo, and academic records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingPhoto}
            className="btn-secondary !py-2.5 !px-4 !text-xs flex items-center gap-1.5"
          >
            <Camera className="w-4 h-4 text-[#FF6B00]" />
            <span>{uploadingPhoto ? 'Uploading...' : 'Upload Photo'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsEditing((prev) => !prev)}
            className={`!py-2.5 !px-4 !text-xs flex items-center gap-1.5 rounded-xl font-bold transition-all ${
              isEditing
                ? 'bg-[#171310] text-white border border-white/10'
                : 'btn-primary shadow-orange'
            }`}
          >
            {isEditing ? (
              <>
                <X className="w-4 h-4" />
                <span>Close Editor</span>
              </>
            ) : (
              <>
                <Edit3 className="w-4 h-4" />
                <span>Edit Profile</span>
              </>
            )}
          </button>

          <a
            href={`/u/${livePreviewUser?.username}`}
            target="_blank"
            rel="noreferrer"
            className="btn-dark !py-2.5 !px-4 !text-xs flex items-center gap-1.5"
          >
            <ExternalLink className="w-4 h-4 text-[#FFA116]" />
            <span>{isSchoolStudent ? 'Public Profile' : 'View Portfolio'}</span>
          </a>
        </div>
      </FadeIn>

      {/* Official Virtual ID Card & Scannable QR Pass */}
      <FadeIn delay={0.03}>
        <div className="space-y-2">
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

      {/* Premium Studio Identity Overview OR Inline Studio Editor */}
      <AnimatePresence mode="wait">
        {!isEditing ? (
          <motion.div
            key="view-studio"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            {/* Left Identity Snapshot Card (5 cols) */}
            <div className="lg:col-span-5 card p-6 space-y-5 bg-white">
              <div className="flex items-center justify-between border-b border-[#E6DFD3] pb-3">
                <h3 className="text-base font-bold text-[#1C1814]">Profile Photo &amp; Bio</h3>
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="text-xs font-bold text-[#FF6B00] hover:underline flex items-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit Details
                </button>
              </div>

              <div className="flex items-center gap-4">
                <div className="relative group">
                  <Avatar name={formData.name || activeUser?.name} src={formData.avatar} size="xl" />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Upload new profile photo from computer"
                    className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#171310] text-white border-2 border-white flex items-center justify-center shadow-md hover:bg-[#FF6B00] transition-colors"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <h4 className="font-serif text-xl font-semibold text-[#1C1814] truncate">
                    {formData.name || 'Student'}
                  </h4>
                  <p className="text-xs font-mono text-[#645D54]">
                    @{livePreviewUser?.username} · ID {livePreviewUser?.aceId || 'Pending'}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingPhoto}
                      className="text-[11px] font-bold text-[#FF6B00] hover:underline flex items-center gap-1"
                    >
                      <Upload className="w-3 h-3" />
                      {uploadingPhoto ? 'Uploading...' : 'Change Photo'}
                    </button>
                    {formData.avatar && (
                      <button
                        type="button"
                        onClick={handleRemoveAvatar}
                        className="text-[11px] font-semibold text-gray-400 hover:text-rose-500"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-xs text-[#4C463F] leading-relaxed">
                {formData.bio || 'Add a short academic or personal bio in Edit Profile to introduce yourself.'}
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2 text-[#645D54]">
                  <MapPin className="w-4 h-4 text-[#FF6B00]" />
                  <span>
                    {[formData.city, formData.state].filter(Boolean).join(', ') ||
                      formData.location ||
                      'Location not set'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[#645D54]">
                  <GraduationCap className="w-4 h-4 text-[#57C76F]" />
                  <span>
                    {formData.college || (isSchoolStudent ? 'School not set' : 'College not set')}
                  </span>
                </div>
              </div>

              {/* Social Links Pills */}
              {(formData.github || formData.linkedin || formData.portfolio) && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E6DFD3]">
                  {formData.github && (
                    <a
                      href={formData.github}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] text-xs font-semibold hover:border-[#171310]"
                    >
                      <Github className="w-3.5 h-3.5" /> GitHub
                    </a>
                  )}
                  {formData.linkedin && (
                    <a
                      href={formData.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] text-xs font-semibold hover:border-sky-600"
                    >
                      <Linkedin className="w-3.5 h-3.5 text-sky-600" /> LinkedIn
                    </a>
                  )}
                  {formData.portfolio && (
                    <a
                      href={formData.portfolio}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] text-xs font-semibold hover:border-[#57C76F]"
                    >
                      <Globe className="w-3.5 h-3.5 text-[#57C76F]" /> Website
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Right Academic & Completion Card (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              <div className="card p-6 bg-gradient-to-r from-white via-[#FFF1E6]/40 to-[#F3FBF3]/40 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#57C76F] to-emerald-600 text-white flex items-center justify-center font-bold shadow-green">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#1C1814]">
                        Profile Strength:{' '}
                        <span className="font-mono text-[#57C76F]">{completionPercent}%</span>
                      </h3>
                      <p className="text-xs text-[#6B7280]">
                        Complete your details and upload a photo to make your Virtual ID Card shine.
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-white text-xs font-bold text-[#57C76F] border border-[#D4F0DA] self-start sm:self-auto">
                    {completionPercent >= 100 ? 'Verified Complete ✓' : 'Active'}
                  </span>
                </div>
                <ProgressBar progress={completionPercent} color="bg-[#57C76F]" height="h-2.5" />
              </div>

              <div className="card p-6 bg-white space-y-4">
                <div className="flex items-center justify-between border-b border-[#E6DFD3] pb-3">
                  <h3 className="text-base font-bold text-[#1C1814]">
                    Academic Details &amp; Highlights
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="btn-secondary !py-1.5 !px-3 !text-xs flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#FF6B00]" />
                    Edit Academic Info
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3]">
                    <span className="text-[10px] font-mono uppercase text-[#645D54] block">
                      {isSchoolStudent ? 'School Name' : 'College / University'}
                    </span>
                    <span className="font-bold text-[#1C1814] mt-0.5 block">
                      {formData.college || 'Not specified'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3]">
                    <span className="text-[10px] font-mono uppercase text-[#645D54] block">
                      {isSchoolStudent ? 'Class & Board' : 'Course & Branch'}
                    </span>
                    <span className="font-bold text-[#1C1814] mt-0.5 block">
                      {isSchoolStudent
                        ? `Class ${formData.grade} · ${formData.board}`
                        : `${formData.degree}${formData.branch ? ` in ${formData.branch}` : ''}`}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3]">
                    <span className="text-[10px] font-mono uppercase text-[#645D54] block">
                      {isSchoolStudent ? 'Academic Session' : 'Graduation Batch'}
                    </span>
                    <span className="font-bold text-[#1C1814] mt-0.5 block">
                      {isSchoolStudent ? `${new Date().getFullYear()}–${new Date().getFullYear() + 1}` : `Batch ${formData.graduationYear}`}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3]">
                    <span className="text-[10px] font-mono uppercase text-[#645D54] block">
                      Academic Marks / Score
                    </span>
                    <span className="font-bold text-[#57C76F] font-mono mt-0.5 block">
                      {formData.academicMarks || 'Add marks in Edit Profile'}
                    </span>
                  </div>
                </div>

                {skillsChips.length > 0 && (
                  <div className="pt-2">
                    <span className="text-[10px] font-mono font-bold uppercase text-[#645D54] block mb-2">
                      {isSchoolStudent ? 'Subjects & Interests' : 'Technical Skills'}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {skillsChips.map((sk) => (
                        <span
                          key={sk}
                          className="px-2.5 py-1 rounded-lg bg-[#FFF1E6] text-[#FF6B00] border border-orange-200 text-xs font-semibold"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="edit-studio"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onSubmit={handleSubmit}
            className="space-y-6"
          >
            {/* Studio Photo Upload + Basic Identity */}
            <div className="card p-6 sm:p-8 space-y-6 border-2 border-[#D8B692]/50">
              <div className="flex items-center justify-between pb-3 border-b border-[#E6DFD3]">
                <div>
                  <h3 className="text-base font-bold text-[#1C1814]">
                    Profile Picture &amp; Basic Identity
                  </h3>
                  <p className="text-xs text-[#6B7280]">
                    Drag &amp; drop a portrait photo from your computer or click to browse files.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-orange-50 text-[#FF6B00] text-[10px] font-bold border border-orange-200">
                  Editing Mode
                </span>
              </div>

              {/* Premium File Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                className={`p-5 rounded-2xl border-2 border-dashed transition-all flex flex-col sm:flex-row items-center gap-6 ${
                  dragActive
                    ? 'border-[#FF6B00] bg-[#FFF1E6]/60'
                    : 'border-[#D8B692]/60 bg-[#FAF7F2]/80'
                }`}
              >
                <div className="relative shrink-0">
                  <Avatar name={formData.name || activeUser?.name} src={formData.avatar} size="2xl" />
                  {uploadingPhoto && (
                    <div className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center text-white text-xs font-bold">
                      Saving...
                    </div>
                  )}
                </div>

                <div className="flex-1 w-full space-y-3 text-center sm:text-left">
                  <div>
                    <h4 className="text-sm font-bold text-[#1C1814]">
                      Upload Profile Image from File
                    </h4>
                    <p className="text-xs text-[#645D54] mt-0.5">
                      PNG, JPG, WebP up to 10 MB. Updates your Avatar, Virtual ID Card &amp; Public QR profile immediately.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingPhoto}
                      className="btn-primary !py-2 !px-4 !text-xs flex items-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingPhoto ? 'Uploading Image...' : 'Choose Image File'}</span>
                    </button>

                    {formData.avatar && (
                      <button
                        type="button"
                        onClick={handleRemoveAvatar}
                        disabled={uploadingPhoto}
                        className="btn-secondary !py-2 !px-3.5 !text-xs text-rose-600 flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove Photo</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowUrlInput((s) => !s)}
                      className="text-xs font-semibold text-[#645D54] hover:text-[#1C1814] flex items-center gap-1 px-2 py-1"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>{showUrlInput ? 'Hide URL' : 'Or paste URL'}</span>
                    </button>
                  </div>

                  {showUrlInput && (
                    <div className="pt-2">
                      <input
                        type="url"
                        value={formData.avatar}
                        onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
                        placeholder="https://images.unsplash.com/... or Cloudinary URL"
                        className="input-field !text-xs"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label">Contact Phone (Kept Private)</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="label">Bio &amp; Headline</label>
                <textarea
                  rows={3}
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  placeholder={
                    isSchoolStudent
                      ? 'e.g. Class 9 CBSE scholar passionate about Mathematics & Robotics.'
                      : 'e.g. Full-Stack Engineer passionate about Node.js and distributed systems.'
                  }
                  className="textarea-field"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Location / City Display</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="e.g. Bangalore, India"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label">Timezone (Used for Streak Calculation)</label>
                  <select
                    value={formData.timezone}
                    onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                    className="select-field"
                  >
                    <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">America/New York (EST)</option>
                    <option value="America/Los_Angeles">America/Los Angeles (PST)</option>
                    <option value="Europe/London">Europe/London (GMT)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Academic Qualifications */}
            <div className="card p-6 sm:p-8 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E6DFD3]">
                <h3 className="text-base font-bold text-[#1C1814]">Academic Qualifications</h3>
                <div className="flex items-center gap-1.5 bg-[#FAF7F2] p-1 rounded-xl border border-[#E6DFD3]">
                  {[
                    { id: 'college', label: 'College Student' },
                    { id: 'school', label: 'School Student' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, studentType: t.id })}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                        String(formData.studentType).toLowerCase().includes(t.id)
                          ? 'bg-[#9F8566] text-white'
                          : 'text-[#645D54] hover:text-[#1C1814]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">
                    {isSchoolStudent ? 'School Name' : 'College / University Name'}
                  </label>
                  <input
                    type="text"
                    value={formData.college}
                    onChange={(e) => setFormData({ ...formData, college: e.target.value })}
                    placeholder={
                      isSchoolStudent
                        ? 'e.g. Delhi Public School'
                        : 'e.g. Indian Institute of Technology'
                    }
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="label">Academic Marks / Percentage / CGPA</label>
                  <input
                    type="text"
                    value={formData.academicMarks}
                    onChange={(e) => setFormData({ ...formData, academicMarks: e.target.value })}
                    placeholder="e.g. 94.6% or 9.2 CGPA"
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">State / UT</label>
                  <select
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="select-field"
                  >
                    <option value="">Select State / UT</option>
                    {INDIAN_STATES_AND_UTS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">City</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="e.g. New Delhi"
                    className="input-field"
                  />
                </div>
              </div>

              {isSchoolStudent ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Grade / Class (6–10)</label>
                    <select
                      value={formData.grade}
                      onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                      className="select-field"
                    >
                      {SCHOOL_GRADES.map((g) => (
                        <option key={g} value={g}>
                          Class {g}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Education Board</label>
                    <select
                      value={formData.board}
                      onChange={(e) => setFormData({ ...formData, board: e.target.value })}
                      className="select-field"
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
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="label">Course / Degree</label>
                      <select
                        value={formData.degree}
                        onChange={(e) => setFormData({ ...formData, degree: e.target.value })}
                        className="select-field"
                      >
                        <option value="B.Tech">B.Tech / B.E.</option>
                        <option value="BCA">BCA</option>
                        <option value="B.Sc">B.Sc</option>
                        <option value="B.Com">B.Com</option>
                        <option value="BBA">BBA</option>
                        <option value="B.A.">B.A.</option>
                        <option value="M.Tech">M.Tech</option>
                        <option value="MCA">MCA</option>
                        <option value="MBA">MBA</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="label">Branch / Specialization</label>
                      <input
                        type="text"
                        value={formData.branch}
                        onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                        placeholder="e.g. Computer Science and Engineering"
                        className="input-field"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="label">Batch / Graduation Year</label>
                    <select
                      value={
                        GRADUATION_YEARS.includes(String(formData.graduationYear))
                          ? String(formData.graduationYear)
                          : '2026'
                      }
                      onChange={(e) => setFormData({ ...formData, graduationYear: e.target.value })}
                      className="select-field"
                    >
                      {GRADUATION_YEARS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>

            {/* Links & Skills */}
            {!isSchoolStudent && (
              <div className="card p-6 sm:p-8 space-y-4">
                <h3 className="text-base font-bold text-[#1C1814] pb-3 border-b border-[#E6DFD3]">
                  Online Presence &amp; Links
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">GitHub Profile URL</label>
                    <input
                      type="url"
                      value={formData.github}
                      onChange={(e) => setFormData({ ...formData, github: e.target.value })}
                      placeholder="https://github.com/username"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label">LinkedIn Profile URL</label>
                    <input
                      type="url"
                      value={formData.linkedin}
                      onChange={(e) => setFormData({ ...formData, linkedin: e.target.value })}
                      placeholder="https://linkedin.com/in/username"
                      className="input-field"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Personal Website / Portfolio</label>
                    <input
                      type="url"
                      value={formData.portfolio}
                      onChange={(e) => setFormData({ ...formData, portfolio: e.target.value })}
                      placeholder="https://mywebsite.dev"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label">Twitter / X Profile</label>
                    <input
                      type="url"
                      value={formData.twitter}
                      onChange={(e) => setFormData({ ...formData, twitter: e.target.value })}
                      placeholder="https://twitter.com/username"
                      className="input-field"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="card p-6 sm:p-8 space-y-4">
              <h3 className="text-base font-bold text-[#1C1814] pb-3 border-b border-[#E6DFD3]">
                {isSchoolStudent ? 'Favorite Subjects & Hobbies' : 'Skills & Target Roles'}
              </h3>

              <div>
                <label className="label">
                  {isSchoolStudent
                    ? 'Subjects & Strengths (comma separated)'
                    : 'Highlighted Technical Skills (comma separated)'}
                </label>
                <input
                  type="text"
                  value={formData.skills}
                  onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                  placeholder={
                    isSchoolStudent
                      ? 'e.g. Mathematics, Physics, Coding, Debate'
                      : 'e.g. React.js, Node.js, Python, MongoDB, Docker, AWS'
                  }
                  className="input-field"
                />
              </div>

              <div>
                <label className="label">
                  {isSchoolStudent
                    ? 'Academic Interests / Dream Goals'
                    : 'Career Interests / Desired Roles'}
                </label>
                <input
                  type="text"
                  value={formData.careerInterests}
                  onChange={(e) => setFormData({ ...formData, careerInterests: e.target.value })}
                  placeholder={
                    isSchoolStudent
                      ? 'e.g. Science Olympiad, Robotics, Astrophysics'
                      : 'e.g. Software Engineer, Frontend Engineer, AI Systems'
                  }
                  className="input-field"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="btn-secondary !py-3 !px-6"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || loading}
                className="btn-primary btn-lg shadow-orange !py-3 !px-8 flex items-center gap-2"
              >
                <Save className="w-5 h-5" />
                {saving ? 'Saving Profile...' : 'Save All Changes'}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Earned Badges & Verified Honors Showcase */}
      <FadeIn delay={0.05}>
        <div className="card p-6 bg-white space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E6DFD3]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-orange-100 text-[#FF6B00] flex items-center justify-center font-bold">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#1C1814]">
                  Earned Badges &amp; Verified Honors ({badges.length})
                </h3>
                <p className="text-xs text-[#6B7280]">
                  Verifiable academic and consistency honors stamped to your ACE profile.
                </p>
              </div>
            </div>
            <Link
              to="/dashboard/achievements"
              className="text-xs font-bold text-[#FF6B00] hover:underline"
            >
              Explore Milestones &gt;
            </Link>
          </div>

          {badges.length > 0 ? (
            <StaggerGrid stagger={0.04} className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {badges.map((b) => (
                <StaggerItem key={b._id || b.slug}>
                  <motion.div
                    whileHover={{ y: -3 }}
                    className="h-full p-3 rounded-xl border border-emerald-200/80 bg-gradient-to-br from-[#F3FBF3] to-white hover:border-[#57C76F] transition-all text-center space-y-1 shadow-sm"
                  >
                    <div className="text-2xl filter drop-shadow-xs">{b.icon || '🏅'}</div>
                    <div className="text-xs font-black text-gray-900 leading-tight">{b.name}</div>
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider ${
                        b.rarity === 'Legendary'
                          ? 'bg-amber-100 text-amber-800 border border-amber-300'
                          : b.rarity === 'Epic'
                          ? 'bg-purple-100 text-purple-800 border border-purple-200'
                          : b.rarity === 'Rare'
                          ? 'bg-blue-100 text-blue-800 border border-blue-200'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {b.rarity || 'Common'}
                    </span>
                    <p className="text-[10px] text-gray-500 line-clamp-1">{b.description}</p>
                    <div className="text-[9px] font-bold text-emerald-600 pt-1 border-t border-emerald-100 flex items-center justify-center space-x-1">
                      <ShieldCheck className="w-3 h-3" />
                      <span>Earned</span>
                    </div>
                  </motion.div>
                </StaggerItem>
              ))}
            </StaggerGrid>
          ) : (
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-500 flex items-center justify-between">
              <span>
                No badges unlocked yet. Complete daily study goals or add achievements to unlock badges!
              </span>
              <Link to="/dashboard/streak" className="font-bold text-[#FF6B00] hover:underline shrink-0 ml-2">
                View Streak &gt;
              </Link>
            </div>
          )}
        </div>
      </FadeIn>
    </div>
  );
}

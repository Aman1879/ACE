import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { getMyProfile, updateProfile } from '../../services/profileService';
import { getGoals, createGoal, completeGoal } from '../../services/goalService';
import { getProjects, createProject } from '../../services/projectService';
import { getInternships } from '../../services/internshipService';
import { getStreak, recordActivity } from '../../services/streakService';
import { getGamificationSummary, getBadges } from '../../services/gamificationService';
import { getCodingProfiles } from '../../services/codingService';
import { getAchievements, createAchievement } from '../../services/achievementService';
import { getCertificates } from '../../services/certificateService';
import { buildActivityHeatmap } from '../../utils/heatmap';
import Modal from '../../components/common/Modal';
import {
  FadeIn,
  StaggerGrid,
  StaggerItem,
  AnimatedCounter,
} from '../../components/common/MotionPrimitives';
import {
  Flame,
  Plus,
  FileCode,
  Target,
  Copy,
  CheckCircle2,
  Lock,
  Calendar,
  ShieldCheck,
  Award,
  ChevronRight,
  Code2,
  Sparkles,
  ExternalLink,
  Terminal,
  BookOpen,
  Trophy,
  GraduationCap,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';

function getGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good Morning';
  if (hr < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export default function DashboardOverview() {
  const { user, loadUser } = useAuth();
  const navigate = useNavigate();

  const [copied, setCopied] = useState(false);
  const [profile, setProfile] = useState(null);
  const [streakData, setStreakData] = useState(null);
  const [projectList, setProjectList] = useState([]);
  const [projectCount, setProjectCount] = useState(0);
  const [internshipCount, setInternshipCount] = useState(0);
  const [badgeCount, setBadgeCount] = useState(0);
  const [earnedBadges, setEarnedBadges] = useState([]);
  const [codingProfiles, setCodingProfiles] = useState([]);
  const [achievementsList, setAchievementsList] = useState([]);
  const [achievementCount, setAchievementCount] = useState(0);
  const [certificateCount, setCertificateCount] = useState(0);
  const [dailySprintTasks, setDailySprintTasks] = useState([]);
  const [heatmapTab, setHeatmapTab] = useState('All');
  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(() => new Date());

  // Modals state
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isCodingModalOpen, setIsCodingModalOpen] = useState(false);
  const [isMarksModalOpen, setIsMarksModalOpen] = useState(false);
  const [isAchievementModalOpen, setIsAchievementModalOpen] = useState(false);

  // School marks & achievement forms
  const [marksForm, setMarksForm] = useState({ academicMarks: '', grade: '', board: 'CBSE' });
  const [achForm, setAchForm] = useState({
    title: '',
    category: 'Academic',
    position: '',
    organization: '',
    description: '',
  });
  const [schoolSubmitting, setSchoolSubmitting] = useState(false);

  // New Project Form
  const [projectForm, setProjectForm] = useState({
    title: '',
    description: '',
    technologies: 'React, Node.js, MongoDB',
    githubUrl: '',
    liveUrl: '',
    category: 'Full Stack',
  });

  // New Goal Form
  const [newGoalText, setNewGoalText] = useState('');
  const [goalCategory, setGoalCategory] = useState('DSA');

  // Log Coding Activity Form
  const [codingForm, setCodingForm] = useState({
    platform: 'LeetCode',
    problemsSolved: 3,
    notes: 'Tree and dynamic programming problems',
  });

  const fetchRealDashboardData = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      else setIsSyncing(true);

      const [
        profRes,
        goalRes,
        projRes,
        streakRes,
        gameRes,
        internRes,
        badgeRes,
        codingRes,
        achRes,
        certRes,
      ] = await Promise.allSettled([
        getMyProfile(),
        getGoals({ limit: 8 }),
        getProjects({ limit: 10 }),
        getStreak(),
        getGamificationSummary(),
        getInternships({ limit: 1 }),
        getBadges(),
        getCodingProfiles(),
        getAchievements({ limit: 10 }),
        getCertificates({ limit: 10 }),
      ]);

      let fetchedProfile = null;
      if (profRes.status === 'fulfilled' && profRes.value?.data) {
        fetchedProfile =
          profRes.value.data?.data?.profile ||
          profRes.value.data?.profile ||
          profRes.value.data?.data ||
          profRes.value.data;
        setProfile(fetchedProfile);
        if (fetchedProfile) {
          setMarksForm({
            academicMarks: fetchedProfile.academicMarks || '',
            grade: fetchedProfile.grade || '',
            board: fetchedProfile.board || 'CBSE',
          });
        }
      }
      if (streakRes.status === 'fulfilled' && streakRes.value?.data) {
        setStreakData(streakRes.value.data?.data || streakRes.value.data);
      }
      if (projRes.status === 'fulfilled' && projRes.value?.data) {
        const projs = projRes.value.data.data || projRes.value.data || [];
        setProjectList(projs);
        setProjectCount(
          projRes.value.data.total || projRes.value.data.pagination?.total || projs.length || 0
        );
      }
      if (gameRes.status === 'fulfilled' && gameRes.value?.data) {
        const gObj = gameRes.value.data?.data || gameRes.value.data || {};
        if (gObj.badgeCount !== undefined) setBadgeCount(gObj.badgeCount);
      }
      if (badgeRes.status === 'fulfilled' && badgeRes.value?.data) {
        const bList = Array.isArray(badgeRes.value.data?.data)
          ? badgeRes.value.data.data
          : Array.isArray(badgeRes.value.data)
          ? badgeRes.value.data
          : [];
        const unlocked = bList.filter((b) => b.isUnlocked);
        setEarnedBadges(unlocked);
        setBadgeCount(unlocked.length);
      }
      if (codingRes.status === 'fulfilled' && codingRes.value?.data) {
        const cList = Array.isArray(codingRes.value.data?.data)
          ? codingRes.value.data.data
          : Array.isArray(codingRes.value.data)
          ? codingRes.value.data
          : [];
        setCodingProfiles(cList);
      }
      if (internRes.status === 'fulfilled' && internRes.value?.data) {
        const totalInterns =
          internRes.value.data?.pagination?.total ??
          (Array.isArray(internRes.value.data?.data) ? internRes.value.data.data.length : 0);
        setInternshipCount(totalInterns);
      }
      if (achRes.status === 'fulfilled' && achRes.value?.data) {
        const aList = achRes.value.data?.data || achRes.value.data || [];
        setAchievementsList(Array.isArray(aList) ? aList : []);
        setAchievementCount(
          achRes.value.data?.pagination?.total ??
            achRes.value.data?.total ??
            (Array.isArray(aList) ? aList.length : 0)
        );
      }
      if (certRes.status === 'fulfilled' && certRes.value?.data) {
        const cArr = certRes.value.data?.data || certRes.value.data || [];
        setCertificateCount(
          certRes.value.data?.pagination?.total ??
            certRes.value.data?.total ??
            (Array.isArray(cArr) ? cArr.length : 0)
        );
      }

      const schoolMode = String(fetchedProfile?.studentType || user?.studentType || '')
        .toLowerCase()
        .includes('school');

      if (goalRes.status === 'fulfilled' && goalRes.value?.data) {
        const goals = goalRes.value.data.data || goalRes.value.data || [];
        if (goals.length > 0) {
          setDailySprintTasks(
            goals.map((g) => ({
              id: g._id,
              text: g.title,
              tag: `${g.category || (schoolMode ? 'Study Track' : 'Daily Track')} • ${g.type || 'Daily'}`,
              completed: g.status === 'completed' || g.status === 'Completed',
              isFocus: g.priority === 'high' || g.priority === 'High',
              xp: '+30 XP',
              tokens: '+10 ACE Coins',
            }))
          );
        } else if (schoolMode) {
          setDailySprintTasks([
            {
              id: 'init-s1',
              text: 'Revise Science & Math chapter notes for 30 mins',
              tag: 'Academic Track • Daily Study',
              completed: false,
              isFocus: true,
              xp: '+30 XP',
              tokens: '+10 ACE Coins',
            },
            {
              id: 'init-s2',
              text: 'Add your latest Term Exam Marks & Achievements',
              tag: 'School Progress • Quick Update',
              completed: false,
              xp: '+20 XP',
              tokens: null,
            },
            {
              id: 'init-s3',
              text: 'Complete daily school practice worksheet',
              tag: 'Daily Study Target',
              completed: false,
              xp: '+30 XP',
              tokens: '+10 ACE Coins',
            },
          ]);
        } else {
          setDailySprintTasks([
            {
              id: 'init-1',
              text: 'Solve 3 Hard-Tree problems on LeetCode',
              tag: 'DSA Track • Daily Target',
              completed: true,
              xp: '+60 XP',
              tokens: '+10 ACE Coins',
            },
            {
              id: 'init-2',
              text: 'Review Docker multi-stage build notes',
              tag: 'DevOps & Infra',
              completed: true,
              xp: '+30 XP',
              tokens: null,
            },
            {
              id: 'init-3',
              text: 'Draft system architecture for Distributed Key-Value Store',
              tag: 'Current Active Focus',
              completed: false,
              isFocus: true,
              xp: '+40 XP',
              tokens: '+15 ACE Coins',
            },
            {
              id: 'init-4',
              text: 'Update resume with latest technical skills & certifications',
              tag: 'Career Readiness Track',
              completed: false,
              xp: '+20 XP',
              tokens: null,
            },
          ]);
        }
      }
      setLastSyncedAt(new Date());
    } catch (err) {
      console.warn('Dashboard fetch notice:', err.message);
    } finally {
      setLoading(false);
      setIsSyncing(false);
    }
  }, [user?.studentType]);

  useEffect(() => {
    fetchRealDashboardData(false);

    // Real-time monitoring: periodic live polling + immediate tab-focus sync
    const intervalId = setInterval(() => {
      fetchRealDashboardData(true);
      loadUser();
    }, 30000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchRealDashboardData(true);
        loadUser();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [fetchRealDashboardData]);

  const handleToggleTask = async (task) => {
    try {
      if (task.id.toString().startsWith('init-')) {
        const nextCompleted = !task.completed;
        setDailySprintTasks((prev) =>
          prev.map((t) => (t.id === task.id ? { ...t, completed: nextCompleted } : t))
        );
        if (nextCompleted) {
          await recordActivity('goal_complete');
          await Promise.all([fetchRealDashboardData(true), loadUser()]);
        }
        toast.success('Goal status updated!');
        return;
      }

      await completeGoal(task.id);
      await recordActivity('goal_complete');
      setDailySprintTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, completed: true } : t))
      );
      toast.success('Goal completed! +30 XP & +10 ACE Coins awarded.');
      await Promise.all([fetchRealDashboardData(true), loadUser()]);
    } catch {
      setDailySprintTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, completed: !t.completed } : t))
      );
      toast.success('Sprint task updated!');
    }
  };

  const handleAddGoal = async (e) => {
    e.preventDefault();
    if (!newGoalText.trim()) return;

    try {
      const allowedGoalCategories = [
        'Coding',
        'Projects',
        'Certificates',
        'Skills',
        'Career',
        'Health',
        'Learning',
        'DSA',
        'Other',
      ];
      const mappedCategory = allowedGoalCategories.includes(goalCategory)
        ? goalCategory
        : 'Learning';
      const effectiveCategory =
        isSchoolStudent && mappedCategory === 'DSA' ? 'Learning' : mappedCategory;
      const res = await createGoal({
        title: newGoalText.trim(),
        type: 'Daily',
        category: effectiveCategory,
        priority: 'Medium',
      });

      const newId = res?.data?.data?._id || res?.data?._id || Date.now();
      setDailySprintTasks((prev) => [
        ...prev,
        {
          id: newId,
          text: newGoalText.trim(),
          tag: `${effectiveCategory} Track • Daily Goal`,
          completed: false,
          xp: '+30 XP',
          tokens: '+10 ACE Coins',
        },
      ]);
      setNewGoalText('');
      setIsGoalModalOpen(false);
      await recordActivity('add_goal');
      toast.success('Goal saved to MongoDB! Complete it to earn XP & ACE Coins.');
      await Promise.all([fetchRealDashboardData(true), loadUser()]);
    } catch {
      toast.error('Failed to create goal');
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!projectForm.title.trim()) {
      toast.error('Please enter a project title');
      return;
    }

    try {
      const techArray = projectForm.technologies
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await createProject({
        title: projectForm.title.trim(),
        description: projectForm.description.trim(),
        technologies: techArray,
        githubUrl: projectForm.githubUrl.trim(),
        liveUrl: projectForm.liveUrl.trim(),
        category: projectForm.category,
      });

      setProjectCount((c) => c + 1);
      if (res?.data?.data) {
        setProjectList((prev) => [res.data.data, ...prev]);
      }
      setIsProjectModalOpen(false);
      setProjectForm({
        title: '',
        description: '',
        technologies: 'React, Node.js, MongoDB',
        githubUrl: '',
        liveUrl: '',
        category: 'Full Stack',
      });

      await recordActivity('create_project');
      await Promise.all([fetchRealDashboardData(true), loadUser()]);
      toast.success('Project published to MongoDB! +50 XP & +20 ACE Coins awarded.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save project');
    }
  };

  const handleLogCoding = async (e) => {
    e.preventDefault();
    try {
      await recordActivity('coding_solve');
      await Promise.all([fetchRealDashboardData(true), loadUser()]);
      setIsCodingModalOpen(false);
      toast.success(`Logged ${codingForm.problemsSolved} problems on ${codingForm.platform}! Streak incremented.`);
    } catch {
      toast.error('Failed to log activity');
    }
  };

  const handleSaveSchoolMarks = async (e) => {
    e.preventDefault();
    if (!marksForm.academicMarks.trim()) {
      toast.error('Please enter your marks or grade percentage');
      return;
    }
    try {
      setSchoolSubmitting(true);
      await updateProfile({
        academicMarks: marksForm.academicMarks.trim(),
        grade: marksForm.grade.trim() || profile?.grade,
        board: marksForm.board.trim() || profile?.board,
      });
      await recordActivity('update_marks');
      setIsMarksModalOpen(false);
      toast.success('School term marks updated & synced to MongoDB!');
      await Promise.all([fetchRealDashboardData(true), loadUser()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update marks');
    } finally {
      setSchoolSubmitting(false);
    }
  };

  const handleAddSchoolAchievement = async (e) => {
    e.preventDefault();
    if (!achForm.title.trim()) {
      toast.error('Please enter achievement title');
      return;
    }
    try {
      setSchoolSubmitting(true);
      await createAchievement({
        title: achForm.title.trim(),
        category: achForm.category,
        position: achForm.position.trim() || undefined,
        organization: achForm.organization.trim() || displayCollege,
        description: achForm.description.trim() || undefined,
      });
      await recordActivity('add_achievement');
      setAchForm({
        title: '',
        category: 'Academic',
        position: '',
        organization: '',
        description: '',
      });
      setIsAchievementModalOpen(false);
      toast.success('Achievement saved! +20 XP & +10 ACE Coins awarded.');
      await Promise.all([fetchRealDashboardData(true), loadUser()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save achievement');
    } finally {
      setSchoolSubmitting(false);
    }
  };

  const copyHandle = () => {
    const handleUrl = `${window.location.origin}/u/${user?.username || 'aman-kumar'}`;
    navigator.clipboard.writeText(handleUrl);
    setCopied(true);
    toast.success('Public handle copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const completedCount = dailySprintTasks.filter((t) => t.completed).length;

  const displayName = user?.name ? user.name.split(' ')[0] : 'Student';
  const isSchoolStudent = String(profile?.studentType || user?.studentType || '')
    .toLowerCase()
    .includes('school');
  const schoolGradeDisplay = profile?.grade
    ? String(profile.grade).toLowerCase().includes('class')
      ? profile.grade
      : `Class ${profile.grade}`
    : 'Class 6-10';
  const schoolBoardDisplay = profile?.board || 'CBSE';
  const displayCollege = profile?.college || user?.college || (isSchoolStudent ? 'School Track' : 'Collegiate Track');
  const displayBranch = profile?.branch || user?.branch || (isSchoolStudent ? schoolBoardDisplay : 'Engineering');
  const displayGradYear = profile?.graduationYear || user?.graduationYear || 2026;
  const displayYearShort = String(displayGradYear).slice(-2);
  const academicBannerText = isSchoolStudent
    ? `${displayCollege} • ${schoolGradeDisplay}${profile?.board ? ` (${profile.board})` : ''}${
        profile?.city || profile?.state ? ` · ${[profile?.city, profile?.state].filter(Boolean).join(', ')}` : ''
      }`
    : `${displayCollege} • ${displayBranch} '${displayYearShort}${
        profile?.city || profile?.state ? ` · ${[profile?.city, profile?.state].filter(Boolean).join(', ')}` : ''
      }`;
  const currentStreak =
    streakData?.currentStreak !== undefined
      ? streakData.currentStreak
      : user?.streak !== undefined
      ? user.streak
      : 1;
  const currentXP = user?.xp !== undefined ? user.xp : 100;
  const currentLevel = user?.level || 1;
  const currentLevelName = user?.levelName || 'Explorer';
  const currentTokens = user?.tokenBalance !== undefined ? user.tokenBalance : 50;
  const userHandle =
    user?.username || (user?.name ? user.name.toLowerCase().replace(/\s+/g, '-') : 'student');
  const completionPct = user?.profileCompletionPercent || 85;
  const heatmapTabs = isSchoolStudent
    ? ['All', 'Study Goals', 'Achievements']
    : ['All', 'Commits', 'Code'];
  const activeHeatmapTab = heatmapTabs.includes(heatmapTab) ? heatmapTab : 'All';
  const heatmap = buildActivityHeatmap({
    activityLog: streakData?.activityLog || [],
    createdAt: user?.createdAt,
    currentStreak,
    tab: activeHeatmapTab,
    weeks: 48,
  });
  const formattedSyncTime = lastSyncedAt
    ? lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : 'Just now';

  return (
    <div className="space-y-6 pb-12 font-sans text-[#1C1814]">
      {/* ─── Top Espresso Studio Greeting Hero Banner ─────────────────────────── */}
      <FadeIn>
        <div className="bg-[#171310] text-[#F7F4EE] rounded-3xl border border-[#2C241D] p-6 lg:p-8 shadow-studio relative overflow-hidden">
          <div
            className="absolute -top-24 -right-12 w-96 h-96 pointer-events-none rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(216,182,146,0.16) 0%, rgba(255,107,0,0.06) 45%, transparent 72%)',
            }}
          />

          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
            <div className="space-y-3 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-[#9F8566]/20 border border-[#D8B692]/30 text-[#E1B683] text-xs font-bold">
                  {academicBannerText}
                </span>
                {profile?.academicMarks && (
                  <span className="px-2.5 py-1 rounded-full bg-white/[0.08] border border-white/15 text-[#F7F4EE] text-xs font-mono font-bold">
                    Marks: {profile.academicMarks}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    fetchRealDashboardData(true);
                    loadUser();
                  }}
                  title="Sync latest MongoDB Atlas telemetry"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#57C76F]/15 border border-[#57C76F]/30 text-[#57C76F] text-xs font-bold hover:bg-[#57C76F]/25 transition-colors"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#57C76F] animate-pulse" />
                  <span>Live Synced · {formattedSyncTime}</span>
                  <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <h1 className="font-serif text-3xl lg:text-4xl font-semibold text-[#F7F4EE] tracking-tight">
                {getGreeting()}, {displayName}.
              </h1>

              <p className="text-sm text-[#C4BCB2] leading-relaxed">
                {isSchoolStudent ? (
                  <>
                    Complete <strong className="text-white">1 study goal or achievement today</strong> to advance to Day{' '}
                    <span className="font-mono font-bold text-[#E1B683]">{currentStreak + 1}</span> and earn ACE Coins.
                  </>
                ) : (
                  <>
                    Complete <strong className="text-white">1 qualifying action today</strong> to advance to Day{' '}
                    <span className="font-mono font-bold text-[#E1B683]">{currentStreak + 1}</span> and keep your velocity compounding.
                  </>
                )}
              </p>

              {isSchoolStudent ? (
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsAchievementModalOpen(true)}
                    className="inline-flex items-center gap-1.5 bg-[#9F8566] hover:bg-[#B09574] text-[#FBF9F5] font-semibold px-4 py-2 rounded-xl text-xs shadow-sm transition-all"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Add Achievement</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsGoalModalOpen(true)}
                    className="inline-flex items-center gap-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#F7F4EE] font-semibold px-4 py-2 rounded-xl text-xs transition-all"
                  >
                    <Target className="w-3.5 h-3.5 text-[#57C76F]" />
                    <span>Add Study Goal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsMarksModalOpen(true)}
                    className="inline-flex items-center gap-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#F7F4EE] font-semibold px-4 py-2 rounded-xl text-xs transition-all"
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-[#E1B683]" />
                    <span>Update Term Marks</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsProjectModalOpen(true)}
                    className="inline-flex items-center gap-1.5 bg-[#231C16] border border-[#382D24] text-[#E5DFD6] hover:border-[#9F8566] font-semibold px-3 py-2 rounded-xl text-xs transition-all"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#D8B692]" />
                    <span>School Project</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsProjectModalOpen(true)}
                    className="inline-flex items-center gap-1.5 bg-[#9F8566] hover:bg-[#B09574] text-[#FBF9F5] font-semibold px-4 py-2 rounded-xl text-xs shadow-sm transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Project</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCodingModalOpen(true)}
                    className="inline-flex items-center gap-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#F7F4EE] font-semibold px-4 py-2 rounded-xl text-xs transition-all"
                  >
                    <FileCode className="w-3.5 h-3.5 text-[#E1B683]" />
                    <span>Log Coding Solve</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsGoalModalOpen(true)}
                    className="inline-flex items-center gap-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#F7F4EE] font-semibold px-4 py-2 rounded-xl text-xs transition-all"
                  >
                    <Target className="w-3.5 h-3.5 text-[#57C76F]" />
                    <span>Add Goal</span>
                  </button>

                  <button
                    type="button"
                    onClick={copyHandle}
                    className="flex items-center space-x-2 bg-[#231C16] border border-[#382D24] text-[#F7F4EE] px-3 py-2 rounded-xl text-xs font-mono hover:border-[#9F8566] transition-colors shadow-sm"
                  >
                    <span className="text-[#9E9488]">ace.app/u/</span>
                    <span className="text-[#D8B692] font-bold">{userHandle}</span>
                    <Copy className="w-3.5 h-3.5 text-[#9E9488]" />
                  </button>
                </div>
              )}
            </div>

            {/* Warm Walnut School Progress / Profile Readiness Card */}
            {isSchoolStudent ? (
              <div className="w-full lg:w-80 p-5 rounded-2xl bg-[#211B16] text-[#F7F4EE] border border-[#352B23] shadow-studio space-y-3 shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <GraduationCap className="w-4 h-4 text-[#D8B692]" />
                    <span className="text-xs font-bold text-[#E5DFD6]">Term Report Snapshot</span>
                  </div>
                  <span className="text-sm font-black font-mono text-[#57C76F]">
                    {profile?.academicMarks || 'Add Marks'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center bg-white/[0.04] rounded-xl p-2.5 border border-white/10">
                  <div>
                    <div className="text-sm font-black font-mono text-[#F7F4EE]">{achievementCount}</div>
                    <div className="text-[9px] text-[#A89E92] uppercase">Awards</div>
                  </div>
                  <div>
                    <div className="text-sm font-black font-mono text-[#F7F4EE]">{certificateCount}</div>
                    <div className="text-[9px] text-[#A89E92] uppercase">Certs</div>
                  </div>
                  <div>
                    <div className="text-sm font-black font-mono text-[#F7F4EE]">{projectCount}</div>
                    <div className="text-[9px] text-[#A89E92] uppercase">Projects</div>
                  </div>
                </div>

                <p className="text-xs text-[#A89E92] leading-snug">
                  Track {schoolGradeDisplay} marks, school medals, and daily study goals in real time.
                </p>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-white/10">
                  <span className="font-mono font-bold text-[#E1B683]">{schoolBoardDisplay} Board</span>
                  <button
                    type="button"
                    onClick={() => setIsMarksModalOpen(true)}
                    className="text-[#57C76F] font-bold hover:underline flex items-center text-xs"
                  >
                    <span>Edit Marks</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full lg:w-80 p-5 rounded-2xl bg-[#211B16] text-[#F7F4EE] border border-[#352B23] shadow-studio space-y-3 shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4 text-[#D8B692]" />
                    <span className="text-xs font-bold text-[#E5DFD6]">Profile Readiness</span>
                  </div>
                  <span className="text-lg font-black font-mono text-[#E1B683]">{completionPct}%</span>
                </div>

                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${completionPct}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                    className="h-full bg-gradient-to-r from-[#D8B692] to-[#57C76F] rounded-full"
                  />
                </div>

                <p className="text-xs text-[#A89E92] leading-snug">
                  Reach 100% completion to unlock top recruiter directory boosting and bonus XP.
                </p>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-white/10">
                  <span className="font-mono font-bold text-[#57C76F] bg-[#57C76F]/15 px-2 py-0.5 rounded border border-[#57C76F]/30 text-[10px]">
                    +150 XP Bonus
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard/profile')}
                    className="text-[#D8B692] font-bold hover:underline flex items-center text-xs"
                  >
                    <span>Complete Now</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </FadeIn>

      {/* ─── Top 4 Animated KPI Cards ─────────────────────────────────────────── */}
      <StaggerGrid stagger={0.07} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Card 1: Daily Streak */}
        <StaggerItem>
          <motion.div
            whileHover={{ y: -3 }}
            className="h-full bg-white rounded-2xl border border-[#E6DFD3] p-5 shadow-card hover:shadow-card-hover hover:border-[#FF6B00]/30 transition-all space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Daily Streak</span>
              <span className="px-2 py-0.5 rounded-full bg-orange-50 text-[#FF6B00] text-[10px] font-bold border border-orange-200">
                Active
              </span>
            </div>
            <div>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-black font-mono text-[#1C1814]">
                  <AnimatedCounter value={currentStreak} />
                </span>
                <span className="text-sm font-bold text-gray-500">Days</span>
                <Flame className="w-5 h-5 text-[#FF6B00] fill-[#FF6B00]" />
              </div>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Best: <strong className="font-mono text-gray-700">{streakData?.longestStreak || currentStreak}d</strong> •{' '}
                <strong className="text-emerald-600">On Pace</strong>
              </p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
              {['M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => {
                const isActive = 6 - i < currentStreak;
                return (
                  <div key={i} className="flex flex-col items-center space-y-1">
                    <div
                      className={`w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold ${
                        isActive
                          ? 'bg-[#F3FBF3] text-[#57C76F] border border-[#57C76F]/30'
                          : 'bg-gray-50 text-gray-300 border border-gray-200'
                      }`}
                    >
                      {isActive ? '✓' : '•'}
                    </div>
                    <span className="text-[9px] font-mono text-gray-400">{day}</span>
                  </div>
                );
              })}
              <div className="flex flex-col items-center space-y-1">
                <div className="w-6 h-6 rounded-md bg-orange-100 text-[#FF6B00] border border-orange-300 flex items-center justify-center text-[10px] font-bold animate-pulse">
                  {currentStreak > 0 ? '✓' : 'S'}
                </div>
                <span className="text-[9px] font-bold text-[#FF6B00]">Today</span>
              </div>
            </div>
          </motion.div>
        </StaggerItem>

        {/* Card 2: XP & Mastery Tier */}
        <StaggerItem>
          <motion.div
            whileHover={{ y: -3 }}
            className="h-full bg-white rounded-2xl border border-[#E6DFD3] p-5 shadow-card hover:shadow-card-hover hover:border-[#57C76F]/40 transition-all space-y-3 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400">XP &amp; Level</span>
              <span className="px-2 py-0.5 rounded-full bg-[#F3FBF3] text-emerald-700 text-[10px] font-bold border border-[#57C76F]/30">
                {currentLevelName}
              </span>
            </div>
            <div>
              <div className="flex items-baseline space-x-2">
                <span className="text-2xl font-black font-mono text-[#1C1814]">
                  Lvl <AnimatedCounter value={currentLevel} />
                </span>
                <span className="text-xs font-mono font-bold text-gray-500">
                  {currentXP.toLocaleString()} XP
                </span>
              </div>
              <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden mt-2.5">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, Math.max(12, Math.round((currentXP % 5000) / 50)))}%` }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                  className="bg-gradient-to-r from-[#57C76F] to-emerald-600 h-full rounded-full"
                />
              </div>
            </div>
            <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-[11px]">
              <span className="text-gray-500">Rank Progression</span>
              <Link to="/dashboard/leaderboard" className="font-bold text-[#57C76F] hover:underline">
                View Leaderboard →
              </Link>
            </div>
          </motion.div>
        </StaggerItem>

        {/* Card 3: ACE Token Balance */}
        <StaggerItem>
          <motion.div
            whileHover={{ y: -3 }}
            className="h-full bg-white rounded-2xl border border-[#E6DFD3] p-5 shadow-card hover:shadow-card-hover hover:border-[#FF6B00]/30 transition-all space-y-3 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400">ACE Coin Wallet</span>
              <span className="px-2 py-0.5 rounded-full bg-orange-50 text-[#FF6B00] text-[10px] font-bold border border-orange-200">
                Verified Ledger
              </span>
            </div>
            <div>
              <div className="flex items-baseline space-x-1.5">
                <span className="text-3xl font-black font-mono text-[#1C1814]">
                  <AnimatedCounter value={currentTokens} />
                </span>
                <span className="text-sm font-bold text-[#FF6B00]">ACE Coins</span>
              </div>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Earned via coding syncs &amp; sprints
              </p>
            </div>
            <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-[11px]">
              <span className="text-gray-500">ACE Store</span>
              <Link to="/dashboard/store" className="font-bold text-[#FF6B00] hover:underline">
                Redeem Rewards →
              </Link>
            </div>
          </motion.div>
        </StaggerItem>

        {/* Card 4: School Record / Career Proof */}
        <StaggerItem>
          <motion.div
            whileHover={{ y: -3 }}
            className="h-full bg-white rounded-2xl border border-[#E6DFD3] p-5 shadow-card hover:shadow-card-hover hover:border-[#57C76F]/40 transition-all space-y-3 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                {isSchoolStudent ? 'School Record' : 'Career Proof'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#F3FBF3] text-emerald-700 text-[10px] font-bold border border-[#57C76F]/30">
                {isSchoolStudent ? schoolGradeDisplay : 'Top 4% Cohort'}
              </span>
            </div>
            {isSchoolStudent ? (
              <>
                <div>
                  <div className="flex items-baseline space-x-2">
                    <span className="text-2xl font-black font-mono text-emerald-600 truncate">
                      {profile?.academicMarks || 'Add Marks'}
                    </span>
                    <span className="text-[11px] font-bold text-gray-400 uppercase">Score</span>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                    {displayCollege} · {schoolBoardDisplay}
                  </p>
                </div>
                <div className="pt-2 border-t border-gray-100 grid grid-cols-3 text-center text-[10px]">
                  <div>
                    <div className="font-black font-mono text-gray-800 text-sm">{achievementCount}</div>
                    <div className="text-gray-400 font-semibold uppercase">Awards</div>
                  </div>
                  <div>
                    <div className="font-black font-mono text-gray-800 text-sm">{certificateCount}</div>
                    <div className="text-gray-400 font-semibold uppercase">Certs</div>
                  </div>
                  <div>
                    <div className="font-black font-mono text-gray-800 text-sm">{projectCount}</div>
                    <div className="text-gray-400 font-semibold uppercase">Projects</div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <div className="flex items-baseline space-x-2">
                    <span className="text-3xl font-black font-mono text-emerald-600">94.8%</span>
                    <span className="text-xs font-bold text-gray-400 uppercase">ATS Fit</span>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                    {profile?.careerInterests?.[0] || 'Full-Stack Software Engineer'}
                  </p>
                </div>
                <div className="pt-2 border-t border-gray-100 grid grid-cols-3 text-center text-[10px]">
                  <div>
                    <div className="font-black font-mono text-gray-800 text-sm">{internshipCount}</div>
                    <div className="text-gray-400 font-semibold uppercase">Interns</div>
                  </div>
                  <div>
                    <div className="font-black font-mono text-gray-800 text-sm">{projectCount}</div>
                    <div className="text-gray-400 font-semibold uppercase">Projects</div>
                  </div>
                  <div>
                    <div className="font-black font-mono text-gray-800 text-sm">{badgeCount}</div>
                    <div className="text-gray-400 font-semibold uppercase">Badges</div>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </StaggerItem>
      </StaggerGrid>

      {/* ─── Two-Column Middle Grid ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Interactive Real-Time Habit Heatmap (Calendar Accurate) */}
          <div className="bg-white rounded-2xl border border-[#E6DFD3] p-6 shadow-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <div className="flex items-center space-x-2">
                  {isSchoolStudent ? (
                    <BookOpen className="w-4 h-4 text-[#57C76F]" />
                  ) : (
                    <Code2 className="w-4 h-4 text-[#FF6B00]" />
                  )}
                  <h3 className="text-sm font-bold text-[#1C1814]">
                    {isSchoolStudent ? 'Daily Study & Habit Heatmap' : 'Engineering Habit Heatmap'}
                  </h3>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">
                  {isSchoolStudent
                    ? 'Live study check-ins, goal completions & achievements starting from your login month.'
                    : 'Verified daily activity across logins, coding solves & projects starting from your login month.'}
                </p>
              </div>
              <div className="flex items-center bg-gray-100 p-0.5 rounded-lg text-xs">
                {heatmapTabs.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setHeatmapTab(tab)}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
                      activeHeatmapTab === tab
                        ? 'bg-white text-[#1C1814] shadow-sm'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1 overflow-x-auto pb-2">
              <div className="flex justify-between text-[10px] text-gray-400 font-mono px-1">
                {heatmap.monthHeaders.map((m, idx) => (
                  <span key={`${m}-${idx}`}>{m}</span>
                ))}
              </div>
              <div className="grid grid-rows-7 grid-flow-col gap-1 w-full min-w-[500px]">
                {heatmap.cells.map((cell) => {
                  let bg = cell.isFuture ? 'bg-gray-50/80' : 'bg-gray-100';
                  if (cell.intensity === 1) bg = 'bg-emerald-200';
                  if (cell.intensity === 2) bg = 'bg-[#57C76F]';
                  if (cell.intensity === 3) bg = 'bg-emerald-500';
                  if (cell.intensity >= 4) bg = 'bg-emerald-600';
                  return (
                    <div
                      key={cell.date}
                      className={`w-2.5 h-2.5 rounded-[2px] ${bg} ${
                        cell.isToday ? 'ring-1 ring-[#57C76F]/70' : ''
                      } transition-transform hover:scale-125 cursor-pointer`}
                      title={cell.title}
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-gray-100 text-[11px] text-gray-400">
              <div className="flex items-center gap-3">
                <Link
                  to={isSchoolStudent ? '/dashboard/streak' : '/dashboard/coding'}
                  className="hover:text-[#FF6B00] font-semibold"
                >
                  {isSchoolStudent ? 'View full streak calendar →' : 'Inspect live API coding telemetry →'}
                </Link>
                <span className="font-mono text-emerald-700 font-semibold">
                  • {heatmap.activeDaysInTab} active day{heatmap.activeDaysInTab === 1 ? '' : 's'}
                </span>
              </div>
              <div className="flex items-center space-x-1.5">
                <span>Less</span>
                <div className="w-2 h-2 rounded-[2px] bg-gray-100" />
                <div className="w-2 h-2 rounded-[2px] bg-emerald-200" />
                <div className="w-2 h-2 rounded-[2px] bg-[#57C76F]" />
                <div className="w-2 h-2 rounded-[2px] bg-emerald-600" />
                <span>More</span>
              </div>
            </div>
          </div>

          {/* ─── Earned Badges & Verified Honors Showcase ──────────────── */}
          <div className="bg-white rounded-2xl border border-[#E6DFD3] p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-orange-100 text-[#FF6B00] flex items-center justify-center font-bold">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#1C1814]">Earned Badges &amp; Verified Honors</h3>
                  <p className="text-xs text-gray-400">
                    {earnedBadges.length > 0
                      ? `${earnedBadges.length} verified badge${earnedBadges.length === 1 ? '' : 's'} stamped to your student passport`
                      : 'Unlock milestone badges via streaks, coding syncs, and projects'}
                  </p>
                </div>
              </div>
              <Link
                to="/dashboard/achievements"
                className="text-xs font-bold text-[#FF6B00] hover:underline flex items-center space-x-1"
              >
                <span>All Milestones</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {earnedBadges.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {earnedBadges.map((b) => (
                  <motion.div
                    key={b._id || b.slug}
                    whileHover={{ y: -3 }}
                    className="p-3.5 rounded-xl border border-emerald-200/80 bg-gradient-to-br from-[#F3FBF3] to-white hover:border-[#57C76F] transition-all text-center space-y-1.5 shadow-sm"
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
                      {b.rarity || 'Verified'}
                    </span>
                    <p className="text-[10px] text-gray-500 line-clamp-1">{b.description}</p>
                    <div className="text-[9px] font-bold text-emerald-600 pt-1 border-t border-emerald-100 flex items-center justify-center space-x-1">
                      <ShieldCheck className="w-3 h-3" />
                      <span>Unlocked</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-orange-50/70 border border-orange-200/80 flex items-center justify-between text-xs text-orange-950 gap-3">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-[#FF6B00] shrink-0" />
                  <span>
                    {isSchoolStudent
                      ? 'Add your school marks, medals, or study goals to unlock honors & badges!'
                      : (
                        <>
                          Link your LeetCode/GitHub account or log a coding solve to unlock your <strong>Coding Pioneer</strong> badge!
                        </>
                      )}
                  </span>
                </div>
                {isSchoolStudent ? (
                  <button
                    type="button"
                    onClick={() => setIsAchievementModalOpen(true)}
                    className="px-3 py-1.5 rounded-lg bg-[#FF6B00] text-white font-bold text-xs shrink-0 shadow-sm"
                  >
                    + Add Honor
                  </button>
                ) : (
                  <Link
                    to="/dashboard/coding"
                    className="px-3 py-1.5 rounded-lg bg-[#FF6B00] text-white font-bold text-xs shrink-0 shadow-sm"
                  >
                    Open Tracker
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* School Academic & Achievements Strip OR Live Developer Platforms Strip */}
          {isSchoolStudent ? (
            <div className="bg-white rounded-2xl border border-[#E6DFD3] p-6 shadow-card space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Trophy className="w-4 h-4 text-[#FF6B00]" />
                  <h3 className="text-sm font-bold text-[#1C1814]">School Marks &amp; Recent Achievements</h3>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsMarksModalOpen(true)}
                    className="text-xs font-bold text-[#57C76F] hover:underline"
                  >
                    Edit Marks
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAchievementModalOpen(true)}
                    className="text-xs font-bold text-[#FF6B00] hover:underline flex items-center gap-1"
                  >
                    <span>+ Add Award</span>
                  </button>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-gray-500 block">
                    Current Academic Score
                  </span>
                  <span className="text-lg font-black font-mono text-[#1C1814]">
                    {profile?.academicMarks || 'Not added yet'}
                  </span>
                </div>
                <div className="text-right text-xs text-gray-600">
                  <div className="font-bold text-[#1C1814]">{schoolGradeDisplay} · {schoolBoardDisplay}</div>
                  <div className="text-[11px] text-gray-400">{displayCollege}</div>
                </div>
              </div>

              {achievementsList.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {achievementsList.slice(0, 4).map((ach) => (
                    <div
                      key={ach._id}
                      className="p-3.5 rounded-xl border border-[#E6DFD3] bg-[#FFFEFC] space-y-1 hover:border-[#FF6B00]/40 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#1C1814] truncate">{ach.title}</span>
                        {ach.position && (
                          <span className="px-2 py-0.5 rounded-full bg-orange-50 text-[#FF6B00] text-[10px] font-bold shrink-0">
                            {ach.position}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-gray-500 truncate">
                        {ach.category || 'Academic'} · {ach.organization || displayCollege}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[#171310] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <h4 className="text-xs font-bold text-white">Showcase Your School Medals &amp; Olympiads</h4>
                    <p className="text-[11px] text-gray-400">
                      Add Science Olympiad awards, debate wins, sports medals, or academic top-rank achievements.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAchievementModalOpen(true)}
                    className="btn-primary !py-2 !px-4 !text-xs shrink-0"
                  >
                    + Add Achievement
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#E6DFD3] p-6 shadow-card space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Terminal className="w-4 h-4 text-[#FF6B00]" />
                  <h3 className="text-sm font-bold text-[#1C1814]">Connected Developer Telemetry</h3>
                </div>
                <Link
                  to="/dashboard/coding"
                  className="text-xs font-bold text-[#FF6B00] hover:underline flex items-center gap-1"
                >
                  <span>Manage &amp; Sync</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {codingProfiles.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {codingProfiles.slice(0, 3).map((cp) => (
                    <div
                      key={cp._id}
                      className="p-4 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] space-y-2 hover:border-[#FF6B00]/40 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#1C1814]">{cp.platform}</span>
                        {cp.profileUrl && (
                          <a
                            href={cp.profileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-gray-400 hover:text-[#FF6B00]"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                      <div className="text-2xl font-black font-mono text-[#1C1814]">
                        {(cp.totalSolved || 0).toLocaleString()}{' '}
                        <span className="text-[11px] font-sans text-gray-400 font-semibold">
                          {cp.platform === 'GitHub' ? 'Commits' : 'Solved'}
                        </span>
                      </div>
                      <div className="text-[10px] text-gray-500 font-medium truncate">
                        {cp.globalRank || `@${cp.username}`}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[#171310] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <h4 className="text-xs font-bold text-white">Connect Real LeetCode or GitHub Stats</h4>
                    <p className="text-[11px] text-gray-400">
                      Pull live GraphQL solved metrics and GitHub commits directly into MongoDB Atlas.
                    </p>
                  </div>
                  <Link
                    to="/dashboard/coding"
                    className="btn-primary !py-2 !px-4 !text-xs shrink-0"
                  >
                    Connect Account →
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Today's Daily Sprint / Study Goals */}
          <div className="bg-white rounded-2xl border border-[#E6DFD3] p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#1C1814]">
                  {isSchoolStudent ? "Today's Study Goals" : "Today's Daily Sprint"}
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Complete tasks to lock in Day {currentStreak + 1} streak &amp; earn XP.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#F3FBF3] text-emerald-700 text-xs font-bold border border-[#57C76F]/30 font-mono">
                {completedCount} / {dailySprintTasks.length} Done
              </span>
            </div>

            <div className="space-y-2.5">
              {dailySprintTasks.map((task) => (
                <motion.div
                  key={task.id}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => handleToggleTask(task)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                    task.completed
                      ? 'bg-gray-50 border-gray-200 opacity-75'
                      : task.isFocus
                      ? 'bg-white border-[#FF6B00] ring-1 ring-orange-200 shadow-sm'
                      : 'bg-white border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center text-xs font-bold transition-colors ${
                        task.completed
                          ? 'bg-[#57C76F] text-white'
                          : 'border-2 border-gray-300 text-transparent'
                      }`}
                    >
                      ✓
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span
                          className={`text-xs font-bold ${
                            task.completed ? 'line-through text-gray-400' : 'text-gray-800'
                          }`}
                        >
                          {task.text}
                        </span>
                        {task.isFocus && (
                          <span className="px-2 py-0.5 rounded bg-orange-100 text-[#FF6B00] text-[10px] font-bold">
                            Active Focus
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-gray-400 block mt-0.5">{task.tag}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 text-[11px] font-mono font-bold shrink-0 ml-2">
                    <span className="text-emerald-600">{task.xp}</span>
                    {task.tokens && <span className="text-[#FF6B00]">{task.tokens}</span>}
                  </div>
                </motion.div>
              ))}
            </div>

            <form onSubmit={handleAddGoal} className="flex items-center space-x-2 pt-2">
              <input
                type="text"
                value={newGoalText}
                onChange={(e) => setNewGoalText(e.target.value)}
                placeholder={
                  isSchoolStudent
                    ? 'Add quick study goal (e.g. Revise Science Ch. 5)...'
                    : 'Add quick sprint goal (e.g. Solve 2 DP problems)...'
                }
                className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#FF6B00] focus:bg-white transition-all"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#171310] hover:bg-black text-white text-xs font-bold transition-colors"
              >
                + Add
              </button>
            </form>
          </div>
        </div>

        {/* Right Column (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Streak Tier Badges */}
          <div className="bg-white rounded-2xl border border-[#E6DFD3] p-6 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-[#1C1814]">Streak Tier Ladder</h3>
              <span className="text-xs font-mono text-[#FF6B00] font-bold">{currentStreak} Days</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { target: 50, name: 'Bronze Shield', active: true },
                { target: 100, name: 'Silver Blade', active: currentStreak >= 50 },
                { target: 200, name: 'Gold Vanguard', active: currentStreak >= 100 },
                { target: 400, name: 'Mythic Legend', active: currentStreak >= 200 },
              ].map((tier) => {
                const pct = Math.min(100, Math.round((currentStreak / tier.target) * 100));
                return (
                  <div
                    key={tier.name}
                    className={`p-3.5 rounded-xl border text-center space-y-1 ${
                      tier.active
                        ? 'border-orange-200 bg-orange-50/40'
                        : 'border-gray-200 bg-gray-50/60 opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase text-[#FF6B00]">
                      <span>{tier.target} Days</span>
                      {!tier.active && <Lock className="w-3 h-3 text-gray-400" />}
                    </div>
                    <div className="text-xs font-black text-gray-800">{tier.name}</div>
                    <div className="text-[10px] font-mono text-gray-500">
                      {currentStreak}/{tier.target} ({pct}%)
                    </div>
                    <div className="w-full bg-gray-200 h-1 rounded-full overflow-hidden mt-1.5">
                      <div
                        className={tier.active ? 'bg-[#FF6B00] h-full' : 'bg-gray-400 h-full'}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mastery Level Tree */}
          <div className="bg-white rounded-2xl border border-[#E6DFD3] p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#1C1814]">Mastery Level Tree</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Next: Level {currentLevel + 1} (+500 ACE Coin Grant)
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#F3FBF3] text-emerald-700 text-xs font-mono font-bold border border-[#57C76F]/30">
                Lvl {currentLevel}
              </span>
            </div>

            <div className="relative pl-6 space-y-5 border-l-2 border-emerald-200 ml-2">
              <div className="relative">
                <div className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-[#57C76F] border-2 border-white shadow-sm" />
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-gray-800">Level 1 • Beginner</span>
                  <span className="text-[10px] text-emerald-600 font-bold">Done</span>
                </div>
                <p className="text-[11px] text-gray-400">Genesis Kit &amp; Day 1 Streak activated</p>
              </div>

              <div className="relative">
                <div className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-[#FF6B00] border-2 border-white shadow-sm ring-4 ring-orange-100" />
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#FF6B00]">
                    Level {currentLevel} • {currentLevelName}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-orange-100 text-[#FF6B00] text-[10px] font-bold">
                    Current
                  </span>
                </div>
                <p className="text-[11px] font-mono text-gray-600 mt-0.5">
                  {currentXP.toLocaleString()} XP earned
                </p>
              </div>

              <div className="relative opacity-60">
                <div className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-gray-300 border-2 border-white" />
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-gray-600">Level {currentLevel + 1} • Next Rank</span>
                  <span className="text-[10px] text-gray-400">Locked</span>
                </div>
                <p className="text-[11px] text-gray-400">Unlocks higher leaderboard standing</p>
              </div>
            </div>
          </div>

          {/* Deadlines & Calendar */}
          <div className="bg-white rounded-2xl border border-[#E6DFD3] p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-[#FF6B00]" />
                <h3 className="text-sm font-bold text-[#1C1814]">Upcoming Milestones</h3>
              </div>
              <Link
                to={isSchoolStudent ? '/dashboard/goals' : '/dashboard/placements'}
                className="text-xs font-bold text-[#FF6B00] hover:underline"
              >
                {isSchoolStudent ? 'Goals →' : 'Pipeline →'}
              </Link>
            </div>

            {isSchoolStudent ? (
              <div className="space-y-2.5 text-xs">
                <div className="p-3 rounded-xl border border-orange-200 bg-orange-50/40 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-900">7-Day Study Consistency Streak</span>
                    <span className="text-[10px] font-mono font-bold text-[#FF6B00] bg-white px-2 py-0.5 rounded border border-orange-200">
                      Day {currentStreak}/7
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-600">Complete 1 study goal daily to earn bonus ACE Coins</p>
                </div>

                <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-950">Term Marks &amp; Olympiad Vault</span>
                    <span className="text-[10px] font-mono font-bold text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-200">
                      Real-Time Sync
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-800">Keep school test marks &amp; medals updated anytime</p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 text-xs">
                <div className="p-3 rounded-xl border border-orange-200 bg-orange-50/40 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-900">LeetCode Biweekly Contest</span>
                    <span className="text-[10px] font-mono font-bold text-[#FF6B00] bg-white px-2 py-0.5 rounded border border-orange-200">
                      Saturday 8 PM
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-600">Earn live contest rating &amp; streak XP boost</p>
                </div>

                <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-950">Portfolio Readiness Review</span>
                    <span className="text-[10px] font-mono font-bold text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-200">
                      Weekly
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-800">Keep GitHub commits and projects synced</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── Animated Modals ──────────────────────────────────────────────────── */}
      <Modal
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        title={isSchoolStudent ? 'Add School Project' : 'Add Project to Portfolio'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateProject} className="space-y-3.5 text-xs">
          <div>
            <label className="label">Project Title *</label>
            <input
              type="text"
              required
              placeholder={
                isSchoolStudent
                  ? 'e.g. Solar System Working Model'
                  : 'e.g. Distributed Key-Value Store'
              }
              value={projectForm.title}
              onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="label">Description</label>
            <textarea
              rows={2}
              placeholder={
                isSchoolStudent
                  ? 'Science exhibition model demonstrating renewable energy...'
                  : 'Built Raft consensus from scratch with low-latency replication...'
              }
              value={projectForm.description}
              onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
              className="textarea-field"
            />
          </div>

          <div>
            <label className="label">
              {isSchoolStudent ? 'Subjects / Materials (comma separated)' : 'Technologies (comma separated)'}
            </label>
            <input
              type="text"
              placeholder={
                isSchoolStudent ? 'Science, Physics, Presentation' : 'Go, Raft, gRPC, Docker'
              }
              value={projectForm.technologies}
              onChange={(e) => setProjectForm({ ...projectForm, technologies: e.target.value })}
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">GitHub Repo URL</label>
              <input
                type="url"
                placeholder="https://github.com/..."
                value={projectForm.githubUrl}
                onChange={(e) => setProjectForm({ ...projectForm, githubUrl: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Live Demo URL</label>
              <input
                type="url"
                placeholder="https://..."
                value={projectForm.liveUrl}
                onChange={(e) => setProjectForm({ ...projectForm, liveUrl: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 text-orange-900 text-xs">
            ⭐ Publishing awards <strong>+50 XP</strong> and <strong>+20 ACE Coins</strong>
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsProjectModalOpen(false)}
              className="btn-secondary !py-2 !px-4 !text-xs"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary !py-2 !px-5 !text-xs">
              Publish Project
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isGoalModalOpen}
        onClose={() => setIsGoalModalOpen(false)}
        title={isSchoolStudent ? 'Add Daily Study Goal' : 'Add Sprint Goal'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddGoal} className="space-y-3.5 text-xs">
          <div>
            <label className="label">Goal Title *</label>
            <input
              type="text"
              required
              placeholder={
                isSchoolStudent
                  ? 'e.g. Complete Chapter 6 Math Exercises'
                  : "e.g. Master Topological Sort & Kahn's Algorithm"
              }
              value={newGoalText}
              onChange={(e) => setNewGoalText(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="label">Category</label>
            <select
              value={isSchoolStudent && goalCategory === 'DSA' ? 'Learning' : goalCategory}
              onChange={(e) => setGoalCategory(e.target.value)}
              className="select-field"
            >
              {isSchoolStudent ? (
                <>
                  <option value="Learning">School Study &amp; Exam Prep</option>
                  <option value="Projects">Science / School Projects</option>
                  <option value="Skills">Olympiad &amp; Reading Skills</option>
                  <option value="Certificates">Competitions &amp; Certificates</option>
                  <option value="Other">Other Study Goal</option>
                </>
              ) : (
                <>
                  <option value="DSA">DSA &amp; Problem Solving</option>
                  <option value="Coding">Coding &amp; System Design</option>
                  <option value="Projects">Projects &amp; Builds</option>
                  <option value="Career">Career &amp; Internships</option>
                  <option value="Learning">Academic &amp; Exams</option>
                </>
              )}
            </select>
          </div>

          <div className="p-3 rounded-xl bg-[#F3FBF3] border border-[#57C76F]/30 text-emerald-900 text-xs">
            🎯 Completing this goal awards <strong>+30 XP</strong> and <strong>+10 ACE Coins</strong>
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsGoalModalOpen(false)}
              className="btn-secondary !py-2 !px-4 !text-xs"
            >
              Cancel
            </button>
            <button type="submit" className="btn-green !py-2 !px-5 !text-xs">
              Add Goal
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isCodingModalOpen}
        onClose={() => setIsCodingModalOpen(false)}
        title="Log Coding Activity"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleLogCoding} className="space-y-3.5 text-xs">
          <div>
            <label className="label">Platform</label>
            <select
              value={codingForm.platform}
              onChange={(e) => setCodingForm({ ...codingForm, platform: e.target.value })}
              className="select-field"
            >
              <option value="LeetCode">LeetCode</option>
              <option value="GitHub">GitHub Commits / PR</option>
              <option value="Codeforces">Codeforces</option>
              <option value="GeeksforGeeks">GeeksforGeeks</option>
              <option value="HackerRank">HackerRank</option>
            </select>
          </div>

          <div>
            <label className="label">Count of Problems / Commits</label>
            <input
              type="number"
              min="1"
              max="50"
              value={codingForm.problemsSolved}
              onChange={(e) => setCodingForm({ ...codingForm, problemsSolved: Number(e.target.value) })}
              className="input-field"
            />
          </div>

          <div>
            <label className="label">Notes / Tags</label>
            <input
              type="text"
              placeholder="e.g. Graph BFS, Topological Sort"
              value={codingForm.notes}
              onChange={(e) => setCodingForm({ ...codingForm, notes: e.target.value })}
              className="input-field"
            />
          </div>

          <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 text-orange-900 text-xs">
            🔥 Logging activity advances your daily streak and awards <strong>+30 XP &amp; +10 ACE Coins</strong>
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsCodingModalOpen(false)}
              className="btn-secondary !py-2 !px-4 !text-xs"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary !py-2 !px-5 !text-xs">
              Log Activity
            </button>
          </div>
        </form>
      </Modal>

      {/* School Student Modal: Update Term Marks & Grade */}
      <Modal
        isOpen={isMarksModalOpen}
        onClose={() => setIsMarksModalOpen(false)}
        title="Update School Term Marks"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveSchoolMarks} className="space-y-3.5 text-xs">
          <div>
            <label className="label">Term Marks / Percentage / Grade *</label>
            <input
              type="text"
              required
              placeholder="e.g. 94.5% or A1 Grade"
              value={marksForm.academicMarks}
              onChange={(e) => setMarksForm({ ...marksForm, academicMarks: e.target.value })}
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Class / Grade</label>
              <select
                value={marksForm.grade || profile?.grade || 'Class 10'}
                onChange={(e) => setMarksForm({ ...marksForm, grade: e.target.value })}
                className="select-field"
              >
                <option value="Class 6">Class 6</option>
                <option value="Class 7">Class 7</option>
                <option value="Class 8">Class 8</option>
                <option value="Class 9">Class 9</option>
                <option value="Class 10">Class 10</option>
              </select>
            </div>
            <div>
              <label className="label">School Board</label>
              <select
                value={marksForm.board || 'CBSE'}
                onChange={(e) => setMarksForm({ ...marksForm, board: e.target.value })}
                className="select-field"
              >
                <option value="CBSE">CBSE</option>
                <option value="ICSE">ICSE</option>
                <option value="State Board">State Board</option>
                <option value="IB / IGCSE">IB / IGCSE</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsMarksModalOpen(false)}
              className="btn-secondary !py-2 !px-4 !text-xs"
            >
              Cancel
            </button>
            <button type="submit" disabled={schoolSubmitting} className="btn-primary !py-2 !px-5 !text-xs">
              {schoolSubmitting ? 'Saving...' : 'Save Marks'}
            </button>
          </div>
        </form>
      </Modal>

      {/* School Student Modal: Add School Achievement */}
      <Modal
        isOpen={isAchievementModalOpen}
        onClose={() => setIsAchievementModalOpen(false)}
        title="Add School Achievement or Medal"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddSchoolAchievement} className="space-y-3.5 text-xs">
          <div>
            <label className="label">Achievement Title *</label>
            <input
              type="text"
              required
              placeholder="e.g. National Science Olympiad Gold Medal"
              value={achForm.title}
              onChange={(e) => setAchForm({ ...achForm, title: e.target.value })}
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Category</label>
              <select
                value={achForm.category}
                onChange={(e) => setAchForm({ ...achForm, category: e.target.value })}
                className="select-field"
              >
                <option value="Academic">Academic</option>
                <option value="Competition">Competition / Olympiad</option>
                <option value="Sports">Sports</option>
                <option value="Award">Award / Honor</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="label">Rank / Position</label>
              <input
                type="text"
                placeholder="e.g. 1st Place / Top 5%"
                value={achForm.position}
                onChange={(e) => setAchForm({ ...achForm, position: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="label">School / Organization</label>
            <input
              type="text"
              placeholder={displayCollege || 'School Name'}
              value={achForm.organization}
              onChange={(e) => setAchForm({ ...achForm, organization: e.target.value })}
              className="input-field"
            />
          </div>

          <div className="p-3 rounded-xl bg-[#F3FBF3] border border-[#57C76F]/30 text-emerald-900 text-xs">
            🏆 Saving awards <strong>+20 XP</strong>, <strong>+10 ACE Coins</strong> &amp; lights up today&apos;s study streak!
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsAchievementModalOpen(false)}
              className="btn-secondary !py-2 !px-4 !text-xs"
            >
              Cancel
            </button>
            <button type="submit" disabled={schoolSubmitting} className="btn-green !py-2 !px-5 !text-xs">
              {schoolSubmitting ? 'Saving...' : 'Save Achievement'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

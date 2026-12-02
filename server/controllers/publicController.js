const User = require('../models/User');
const Profile = require('../models/Profile');
const Project = require('../models/Project');
const Certificate = require('../models/Certificate');
const Achievement = require('../models/Achievement');
const Internship = require('../models/Internship');
const CodingProfile = require('../models/CodingProfile');
const Skill = require('../models/Skill');
const Streak = require('../models/Streak');
const Notification = require('../models/Notification');
const { ensureUserAceId } = require('../utils/aceIdGenerator');
const { successResponse, errorResponse } = require('../utils/apiResponse');

// ─── GET /api/public/users/:username ────────────────────────────────────────
exports.getPublicProfile = async (req, res, next) => {
  try {
    const { username } = req.params;

    const user = await User.findOne({
      $or: [{ username }, { aceId: username }],
      isActive: true,
    }).select('name username email aceId studentType xp level levelName createdAt');

    if (!user) {
      return errorResponse(res, 'Student profile not found', 404);
    }

    if (!user.aceId) {
      await ensureUserAceId(user);
    }

    const existingProfile = await Profile.findOne({ user: user._id });
    if (existingProfile && existingProfile.isPublic === false) {
      return errorResponse(res, 'This profile is private or not available', 404);
    }

    const profile = existingProfile || {
      isPublic: true,
      showProjects: true,
      showCertificates: true,
      showAchievements: true,
      showCoding: true,
      showInternships: true,
      showResume: false,
      studentType: user.studentType || 'college',
      skills: [],
      careerInterests: [],
    };

    // Parallel fetch allowed public sections
    const tasks = [];

    // Projects
    if (profile.showProjects) {
      tasks.push(Project.find({ user: user._id, isPublic: true }).sort({ createdAt: -1 }));
    } else {
      tasks.push(Promise.resolve([]));
    }

    // Certificates
    if (profile.showCertificates) {
      tasks.push(Certificate.find({ user: user._id, isPublic: true }).sort({ issueDate: -1 }));
    } else {
      tasks.push(Promise.resolve([]));
    }

    // Achievements
    if (profile.showAchievements) {
      tasks.push(Achievement.find({ user: user._id, isPublic: true }).sort({ date: -1 }));
    } else {
      tasks.push(Promise.resolve([]));
    }

    // Internships
    if (profile.showInternships) {
      tasks.push(Internship.find({ user: user._id, isPublic: true }).sort({ startDate: -1 }));
    } else {
      tasks.push(Promise.resolve([]));
    }

    // Coding profiles
    if (profile.showCoding) {
      tasks.push(CodingProfile.find({ user: user._id }));
    } else {
      tasks.push(Promise.resolve([]));
    }

    // Skills
    tasks.push(Skill.find({ user: user._id }));

    // Streak
    tasks.push(Streak.findOne({ user: user._id }).select('currentStreak longestStreak totalActiveDays'));

    // Badges
    const UserBadge = require('../models/UserBadge');
    tasks.push(
      UserBadge.find({ user: user._id })
        .populate('badge')
        .sort({ earnedAt: -1 })
        .lean()
    );

    const [projects, certificates, achievements, internships, codingProfiles, skills, streak, userBadges] =
      await Promise.all(tasks);

    const publicData = {
      user: {
        name: user.name,
        username: user.username,
        email: user.email,
        aceId: user.aceId,
        studentType: user.studentType,
        xp: user.xp,
        level: user.level,
        levelName: user.levelName,
        joinedAt: user.createdAt,
      },
      profile: {
        avatar: profile.avatar,
        bio: profile.bio,
        studentType: profile.studentType || user.studentType,
        college: profile.college,
        grade: profile.grade,
        board: profile.board,
        academicMarks: profile.academicMarks,
        state: profile.state,
        city: profile.city,
        degree: profile.degree,
        branch: profile.branch,
        graduationYear: profile.graduationYear,
        github: profile.github,
        linkedin: profile.linkedin,
        portfolio: profile.portfolio,
        twitter: profile.twitter,
        location: profile.location,
        skills: profile.skills || [],
        careerInterests: profile.careerInterests || [],
        showResume: !!profile.showResume,
      },
      streak: streak
        ? {
            currentStreak: streak.currentStreak,
            longestStreak: streak.longestStreak,
            totalActiveDays: streak.totalActiveDays,
          }
        : null,
      projects,
      certificates,
      achievements,
      internships,
      codingProfiles,
      skills,
      badges: (userBadges || [])
        .filter((ub) => ub.badge && ub.badge.isActive)
        .map((ub) => ({
          ...ub.badge,
          earnedAt: ub.earnedAt,
          isUnlocked: true,
        })),
    };

    return successResponse(res, publicData, 'Public profile fetched');
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/public/users ──────────────────────────────────────────────────
exports.searchPublicUsers = async (req, res, next) => {
  try {
    const search = req.query.search || '';
    const profiles = await Profile.find({
      isPublic: true,
      ...(search && {
        $or: [
          { college: { $regex: search, $options: 'i' } },
          { branch: { $regex: search, $options: 'i' } },
        ],
      }),
    })
      .populate('user', 'name username xp level levelName')
      .limit(20)
      .lean();

    const results = profiles
      .filter((p) => p.user)
      .map((p) => ({
        name: p.user.name,
        username: p.user.username,
        avatar: p.avatar,
        college: p.college,
        degree: p.degree,
        branch: p.branch,
        xp: p.user.xp,
        level: p.user.level,
        levelName: p.user.levelName,
      }));

    return successResponse(res, results, 'Public users fetched');
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/public/users/:username/contact ───────────────────────────────
exports.sendPublicContactMessage = async (req, res, next) => {
  try {
    const { username } = req.params;
    const senderName = String(req.body.name || req.body.user_name || '').trim();
    const senderEmail = String(req.body.email || req.body.user_email || '').trim();
    const message = String(req.body.message || '').trim();

    if (!senderName || !senderEmail || !message) {
      return errorResponse(res, 'Name, email, and message are required.', 400);
    }

    const user = await User.findOne({
      $or: [{ username }, { aceId: username }],
      isActive: true,
    }).select('_id name username');

    if (!user) {
      return errorResponse(res, 'Student portfolio not found', 404);
    }

    await Notification.create({
      user: user._id,
      type: 'system',
      title: `Portfolio Message from ${senderName}`,
      message: `${senderEmail}: ${message.slice(0, 400)}`,
      icon: '✉️',
      data: { senderName, senderEmail, source: 'public_portfolio' },
    });

    return successResponse(res, { sent: true }, 'Message delivered to student inbox!');
  } catch (err) {
    next(err);
  }
};


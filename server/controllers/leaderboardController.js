const User = require('../models/User');
const Profile = require('../models/Profile');
const Streak = require('../models/Streak');
const Project = require('../models/Project');
const { parseClassNumber } = require('../controllers/schoolController')._shared;

// ─── GET /api/leaderboard ───────────────────────────────────────────────────
exports.getLeaderboard = async (req, res, next) => {
  try {
    const type = String(req.query.type || 'xp').toLowerCase(); // 'xp' | 'coins' | 'streak' | 'projects'
    const limit = Math.min(Math.max(1, parseInt(req.query.limit, 10) || 30), 100);

    const [myUser, myProfile] = await Promise.all([
      User.findById(req.user.id).select('studentType').lean(),
      Profile.findOne({ user: req.user.id }).select('studentType grade board').lean(),
    ]);

    const requesterIsSchool = String(
      myProfile?.studentType || myUser?.studentType || ''
    )
      .toLowerCase()
      .includes('school');
    const myClassNumber = parseClassNumber(myProfile?.grade);

    const rawScope = String(req.query.scope || '').toLowerCase();
    const allowedScopes = ['same_class', 'all_school', 'all_platform'];
    let scope = allowedScopes.includes(rawScope)
      ? rawScope
      : requesterIsSchool
      ? 'same_class'
      : 'all_platform';

    // Non-school college users asking same_class fall back to all_platform
    if (scope === 'same_class' && !requesterIsSchool) {
      scope = 'all_platform';
    }

    // Get all public profiles + active users
    const publicProfiles = await Profile.find({ isPublic: true })
      .select('user college degree avatar studentType grade board')
      .lean();

    const publicUserIds = publicProfiles.map((p) => p.user);

    const [users, streaks, projectAgg] = await Promise.all([
      User.find({ _id: { $in: publicUserIds }, isActive: true })
        .select('name username xp tokenBalance streak level levelName studentType')
        .lean(),
      Streak.find({ user: { $in: publicUserIds } })
        .select('user currentStreak longestStreak')
        .lean(),
      Project.aggregate([
        { $match: { user: { $in: publicUserIds }, isPublic: true } },
        { $group: { _id: '$user', count: { $sum: 1 } } },
      ]),
    ]);

    const profileMap = new Map(publicProfiles.map((p) => [String(p.user), p]));
    const streakMap = new Map(streaks.map((s) => [String(s.user), s.currentStreak || 0]));
    const projectMap = new Map(projectAgg.map((p) => [String(p._id), p.count || 0]));

    // Build enriched candidates & enforce scope filter
    const candidates = users
      .map((u) => {
        const p = profileMap.get(String(u._id)) || {};
        const isSchool = String(p.studentType || u.studentType || '')
          .toLowerCase()
          .includes('school');
        const classNumber = isSchool ? parseClassNumber(p.grade) : null;
        const board = p.board || 'CBSE';
        const curStreak = Math.max(streakMap.get(String(u._id)) || 0, u.streak || 1);
        const projCount = projectMap.get(String(u._id)) || 0;

        return {
          userId: u._id,
          name: u.name,
          username: u.username,
          avatar: p.avatar || '',
          college: p.college || '',
          degree: p.degree || '',
          isSchool,
          classNumber,
          board,
          categoryLabel: isSchool
            ? `School · Class ${classNumber}`
            : `College${p.degree ? ` · ${p.degree}` : ''}`,
          xp: u.xp || 0,
          tokenBalance: u.tokenBalance || 0,
          streak: curStreak,
          projects: projCount,
          level: u.level || 1,
          levelName: u.levelName || 'Beginner',
        };
      })
      .filter((c) => {
        if (scope === 'same_class') {
          return c.isSchool && c.classNumber === myClassNumber;
        }
        if (scope === 'all_school') {
          return c.isSchool;
        }
        return true; // 'all_platform'
      });

    // Sort by selected metric
    candidates.sort((a, b) => {
      if (type === 'streak') return b.streak - a.streak || b.xp - a.xp;
      if (type === 'coins') return b.tokenBalance - a.tokenBalance || b.xp - a.xp;
      if (type === 'projects') return b.projects - a.projects || b.xp - a.xp;
      return b.xp - a.xp || b.streak - a.streak;
    });

    const fullRanked = candidates.map((c, idx) => {
      let score = c.xp;
      let scoreLabel = `${c.xp.toLocaleString()} XP`;
      if (type === 'streak') {
        score = c.streak;
        scoreLabel = `${c.streak} Days`;
      } else if (type === 'coins') {
        score = c.tokenBalance;
        scoreLabel = `${c.tokenBalance.toLocaleString()} Coins`;
      } else if (type === 'projects') {
        score = c.projects;
        scoreLabel = `${c.projects} Projects`;
      }
      return {
        rank: idx + 1,
        ...c,
        score,
        scoreLabel,
      };
    });

    const myRank = fullRanked.find((r) => String(r.userId) === String(req.user.id)) || null;
    const sliced = fullRanked.slice(0, limit);

    return res.status(200).json({
      success: true,
      message: 'Leaderboard fetched',
      meta: {
        scope,
        type,
        requesterIsSchool,
        myClassNumber: requesterIsSchool ? myClassNumber : null,
        totalParticipants: fullRanked.length,
        myRank,
      },
      data: sliced,
    });
  } catch (err) {
    next(err);
  }
};

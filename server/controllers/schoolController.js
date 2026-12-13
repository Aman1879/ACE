const SchoolDailyProgress = require('../models/SchoolDailyProgress');
const CurriculumCatalog = require('../models/CurriculumCatalog');
const SchoolQuestion = require('../models/SchoolQuestion');
const SchoolAttempt = require('../models/SchoolAttempt');
const SchoolGameSession = require('../models/SchoolGameSession');
const SchoolActivityConfig = require('../models/SchoolActivityConfig');
const Profile = require('../models/Profile');
const User = require('../models/User');
const { recordActivity, getTodayStr } = require('../utils/streakEngine');
const { grantSchoolReward } = require('../utils/schoolRewards');
const { seedSchoolCurriculum } = require('../utils/seedSchoolCurriculum');
const { parseClassNumber } = require('../utils/schoolClass');
const { isAdminRole } = require('../middleware/admin');
const { successResponse, errorResponse } = require('../utils/apiResponse');

const DAILY_TASK_DEFINITIONS = [
  {
    key: 'daily_login',
    title: 'Daily Login Check-In',
    description: 'Signed in to your ACE School Workspace today',
    coins: 10,
    xp: 15,
    target: 1,
    metric: 'login',
  },
  {
    key: 'mark_attendance',
    title: 'Mark ACE Attendance',
    description: 'Mark yourself Present on the ACE Attendance calendar',
    coins: 5,
    xp: 20,
    target: 1,
    metric: 'attendance',
  },
  {
    key: 'add_task_1',
    title: 'Add 1 School Task',
    description: 'Plan at least 1 homework or study task for today',
    coins: 5,
    xp: 15,
    target: 1,
    metric: 'tasksAddedToday',
  },
  {
    key: 'solve_2',
    title: 'Solve 2 Practice Problems',
    description: 'Solve 2 questions in any class subject or brain game',
    coins: 10,
    xp: 25,
    target: 2,
    metric: 'problemsSolved',
  },
  {
    key: 'solve_5',
    title: 'Solve 5 Practice Problems',
    description: 'Reach 5 problems solved today across school subjects',
    coins: 30,
    xp: 50,
    target: 5,
    metric: 'problemsSolved',
  },
  {
    key: 'solve_10',
    title: 'Solve 10 Practice Problems',
    description: 'Master 10 problems today to unlock the big daily bonus',
    coins: 60,
    xp: 100,
    target: 10,
    metric: 'problemsSolved',
  },
];

function resolveAuthorizedClass(req, profile, explicitClassParam) {
  const studentClass = parseClassNumber(profile?.grade);
  const hasExplicit = explicitClassParam !== undefined && explicitClassParam !== null && String(explicitClassParam).trim() !== '';

  if (isAdminRole(req.user?.role)) {
    return {
      ok: true,
      classNumber: hasExplicit ? parseClassNumber(explicitClassParam) : studentClass,
      lockedToStudentClass: false,
    };
  }

  if (hasExplicit && parseClassNumber(explicitClassParam) !== studentClass) {
    return {
      ok: false,
      status: 403,
      error: `Access restricted: You are logged in as a Class ${studentClass} student and can only access Class ${studentClass} syllabus and problems.`,
      classNumber: studentClass,
    };
  }

  return {
    ok: true,
    classNumber: studentClass,
    lockedToStudentClass: true,
  };
}

function normalizeAnswerText(val) {
  return String(val ?? '')
    .trim()
    .toLowerCase()
    .replace(/[.!?]+$/g, '')
    .replace(/\s+/g, ' ');
}

let cachedTaskDefs = null;
let cachedTaskDefsAt = 0;

function invalidateActivityConfigCache() {
  cachedTaskDefs = null;
  cachedTaskDefsAt = 0;
}

async function getPublishedDailyTaskDefinitions() {
  try {
    if (cachedTaskDefs && Date.now() - cachedTaskDefsAt < 15000) {
      return cachedTaskDefs;
    }
    const dbTasks = await SchoolActivityConfig.find({
      kind: 'daily_task',
      status: 'published',
    })
      .sort({ order: 1, _id: 1 })
      .lean();
    if (dbTasks.length > 0) {
      cachedTaskDefs = dbTasks.map((t) => ({
        key: t.key,
        title: t.title,
        description: t.description,
        coins: t.rewardCoins || 0,
        xp: t.rewardXp || 0,
        target: Math.max(1, Number(t.target) || 1),
        metric: t.metric || 'custom',
        classNumbers: Array.isArray(t.classNumbers) ? t.classNumbers : [3, 4, 5, 6, 7, 8, 9, 10],
      }));
      cachedTaskDefsAt = Date.now();
      return cachedTaskDefs;
    }
  } catch (_err) {
    // Fallback to static defaults gracefully
  }
  return DAILY_TASK_DEFINITIONS;
}

function formatDailyTasksResponse(doc, taskDefs = cachedTaskDefs || DAILY_TASK_DEFINITIONS, classNumber = null) {
  const claimedSet = new Set((doc?.claimedRewards || []).map((r) => r.key));
  const eligible = taskDefs.filter(
    (task) => !classNumber || !Array.isArray(task.classNumbers) || task.classNumbers.includes(classNumber)
  );
  return eligible.map((task) => {
    let progress = 0;
    if (task.metric === 'login') progress = doc?.loginMarked ? 1 : 0;
    else if (task.metric === 'attendance') progress = doc?.attendanceMarked ? 1 : 0;
    else if (task.metric === 'tasksAddedToday') progress = doc?.tasksAddedToday || 0;
    else if (task.metric === 'problemsSolved') progress = doc?.problemsSolved || 0;

    const completed = claimedSet.has(task.key) || progress >= task.target;
    return {
      key: task.key,
      title: task.title,
      description: task.description,
      coins: task.coins,
      xp: task.xp,
      target: task.target,
      progress: Math.min(progress, task.target),
      completed,
      claimed: claimedSet.has(task.key),
    };
  });
}

async function getOrCreateTodayProgress(userId) {
  const dateStr = getTodayStr();
  let doc = await SchoolDailyProgress.findOne({ user: userId, dateStr });
  if (!doc) {
    doc = await SchoolDailyProgress.create({
      user: userId,
      dateStr,
      loginMarked: false,
      attendanceMarked: false,
      problemsSolved: 0,
      tasksAddedToday: 0,
    });
  }
  return doc;
}

async function evaluateAndCreditDailyTasks(doc, userId, taskDefs = null, classNumber = null) {
  const defs = Array.isArray(taskDefs) ? taskDefs : await getPublishedDailyTaskDefinitions();
  const claimedSet = new Set((doc.claimedRewards || []).map((r) => r.key));
  const newlyAwarded = [];

  for (const def of defs) {
    if (classNumber && Array.isArray(def.classNumbers) && !def.classNumbers.includes(classNumber)) {
      continue;
    }
    if (claimedSet.has(def.key)) continue;

    let met = false;
    if (def.metric === 'login') met = Boolean(doc.loginMarked);
    else if (def.metric === 'attendance') met = Boolean(doc.attendanceMarked);
    else if (def.metric === 'tasksAddedToday') met = (doc.tasksAddedToday || 0) >= def.target;
    else if (def.metric === 'problemsSolved') met = (doc.problemsSolved || 0) >= def.target;

    if (met) {
      await grantSchoolReward(userId, {
        coins: def.coins,
        xp: def.xp,
        reason: `Daily Task: ${def.title}`,
        activityType: `school_${def.key}`,
      });
      doc.claimedRewards.push({
        key: def.key,
        label: def.title,
        coins: def.coins,
        xp: def.xp,
      });
      claimedSet.add(def.key);
      newlyAwarded.push({ key: def.key, title: def.title, coins: def.coins, xp: def.xp });
    }
  }

  if (newlyAwarded.length > 0) {
    await doc.save();
  }
  return newlyAwarded;
}

exports.incrementSchoolTaskAdded = async (userId) => {
  try {
    const doc = await getOrCreateTodayProgress(userId);
    doc.tasksAddedToday = (doc.tasksAddedToday || 0) + 1;
    await doc.save();
    return evaluateAndCreditDailyTasks(doc, userId);
  } catch (err) {
    console.error('incrementSchoolTaskAdded error:', err.message);
    return [];
  }
};

// ─── @route  GET /api/school/workspace ────────────────────────────────────────
exports.getSchoolWorkspace = async (req, res, next) => {
  try {
    const todayStr = getTodayStr();
    const monthParam = String(req.query.month || todayStr.slice(0, 7)).trim();
    const validMonth = /^\d{4}-\d{2}$/.test(monthParam) ? monthParam : todayStr.slice(0, 7);

    const doc = await getOrCreateTodayProgress(req.user.id);
    if (!doc.loginMarked) {
      doc.loginMarked = true;
      await doc.save();
    }

    const profile = await Profile.findOne({ user: req.user.id }).select('grade board college studentType').lean();
    const classNum = parseClassNumber(profile?.grade);
    const taskDefs = await getPublishedDailyTaskDefinitions();
    const newlyAwarded = await evaluateAndCreditDailyTasks(doc, req.user.id, taskDefs, classNum);

    const [monthRecords, user] = await Promise.all([
      SchoolDailyProgress.find({
        user: req.user.id,
        dateStr: { $regex: `^${validMonth}-` },
      })
        .select('dateStr attendanceMarked problemsSolved tasksAddedToday')
        .lean(),
      User.findById(req.user.id).select('tokenBalance xp level levelName streak').lean(),
    ]);

    const presentDates = monthRecords
      .filter((r) => r.attendanceMarked)
      .map((r) => r.dateStr);

    return successResponse(res, {
      todayStr,
      month: validMonth,
      attendanceMarkedToday: Boolean(doc.attendanceMarked),
      attendanceAt: doc.attendanceAt || null,
      presentDates,
      problemsSolvedToday: doc.problemsSolved || 0,
      problemsBySubject: doc.problemsBySubject || {},
      tasksAddedToday: doc.tasksAddedToday || 0,
      gamesPlayedToday: doc.gamesPlayed || 0,
      bestBubbleScore: doc.bestBubbleScore || 0,
      dailyTasks: formatDailyTasksResponse(doc, taskDefs, classNum),
      newlyAwarded,
      grade: profile?.grade || 'Class 3',
      classNumber: classNum,
      board: profile?.board || 'CBSE',
      balances: {
        tokenBalance: user?.tokenBalance || 0,
        xp: user?.xp || 0,
        level: user?.level || 1,
        levelName: user?.levelName || 'Beginner',
        streak: user?.streak || 1,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── @route  POST /api/school/attendance ──────────────────────────────────────
exports.markSchoolAttendance = async (req, res, next) => {
  try {
    const doc = await getOrCreateTodayProgress(req.user.id);
    if (!doc.loginMarked) doc.loginMarked = true;

    const alreadyMarked = Boolean(doc.attendanceMarked);
    if (!alreadyMarked) {
      doc.attendanceMarked = true;
      doc.attendanceAt = new Date();
      await doc.save();
      await recordActivity(req.user.id, 'school_attendance');
    }

    const newlyAwarded = await evaluateAndCreditDailyTasks(doc, req.user.id);
    const user = await User.findById(req.user.id).select('tokenBalance xp level levelName streak').lean();

    return successResponse(
      res,
      {
        todayStr: doc.dateStr,
        attendanceMarkedToday: true,
        alreadyMarked,
        newlyAwarded,
        dailyTasks: formatDailyTasksResponse(doc),
        balances: {
          tokenBalance: user?.tokenBalance || 0,
          xp: user?.xp || 0,
          level: user?.level || 1,
          levelName: user?.levelName || 'Beginner',
          streak: user?.streak || 1,
        },
      },
      alreadyMarked
        ? 'Today’s ACE Attendance is already marked Present!'
        : 'Attendance marked Present for today!'
    );
  } catch (err) {
    next(err);
  }
};

// ─── @route  POST /api/school/solve ───────────────────────────────────────────
exports.recordSchoolSolve = async (req, res, next) => {
  try {
    const subjectRaw = String(req.body.subject || 'maths').trim().toLowerCase();
    const count = Math.max(1, Math.min(20, Number(req.body.count) || 1));
    const gameScore = Number(req.body.score) || 0;
    const isGame = Boolean(req.body.isGame);

    const allowedKeys = ['maths', 'science', 'english', 'gk', 'bubbleGame', 'englishGame'];
    const subjectKey = allowedKeys.includes(subjectRaw) ? subjectRaw : 'maths';

    const doc = await getOrCreateTodayProgress(req.user.id);
    if (!doc.loginMarked) doc.loginMarked = true;

    doc.problemsSolved = (doc.problemsSolved || 0) + count;
    if (!doc.problemsBySubject) doc.problemsBySubject = {};
    doc.problemsBySubject[subjectKey] = (doc.problemsBySubject[subjectKey] || 0) + count;
    if (isGame) {
      doc.gamesPlayed = (doc.gamesPlayed || 0) + 1;
      if (subjectKey === 'bubbleGame' && gameScore > (doc.bestBubbleScore || 0)) {
        doc.bestBubbleScore = gameScore;
      }
    }
    await doc.save();

    await recordActivity(req.user.id, 'school_practice');
    const newlyAwarded = await evaluateAndCreditDailyTasks(doc, req.user.id);
    const user = await User.findById(req.user.id).select('tokenBalance xp level levelName streak').lean();

    return successResponse(
      res,
      {
        problemsSolvedToday: doc.problemsSolved,
        problemsBySubject: doc.problemsBySubject,
        newlyAwarded,
        dailyTasks: formatDailyTasksResponse(doc),
        balances: {
          tokenBalance: user?.tokenBalance || 0,
          xp: user?.xp || 0,
          level: user?.level || 1,
          levelName: user?.levelName || 'Beginner',
          streak: user?.streak || 1,
        },
      },
      newlyAwarded.length > 0
        ? `Great work! Unlocked +${newlyAwarded.reduce((sum, r) => sum + r.coins, 0)} ACE Coins!`
        : 'Answer recorded!'
    );
  } catch (err) {
    next(err);
  }
};

// ─── @route  GET /api/school/curriculum ───────────────────────────────────────
exports.getCurriculumForClass = async (req, res, next) => {
  try {
    await seedSchoolCurriculum();

    const profile = await Profile.findOne({ user: req.user.id }).select('grade board').lean();
    const authClass = resolveAuthorizedClass(req, profile, req.query.classNumber);
    if (!authClass.ok) {
      return errorResponse(res, authClass.error, authClass.status);
    }
    const classNumber = authClass.classNumber;
    const board = String(profile?.board || 'CBSE').trim();

    let subjects = await CurriculumCatalog.find({
      classNumber,
      board: 'CBSE',
      status: 'published',
    })
      .sort({ isOptional: 1, _id: 1 })
      .lean();

    if (subjects.length === 0) {
      subjects = await CurriculumCatalog.find({ classNumber, status: 'published' }).lean();
    }

    const [attempts, questionCounts, solvedDistinct] = await Promise.all([
      SchoolAttempt.find({
        user: req.user.id,
        classNumber,
      })
        .select('subjectKey chapter topic isCorrect difficulty')
        .lean(),
      SchoolQuestion.aggregate([
        { $match: { classNumber, status: 'published' } },
        { $group: { _id: '$subjectKey', count: { $sum: 1 } } },
      ]),
      SchoolAttempt.distinct('question', {
        user: req.user.id,
        classNumber,
        isCorrect: true,
        question: { $ne: null },
      }),
    ]);

    const questionCountMap = {};
    let totalClassProblems = 0;
    questionCounts.forEach((item) => {
      questionCountMap[item._id] = item.count;
      totalClassProblems += item.count;
    });

    const subjectStats = {};
    const chapterStats = {};
    const topicStats = {};

    attempts.forEach((att) => {
      const sk = att.subjectKey;
      if (!subjectStats[sk]) subjectStats[sk] = { attempted: 0, correct: 0 };
      subjectStats[sk].attempted += 1;
      if (att.isCorrect) subjectStats[sk].correct += 1;

      const chKey = `${sk}::${att.chapter}`;
      if (!chapterStats[chKey]) chapterStats[chKey] = { attempted: 0, correct: 0 };
      chapterStats[chKey].attempted += 1;
      if (att.isCorrect) chapterStats[chKey].correct += 1;

      const tpKey = `${sk}::${att.topic}`;
      if (!topicStats[tpKey]) topicStats[tpKey] = { subjectKey: sk, topic: att.topic, attempted: 0, correct: 0 };
      topicStats[tpKey].attempted += 1;
      if (att.isCorrect) topicStats[tpKey].correct += 1;
    });

    const enrichedSubjects = subjects.map((subj) => {
      const sStat = subjectStats[subj.subjectKey] || { attempted: 0, correct: 0 };
      const accuracy = sStat.attempted > 0 ? Math.round((sStat.correct / sStat.attempted) * 100) : null;

      let recommendedDifficulty = 'easy';
      if (sStat.attempted >= 3) {
        if (accuracy >= 80) recommendedDifficulty = 'hard';
        else if (accuracy >= 50) recommendedDifficulty = 'medium';
      }

      const chapters = (subj.chapters || [])
        .filter((ch) => ch.isActive !== false && !ch.isArchived)
        .map((ch) => {
          const cStat = chapterStats[`${subj.subjectKey}::${ch.title}`] || { attempted: 0, correct: 0 };
          return {
            ...ch,
            materials: Array.isArray(ch.materials)
              ? ch.materials.filter((m) => m.isPublished !== false)
              : [],
            attempted: cStat.attempted,
            correct: cStat.correct,
            accuracy: cStat.attempted > 0 ? Math.round((cStat.correct / cStat.attempted) * 100) : 0,
          };
        });

      return {
        ...subj,
        chapters,
        problemCount: questionCountMap[subj.subjectKey] || 0,
        stats: {
          attempted: sStat.attempted,
          correct: sStat.correct,
          accuracy,
          recommendedDifficulty,
        },
      };
    });

    const weakTopics = Object.values(topicStats)
      .filter((t) => t.attempted >= 2 && t.correct / t.attempted < 0.6)
      .slice(0, 6);

    return successResponse(res, {
      classNumber,
      board,
      lockedToStudentClass: authClass.lockedToStudentClass,
      totalClassProblems,
      solvedTotal: solvedDistinct.length,
      curriculumVersion: '2026.1-NCERT',
      subjects: enrichedSubjects,
      weakTopics,
    });
  } catch (err) {
    next(err);
  }
};

async function getUserPremiumStatus(userId, role) {
  if (isAdminRole(role)) {
    return { isPremium: true, plan: 'yearly', status: 'active' };
  }
  const userDoc = await User.findById(userId).select('subscription').lean();
  const sub = userDoc?.subscription || {};
  const isActive =
    sub.status === 'active' &&
    ['monthly', 'yearly'].includes(sub.plan) &&
    (!sub.expiresAt || new Date(sub.expiresAt) > new Date());
  return {
    isPremium: isActive,
    plan: isActive ? sub.plan : 'free',
    status: isActive ? 'active' : sub.status || 'inactive',
    startedAt: sub.startedAt || null,
    expiresAt: sub.expiresAt || null,
  };
}

// ─── @route  GET /api/school/questions ────────────────────────────────────────
exports.getClassQuestions = async (req, res, next) => {
  try {
    await seedSchoolCurriculum();

    const profile = await Profile.findOne({ user: req.user.id }).select('grade board').lean();
    const authClass = resolveAuthorizedClass(req, profile, req.query.classNumber);
    if (!authClass.ok) {
      return errorResponse(res, authClass.error, authClass.status);
    }
    const classNumber = authClass.classNumber;
    const premStatus = await getUserPremiumStatus(req.user.id, req.user.role);

    const solvedRaw = await SchoolAttempt.distinct('question', {
      user: req.user.id,
      classNumber,
      isCorrect: true,
      question: { $ne: null },
    });
    const solvedIdStrings = solvedRaw.map((id) => String(id));
    const solvedSet = new Set(solvedIdStrings);

    const filter = {
      classNumber,
      status: 'published',
    };
    if (req.query.subjectKey && req.query.subjectKey !== 'all') {
      filter.subjectKey = String(req.query.subjectKey).trim().toLowerCase();
    }
    if (req.query.chapter) filter.chapter = String(req.query.chapter).trim();
    if (req.query.difficulty && req.query.difficulty !== 'all') {
      filter.difficulty = String(req.query.difficulty).trim().toLowerCase();
    }
    if (req.query.questionType) filter.questionType = String(req.query.questionType).trim();
    if (req.query.search && String(req.query.search).trim()) {
      const qRegex = new RegExp(String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ question: qRegex }, { topic: qRegex }, { chapter: qRegex }];
    }
    if (req.query.status === 'solved') {
      filter._id = { $in: solvedRaw };
    } else if (req.query.status === 'unsolved') {
      filter._id = { $nin: solvedRaw };
    }

    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 100));
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const skip = (page - 1) * limit;

    // Never expose correctAnswer before submission (select: false by schema default)
    const [questions, total, subjectAgg, totalInClass] = await Promise.all([
      SchoolQuestion.find(filter)
        .select('-correctAnswer')
        .sort({ problemNumber: 1, _id: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      SchoolQuestion.countDocuments(filter),
      SchoolQuestion.aggregate([
        { $match: { classNumber, status: 'published' } },
        { $group: { _id: '$subjectKey', count: { $sum: 1 } } },
      ]),
      SchoolQuestion.countDocuments({ classNumber, status: 'published' }),
    ]);

    const subjectCounts = {};
    subjectAgg.forEach((row) => {
      subjectCounts[row._id] = row.count;
    });

    const enrichedQuestions = questions.map((q) => {
      const isLockedForUser = Boolean(q.isPremium && !premStatus.isPremium);
      return {
        ...q,
        isSolved: solvedSet.has(String(q._id)),
        isLockedForUser,
        ...(isLockedForUser ? { options: [] } : {}),
      };
    });

    return successResponse(res, {
      classNumber,
      lockedToStudentClass: authClass.lockedToStudentClass,
      isPremiumUser: premStatus.isPremium,
      subscriptionPlan: premStatus.plan,
      total,
      totalInClass,
      solvedCount: solvedIdStrings.length,
      subjectCounts,
      page,
      questions: enrichedQuestions,
    });
  } catch (err) {
    next(err);
  }
};

// ─── @route  POST /api/school/questions/check ─────────────────────────────────
exports.checkQuestionAnswer = async (req, res, next) => {
  try {
    const {
      questionId,
      submittedAnswer,
      timeSpentSec = 0,
      // Support procedural generator answers too (tracked persistently to SchoolAttempt)
      proceduralMeta,
    } = req.body;

    const profile = await Profile.findOne({ user: req.user.id }).select('grade board').lean();
    const studentClass = parseClassNumber(profile?.grade);
    const isAdmin = isAdminRole(req.user?.role);

    let isCorrect = false;
    let correctAnswer = '';
    let explanation = '';
    let classNumber = studentClass;
    let subjectKey = 'maths';
    let chapter = 'General Practice';
    let topic = 'General';
    let difficulty = 'medium';
    let questionType = 'mcq';
    let questionDoc = null;
    let alreadySolvedPreviously = false;

    if (questionId) {
      questionDoc = await SchoolQuestion.findById(questionId).select('+correctAnswer');
      if (!questionDoc) {
        return errorResponse(res, 'Question not found', 404);
      }

      if (!isAdmin && questionDoc.classNumber !== studentClass) {
        return errorResponse(
          res,
          `Access restricted: You are enrolled in Class ${studentClass} and cannot submit Class ${questionDoc.classNumber} problems.`,
          403
        );
      }

      if (questionDoc.isPremium) {
        const premStatus = await getUserPremiumStatus(req.user.id, req.user.role);
        if (!premStatus.isPremium) {
          return errorResponse(
            res,
            'ACE Premium subscription required to solve locked Premium problems.',
            403
          );
        }
      }

      classNumber = questionDoc.classNumber;
      subjectKey = questionDoc.subjectKey;
      chapter = questionDoc.chapter;
      topic = questionDoc.topic;
      difficulty = questionDoc.difficulty;
      questionType = questionDoc.questionType;
      correctAnswer = questionDoc.correctAnswer;
      explanation = questionDoc.explanation;

      alreadySolvedPreviously = Boolean(
        await SchoolAttempt.exists({
          user: req.user.id,
          question: questionDoc._id,
          isCorrect: true,
        })
      );

      isCorrect = normalizeAnswerText(submittedAnswer) === normalizeAnswerText(correctAnswer);

      questionDoc.timesAttempted = (questionDoc.timesAttempted || 0) + 1;
      if (isCorrect) questionDoc.timesCorrect = (questionDoc.timesCorrect || 0) + 1;
      await questionDoc.save();
    } else if (proceduralMeta) {
      const requestedProcClass = proceduralMeta.classNumber
        ? parseClassNumber(proceduralMeta.classNumber)
        : studentClass;
      if (!isAdmin && requestedProcClass !== studentClass) {
        return errorResponse(
          res,
          `Access restricted to Class ${studentClass} problems.`,
          403
        );
      }
      classNumber = requestedProcClass;
      subjectKey = String(proceduralMeta.subjectKey || 'maths').toLowerCase();
      chapter = proceduralMeta.chapter || 'Practice Arena';
      topic = proceduralMeta.topic || 'General';
      difficulty = proceduralMeta.difficulty || 'medium';
      questionType = proceduralMeta.questionType || 'mcq';
      isCorrect = Boolean(proceduralMeta.isCorrect);
      correctAnswer = proceduralMeta.expectedAnswer || '';
      explanation = proceduralMeta.explanation || '';
    } else {
      return errorResponse(res, 'Question reference required', 400);
    }

    await SchoolAttempt.create({
      user: req.user.id,
      question: questionDoc?._id,
      questionCode: questionDoc?.questionCode,
      classNumber,
      subjectKey,
      chapter,
      topic,
      difficulty,
      questionType,
      submittedAnswer,
      isCorrect,
      timeSpentSec: Number(timeSpentSec) || 0,
    });

    // Update daily progress + tiered ACE Coins by difficulty (Easy +1, Medium +2, Hard +3)
    const DIFFICULTY_COIN_MAP = { easy: 1, medium: 2, hard: 3 };
    const doc = await getOrCreateTodayProgress(req.user.id);
    if (!doc.loginMarked) doc.loginMarked = true;

    let earnedCoinsThisSolve = 0;
    const isFreshSolve = isCorrect && !alreadySolvedPreviously;

    if (isFreshSolve) {
      doc.problemsSolved = (doc.problemsSolved || 0) + 1;
      if (!doc.problemsBySubject) doc.problemsBySubject = {};
      const bucket = ['maths', 'science', 'english', 'gk'].includes(subjectKey)
        ? subjectKey
        : 'maths';
      doc.problemsBySubject[bucket] = (doc.problemsBySubject[bucket] || 0) + 1;
      await doc.save();

      const coinReward = DIFFICULTY_COIN_MAP[String(difficulty || 'medium').toLowerCase()] || 2;
      await grantSchoolReward(req.user.id, {
        coins: coinReward,
        xp: coinReward * 5,
        reason: `Solved ${String(difficulty || 'medium').toUpperCase()} Class ${classNumber} Problem #${questionDoc?.problemNumber || ''} (${topic})`,
        activityType: 'school_problem_solve',
      });
      earnedCoinsThisSolve = coinReward;
      await recordActivity(req.user.id, 'school_practice');
    } else {
      await doc.save();
    }

    const newlyAwarded = await evaluateAndCreditDailyTasks(doc, req.user.id);

    // Compute adaptive difficulty recommendation from student's recent attempts in subject
    const recentAttempts = await SchoolAttempt.find({
      user: req.user.id,
      classNumber,
      subjectKey,
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('isCorrect')
      .lean();

    let adaptiveSuggestion = 'Keep practicing at your current level!';
    let recommendedDifficulty = difficulty;
    if (recentAttempts.length >= 4) {
      const rate =
        recentAttempts.filter((a) => a.isCorrect).length / recentAttempts.length;
      if (rate >= 0.8) {
        recommendedDifficulty = 'hard';
        adaptiveSuggestion = '80%+ accuracy! Ready for Challenge (Hard) questions.';
      } else if (rate >= 0.5) {
        recommendedDifficulty = 'medium';
        adaptiveSuggestion = 'Solid progress! Keep building with Practice (Medium) problems.';
      } else {
        recommendedDifficulty = 'easy';
        adaptiveSuggestion = 'Let’s strengthen foundations with Easy guided questions & explanations.';
      }
    }

    const user = await User.findById(req.user.id)
      .select('tokenBalance xp level levelName streak')
      .lean();

    return successResponse(res, {
      isCorrect,
      correctAnswer,
      explanation,
      alreadySolvedPreviously,
      earnedCoinsThisSolve,
      problemsSolvedToday: doc.problemsSolved,
      dailyTasks: formatDailyTasksResponse(doc),
      newlyAwarded,
      adaptive: {
        recommendedDifficulty,
        message: adaptiveSuggestion,
      },
      balances: {
        tokenBalance: user?.tokenBalance || 0,
        xp: user?.xp || 0,
        level: user?.level || 1,
        levelName: user?.levelName || 'Beginner',
        streak: user?.streak || 1,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── @route  POST /api/school/games/session ───────────────────────────────────
exports.saveGameSession = async (req, res, next) => {
  try {
    const profile = await Profile.findOne({ user: req.user.id }).select('grade').lean();
    const authClass = resolveAuthorizedClass(req, profile, req.body.classNumber);
    if (!authClass.ok) {
      return errorResponse(res, authClass.error, authClass.status);
    }
    const classNumber = authClass.classNumber;
    const subjectKey = String(req.body.subjectKey || 'maths').trim().toLowerCase();
    const gameId = String(req.body.gameId || 'bubble_rush').trim();
    const gameTitle = String(req.body.gameTitle || 'Bubble Number Rush').trim();
    const score = Math.max(0, Math.min(25, Number(req.body.score) || 0));
    const totalQuestions = Math.max(1, Number(req.body.totalQuestions) || 1);
    const accuracy = Math.min(100, Math.max(0, Math.round((score / totalQuestions) * 100)));
    const durationSec = Math.max(1, Number(req.body.durationSec) || 12);

    const session = await SchoolGameSession.create({
      user: req.user.id,
      classNumber,
      subjectKey,
      gameId,
      gameTitle,
      score,
      totalQuestions,
      accuracy,
      durationSec,
    });

    const doc = await getOrCreateTodayProgress(req.user.id);
    if (!doc.loginMarked) doc.loginMarked = true;
    doc.gamesPlayed = (doc.gamesPlayed || 0) + 1;
    if (score > 0) {
      doc.problemsSolved = (doc.problemsSolved || 0) + score;
    }
    if (gameId === 'bubble_rush' && score > (doc.bestBubbleScore || 0)) {
      doc.bestBubbleScore = score;
    }
    await doc.save();

    let earnedGameCoins = 0;
    if (score > 0) {
      earnedGameCoins = score;
      await grantSchoolReward(req.user.id, {
        coins: earnedGameCoins,
        xp: earnedGameCoins * 5,
        reason: `${gameTitle}: +${earnedGameCoins} Coins (${score} problems solved)`,
        activityType: 'school_game_1coin',
      });
      await recordActivity(req.user.id, 'school_game');
    }
    const newlyAwarded = await evaluateAndCreditDailyTasks(doc, req.user.id);
    const user = await User.findById(req.user.id)
      .select('tokenBalance xp level levelName streak')
      .lean();

    return successResponse(res, {
      session,
      earnedGameCoins,
      problemsSolvedToday: doc.problemsSolved,
      dailyTasks: formatDailyTasksResponse(doc),
      newlyAwarded,
      balances: {
        tokenBalance: user?.tokenBalance || 0,
        xp: user?.xp || 0,
        level: user?.level || 1,
        levelName: user?.levelName || 'Beginner',
        streak: user?.streak || 1,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── @route  GET /api/school/analytics ────────────────────────────────────────
exports.getSchoolAnalytics = async (req, res, next) => {
  try {
    const profile = await Profile.findOne({ user: req.user.id }).select('grade board').lean();
    const authClass = resolveAuthorizedClass(req, profile, req.query.classNumber);
    if (!authClass.ok) {
      return errorResponse(res, authClass.error, authClass.status);
    }
    const classNumber = authClass.classNumber;

    const [attempts, games] = await Promise.all([
      SchoolAttempt.find({ user: req.user.id, classNumber })
        .select('subjectKey chapter topic difficulty isCorrect createdAt')
        .sort({ createdAt: -1 })
        .lean(),
      SchoolGameSession.find({ user: req.user.id, classNumber })
        .sort({ createdAt: -1 })
        .limit(12)
        .lean(),
    ]);

    const totalAttempted = attempts.length;
    const totalCorrect = attempts.filter((a) => a.isCorrect).length;
    const overallAccuracy =
      totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;

    const bySubjectMap = {};
    const byTopicMap = {};
    attempts.forEach((a) => {
      if (!bySubjectMap[a.subjectKey]) {
        bySubjectMap[a.subjectKey] = { subjectKey: a.subjectKey, attempted: 0, correct: 0 };
      }
      bySubjectMap[a.subjectKey].attempted += 1;
      if (a.isCorrect) bySubjectMap[a.subjectKey].correct += 1;

      const tKey = `${a.subjectKey}::${a.topic}`;
      if (!byTopicMap[tKey]) {
        byTopicMap[tKey] = { subjectKey: a.subjectKey, topic: a.topic, attempted: 0, correct: 0 };
      }
      byTopicMap[tKey].attempted += 1;
      if (a.isCorrect) byTopicMap[tKey].correct += 1;
    });

    const subjectPerformance = Object.values(bySubjectMap).map((item) => ({
      ...item,
      accuracy: Math.round((item.correct / item.attempted) * 100),
    }));

    const weakTopics = Object.values(byTopicMap)
      .filter((t) => t.attempted >= 2 && t.correct / t.attempted < 0.65)
      .map((t) => ({
        ...t,
        accuracy: Math.round((t.correct / t.attempted) * 100),
      }));

    return successResponse(res, {
      classNumber,
      totalAttempted,
      totalCorrect,
      overallAccuracy,
      subjectPerformance,
      weakTopics,
      recentGames: games,
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/school/activities ─────────────────────────────────────────────
exports.getSchoolActivities = async (req, res, next) => {
  try {
    const profile = await Profile.findOne({ user: req.user.id }).select('grade').lean();
    const authClass = resolveAuthorizedClass(req, profile, req.query.classNumber);
    if (!authClass.ok) {
      return errorResponse(res, authClass.error, authClass.status);
    }
    const classNumber = authClass.classNumber;
    const filter = {
      status: 'published',
      classNumbers: classNumber,
    };
    if (req.query.kind) filter.kind = String(req.query.kind).trim();
    if (req.query.subjectKey && req.query.subjectKey !== 'all') {
      filter.subjectKey = String(req.query.subjectKey).trim().toLowerCase();
    }

    const activities = await SchoolActivityConfig.find(filter)
      .sort({ kind: 1, order: 1, createdAt: -1 })
      .lean();
    return successResponse(res, { classNumber, activities });
  } catch (err) {
    next(err);
  }
};

// ─── Admin / Teacher Question Bank Management ──────────────────────────────────
exports.adminGetQuestions = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.classNumber) filter.classNumber = parseClassNumber(req.query.classNumber);
    if (req.query.subjectKey) filter.subjectKey = String(req.query.subjectKey).toLowerCase();
    if (req.query.status) filter.status = req.query.status;

    const questions = await SchoolQuestion.find(filter)
      .select('+correctAnswer')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    return successResponse(res, questions);
  } catch (err) {
    next(err);
  }
};

exports.adminCreateQuestion = async (req, res, next) => {
  try {
    const classNum = parseClassNumber(req.body.classNumber || 3);
    const payload = {
      ...req.body,
      classNumber: classNum,
      questionCode:
        req.body.questionCode ||
        `CUSTOM-C${classNum}-${Date.now()}`,
      status: req.body.status || 'published',
    };
    const created = await SchoolQuestion.create(payload);
    return successResponse(res, created, 'Question added to ACE School bank', 201);
  } catch (err) {
    next(err);
  }
};

exports.adminUpdateQuestionStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['draft', 'reviewed', 'published', 'archived'].includes(status)) {
      return errorResponse(res, 'Invalid publication status', 400);
    }
    const updated = await SchoolQuestion.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!updated) return errorResponse(res, 'Question not found', 404);
    return successResponse(res, updated, `Question marked as ${status}`);
  } catch (err) {
    next(err);
  }
};

exports._shared = {
  parseClassNumber,
  resolveAuthorizedClass,
  getUserPremiumStatus,
  normalizeAnswerText,
  formatDailyTasksResponse,
  getPublishedDailyTaskDefinitions,
  invalidateActivityConfigCache,
  getOrCreateTodayProgress,
  evaluateAndCreditDailyTasks,
};

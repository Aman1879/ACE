const SchoolDiscussion = require('../models/SchoolDiscussion');
const SchoolAssessmentAttempt = require('../models/SchoolAssessmentAttempt');
const SchoolStudyPlanEnrollment = require('../models/SchoolStudyPlanEnrollment');
const SchoolQuestion = require('../models/SchoolQuestion');
const SchoolAttempt = require('../models/SchoolAttempt');
const CurriculumCatalog = require('../models/CurriculumCatalog');
const Profile = require('../models/Profile');
const User = require('../models/User');
const { grantSchoolReward } = require('../utils/schoolRewards');
const { recordActivity } = require('../utils/streakEngine');
const { seedSchoolCurriculum } = require('../utils/seedSchoolCurriculum');
const { isAdminRole } = require('../middleware/admin');
const { successResponse, errorResponse } = require('../utils/apiResponse');
const { _shared } = require('./schoolController');

const {
  parseClassNumber,
  resolveAuthorizedClass,
  getUserPremiumStatus,
  normalizeAnswerText,
  formatDailyTasksResponse,
  getOrCreateTodayProgress,
  evaluateAndCreditDailyTasks,
} = _shared;

const DIFFICULTY_COIN_MAP = { easy: 1, medium: 2, hard: 3 };

function formatDiscussion(post, currentUserId) {
  const uid = String(currentUserId || '');
  const votes = Array.isArray(post.upvotes) ? post.upvotes : [];
  return {
    _id: post._id,
    classNumber: post.classNumber,
    category: post.category,
    title: post.title,
    content: post.content,
    tags: post.tags || [],
    authorName: post.authorName,
    authorClass: post.authorClass,
    problemId: post.problemId || null,
    problemNumber: post.problemNumber || null,
    problemTitle: post.problemTitle || '',
    voteCount: votes.length,
    hasUpvoted: uid ? votes.some((v) => String(v) === uid) : false,
    views: post.views || 1,
    commentCount: (post.comments || []).length,
    comments: (post.comments || []).map((c) => ({
      _id: c._id,
      authorName: c.authorName,
      authorClass: c.authorClass,
      text: c.text,
      createdAt: c.createdAt,
    })),
    createdAt: post.createdAt,
  };
}

async function seedStarterDiscussionsIfEmpty(classNumber, sampleUserId) {
  const existing = await SchoolDiscussion.countDocuments({ classNumber });
  if (existing > 0) return;

  const sampleQuestions = await SchoolQuestion.find({ classNumber, status: 'published' })
    .sort({ problemNumber: 1 })
    .limit(4)
    .lean();

  const starterPosts = [
    {
      user: sampleUserId,
      authorName: 'ACE Mentor Desk',
      authorClass: classNumber,
      classNumber,
      category: 'Study Tips',
      title: `How to master Class ${classNumber} NCERT Problems & earn +3 Coins on Hard Qs`,
      content: `Welcome to the Class ${classNumber} Discuss Board! Share how you solve tricky Maths, Science, English, or GK problems. Remember: Easy gives +1 Coin, Medium gives +2 Coins, and Hard gives +3 Coins!`,
      tags: ['Class' + classNumber, 'StudyTips', 'CBSE'],
      problemId: sampleQuestions[0]?._id || null,
      problemNumber: sampleQuestions[0]?.problemNumber || null,
      problemTitle: sampleQuestions[0]?.topic || '',
      views: 42,
      isSeeded: true,
      comments: [
        {
          user: sampleUserId,
          authorName: 'Aarav S.',
          authorClass: classNumber,
          text: 'Starting with the Study Plan Essential 50 makes finishing the 100 problem set super smooth!',
        },
      ],
    },
    {
      user: sampleUserId,
      authorName: 'Priya Verma',
      authorClass: classNumber,
      classNumber,
      category: 'Problem Help',
      title: sampleQuestions[1]
        ? `Discussion on Problem #${sampleQuestions[1].problemNumber}: ${sampleQuestions[1].topic}`
        : `Step-by-step doubt sharing for Class ${classNumber} Maths`,
      content: sampleQuestions[1]
        ? `Can someone explain the quickest method to solve Problem #${sampleQuestions[1].problemNumber} ("${sampleQuestions[1].question.slice(0, 120)}")? Drop your reasoning below!`
        : `Post any problem number from #1 to #100 here and discuss multiple approaches with classmates.`,
      tags: [sampleQuestions[1]?.subjectKey || 'maths', 'ProblemHelp'],
      problemId: sampleQuestions[1]?._id || null,
      problemNumber: sampleQuestions[1]?.problemNumber || null,
      problemTitle: sampleQuestions[1]?.topic || '',
      views: 29,
      isSeeded: true,
      comments: [],
    },
    {
      user: sampleUserId,
      authorName: 'Kabir Mehta',
      authorClass: classNumber,
      classNumber,
      category: 'Maths & Science',
      title: `Quick revision notes for Class ${classNumber} Science & Mental Maths`,
      content: `Writing down mistakes in a notebook after every Proctored Assessment really improved my accuracy from 65% to 90%! What formulas do you revise right before tests?`,
      tags: ['Revision', 'MathsAndScience'],
      views: 19,
      isSeeded: true,
      comments: [],
    },
    {
      user: sampleUserId,
      authorName: 'Ananya Nair',
      authorClass: classNumber,
      classNumber,
      category: 'Exam Doubt',
      title: `Tips before starting Class ${classNumber} Proctored Assessment`,
      content: `Keep your webcam ready and close other tabs before clicking Start Assessment—exiting Fullscreen or pressing Back submits the exam automatically!`,
      tags: ['Assessment', 'ExamReady'],
      views: 34,
      isSeeded: true,
      comments: [],
    },
  ];

  await SchoolDiscussion.insertMany(starterPosts);
}

// ─── DISCUSS ENDPOINTS ────────────────────────────────────────────────────────
exports.getDiscussions = async (req, res, next) => {
  try {
    await seedSchoolCurriculum();
    const profile = await Profile.findOne({ user: req.user.id }).select('grade').lean();
    const authClass = resolveAuthorizedClass(req, profile, req.query.classNumber);
    if (!authClass.ok) return errorResponse(res, authClass.error, authClass.status);
    const classNumber = authClass.classNumber;

    await seedStarterDiscussionsIfEmpty(classNumber, req.user.id);

    const filter = { classNumber };
    if (req.query.category && req.query.category !== 'For You') {
      filter.category = String(req.query.category).trim();
    }
    if (req.query.problemId) {
      filter.problemId = req.query.problemId;
    }
    if (req.query.search && String(req.query.search).trim()) {
      const rx = new RegExp(
        String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );
      filter.$or = [{ title: rx }, { content: rx }, { problemTitle: rx }];
    }

    const rawPosts = await SchoolDiscussion.find(filter)
      .sort({ createdAt: -1 })
      .limit(80)
      .lean();

    const formatted = rawPosts.map((p) => formatDiscussion(p, req.user.id));
    const sortMode = String(req.query.sort || 'votes');
    const sorted =
      sortMode === 'newest'
        ? [...formatted].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        : [...formatted].sort(
            (a, b) =>
              b.voteCount + b.commentCount - (a.voteCount + a.commentCount) ||
              new Date(b.createdAt) - new Date(a.createdAt)
          );

    const allClassPosts = await SchoolDiscussion.find({ classNumber }).limit(30).lean();
    const trending = allClassPosts
      .map((p) => formatDiscussion(p, req.user.id))
      .sort((a, b) => b.voteCount * 2 + b.commentCount + b.views * 0.05 - (a.voteCount * 2 + a.commentCount + a.views * 0.05))
      .slice(0, 7);

    return successResponse(res, {
      classNumber,
      posts: sorted,
      trending,
    });
  } catch (err) {
    next(err);
  }
};

exports.createDiscussion = async (req, res, next) => {
  try {
    const profile = await Profile.findOne({ user: req.user.id }).select('grade').lean();
    const authClass = resolveAuthorizedClass(req, profile, req.body.classNumber);
    if (!authClass.ok) return errorResponse(res, authClass.error, authClass.status);
    const classNumber = authClass.classNumber;

    const title = String(req.body.title || '').trim();
    const content = String(req.body.content || '').trim();
    const category = String(req.body.category || 'Problem Help').trim();

    if (title.length < 4 || content.length < 5) {
      return errorResponse(res, 'Please enter a clear title and message for your discussion.', 400);
    }

    const userDoc = await User.findById(req.user.id).select('name role').lean();

    let linkedProblem = null;
    if (req.body.problemId) {
      linkedProblem = await SchoolQuestion.findById(req.body.problemId).lean();
      if (!linkedProblem) return errorResponse(res, 'Linked problem not found', 404);
      if (!isAdminRole(userDoc?.role) && linkedProblem.classNumber !== classNumber) {
        return errorResponse(res, 'You can only link problems from your own class.', 403);
      }
    }

    const created = await SchoolDiscussion.create({
      user: req.user.id,
      authorName: userDoc?.name || 'ACE Student',
      authorClass: classNumber,
      classNumber,
      category,
      title,
      content,
      tags: Array.isArray(req.body.tags)
        ? req.body.tags.slice(0, 5)
        : [`Class${classNumber}`, category.replace(/\s+/g, '')],
      problemId: linkedProblem?._id || null,
      problemNumber: linkedProblem?.problemNumber || null,
      problemTitle: linkedProblem?.topic || '',
      upvotes: [req.user.id],
    });

    await grantSchoolReward(req.user.id, {
      coins: 0,
      xp: 5,
      reason: `Started class discussion: ${title.slice(0, 45)}`,
      activityType: 'school_discuss_post',
    });

    return successResponse(res, formatDiscussion(created, req.user.id), 'Discussion posted!', 201);
  } catch (err) {
    next(err);
  }
};

exports.toggleDiscussionUpvote = async (req, res, next) => {
  try {
    const profile = await Profile.findOne({ user: req.user.id }).select('grade').lean();
    const studentClass = parseClassNumber(profile?.grade);
    const post = await SchoolDiscussion.findById(req.params.id);
    if (!post) return errorResponse(res, 'Discussion not found', 404);
    if (!isAdminRole(req.user.role) && post.classNumber !== studentClass) {
      return errorResponse(res, 'Restricted to your class discussions.', 403);
    }

    const uid = String(req.user.id);
    const idx = post.upvotes.findIndex((id) => String(id) === uid);
    if (idx >= 0) post.upvotes.splice(idx, 1);
    else post.upvotes.push(req.user.id);

    post.views = (post.views || 1) + 1;
    await post.save();

    return successResponse(res, formatDiscussion(post, req.user.id));
  } catch (err) {
    next(err);
  }
};

exports.addDiscussionComment = async (req, res, next) => {
  try {
    const text = String(req.body.text || '').trim();
    if (text.length < 2) {
      return errorResponse(res, 'Comment cannot be empty.', 400);
    }

    const profile = await Profile.findOne({ user: req.user.id }).select('grade').lean();
    const studentClass = parseClassNumber(profile?.grade);
    const post = await SchoolDiscussion.findById(req.params.id);
    if (!post) return errorResponse(res, 'Discussion not found', 404);
    if (!isAdminRole(req.user.role) && post.classNumber !== studentClass) {
      return errorResponse(res, 'Restricted to your class discussions.', 403);
    }

    const userDoc = await User.findById(req.user.id).select('name').lean();
    post.comments.push({
      user: req.user.id,
      authorName: userDoc?.name || 'ACE Student',
      authorClass: studentClass,
      text,
    });
    post.views = (post.views || 1) + 1;
    await post.save();

    await grantSchoolReward(req.user.id, {
      coins: 0,
      xp: 2,
      reason: 'Contributed comment to class discussion',
      activityType: 'school_discuss_comment',
    });

    return successResponse(res, formatDiscussion(post, req.user.id), 'Comment added!', 201);
  } catch (err) {
    next(err);
  }
};

// ─── STUDY PLANS ENDPOINTS ────────────────────────────────────────────────────
exports.getStudyPlans = async (req, res, next) => {
  try {
    await seedSchoolCurriculum();
    const profile = await Profile.findOne({ user: req.user.id }).select('grade').lean();
    const authClass = resolveAuthorizedClass(req, profile, req.query.classNumber);
    if (!authClass.ok) return errorResponse(res, authClass.error, authClass.status);
    const classNumber = authClass.classNumber;

    const [questions, solvedIdsRaw, enrollments, catalogSubjects] = await Promise.all([
      SchoolQuestion.find({ classNumber, status: 'published' })
        .select('_id problemNumber subjectKey difficulty chapter topic question options questionType acceptanceRate')
        .sort({ problemNumber: 1 })
        .lean(),
      SchoolAttempt.distinct('question', {
        user: req.user.id,
        classNumber,
        isCorrect: true,
        question: { $ne: null },
      }),
      SchoolStudyPlanEnrollment.find({ user: req.user.id, classNumber }).lean(),
      CurriculumCatalog.find({ classNumber, status: 'published' }).lean(),
    ]);

    const solvedSet = new Set(solvedIdsRaw.map((id) => String(id)));
    const enrolledSet = new Set(enrollments.map((e) => e.planId));

    // Helper to score & build any Study Plan cleanly from Class N's real question pool
    const makePlan = ({
      id,
      section,
      title,
      subtitle,
      badge,
      themeGradient,
      filterFn,
      cap = 50,
    }) => {
      const matched = questions.filter(filterFn).slice(0, cap);
      const solvedInPlan = matched.filter((q) => solvedSet.has(String(q._id))).length;
      const isEnrolled = enrolledSet.has(id) || solvedInPlan > 0;
      return {
        planId: id,
        section,
        classNumber,
        title,
        subtitle,
        badge,
        themeGradient,
        totalQuestions: matched.length,
        solvedCount: solvedInPlan,
        isEnrolled,
        progressPct: matched.length > 0 ? Math.round((solvedInPlan / matched.length) * 100) : 0,
        questionIds: matched.map((q) => q._id),
      };
    };

    const rawPlans = [
      makePlan({
        id: `c${classNumber}-essential-50`,
        section: 'featured',
        title: `Class ${classNumber} Essential 50`,
        subtitle: `Core 50 NCERT problems to build Class ${classNumber} mastery`,
        badge: 'Top Pick',
        themeGradient: 'from-[#171310] via-[#3A2B1F] to-[#7D5E3F]',
        filterFn: () => true,
        cap: 50,
      }),
      makePlan({
        id: `c${classNumber}-maths-35`,
        section: 'featured',
        title: `Maths Mastery ${classNumber <= 5 ? 45 : 35}`,
        subtitle: `All Class ${classNumber} NCERT Maths & problem-solving drills`,
        badge: 'Maths',
        themeGradient: 'from-[#5C3A1E] via-[#8A5A2B] to-[#C2864B]',
        filterFn: (q) => q.subjectKey === 'maths',
        cap: 45,
      }),
      makePlan({
        id: `c${classNumber}-science-gk`,
        section: 'featured',
        title: classNumber <= 5 ? 'EVS & GK Explorer' : 'Science & Concept 30',
        subtitle: 'Hands-on NCERT science, EVS, and general knowledge prep',
        badge: 'Science',
        themeGradient: 'from-[#183322] via-[#264D34] to-[#3A754E]',
        filterFn: (q) =>
          ['science', 'evs', 'physics', 'chemistry', 'biology', 'gk'].includes(q.subjectKey),
        cap: 35,
      }),
      makePlan({
        id: `c${classNumber}-sprint-25`,
        section: 'featured',
        title: 'Exam Challenge 30',
        subtitle: 'Medium (+2🪙) & Hard (+3🪙) high-yield exam problems',
        badge: 'High Yield',
        themeGradient: 'from-[#9E3E00] via-[#D65800] to-[#FF6B00]',
        filterFn: (q) => ['medium', 'hard'].includes(q.difficulty),
        cap: 30,
      }),
      makePlan({
        id: `c${classNumber}-30day-easy`,
        section: 'challenge',
        title: '30 Days Foundation',
        subtitle: 'Start smoothly with Easy (+1🪙) Class ' + classNumber + ' problems',
        badge: '30 Days',
        themeGradient: 'from-[#8A6E4E] to-[#9F8566]',
        filterFn: (q) => q.difficulty === 'easy',
        cap: 30,
      }),
      makePlan({
        id: `c${classNumber}-languages`,
        section: 'challenge',
        title: 'English & Hindi Fluency',
        subtitle: 'Grammar, tenses, sentence building & Hindi vyakaran',
        badge: 'Languages',
        themeGradient: 'from-[#3E2E23] to-[#6E563D]',
        filterFn: (q) => ['english', 'hindi', 'sanskrit'].includes(q.subjectKey),
        cap: 30,
      }),
      makePlan({
        id: `c${classNumber}-top-100`,
        section: 'sprint',
        title: `Complete Class ${classNumber} 100`,
        subtitle: `Every single question from #1 to #100 in Class ${classNumber}`,
        badge: '100 Qs',
        themeGradient: 'from-[#171310] to-[#463628]',
        filterFn: () => true,
        cap: 100,
      }),
    ];

    // Add dynamic Social / Computer sprint if Class 6-10 has them
    if (classNumber >= 6) {
      rawPlans.push(
        makePlan({
          id: `c${classNumber}-social-comp`,
          section: 'sprint',
          title: 'Social, Civics & Computer',
          subtitle: 'History, Geography, Civics, Economics & Computing skills',
          badge: 'SST & Tech',
          themeGradient: 'from-[#283645] to-[#171310]',
          filterFn: (q) =>
            ['social', 'history', 'geography', 'civics', 'economics', 'computer'].includes(
              q.subjectKey
            ),
          cap: 30,
        })
      );
    }

    const plans = rawPlans.filter((p) => p.totalQuestions > 0);
    const ongoingPlans = plans.filter((p) => p.isEnrolled);

    return successResponse(res, {
      classNumber,
      subjectCount: catalogSubjects.length,
      ongoingPlans,
      plans,
    });
  } catch (err) {
    next(err);
  }
};

exports.enrollStudyPlan = async (req, res, next) => {
  try {
    const profile = await Profile.findOne({ user: req.user.id }).select('grade').lean();
    const authClass = resolveAuthorizedClass(req, profile, req.body.classNumber);
    if (!authClass.ok) return errorResponse(res, authClass.error, authClass.status);
    const classNumber = authClass.classNumber;

    const planId = String(req.body.planId || '').trim();
    if (!planId) return errorResponse(res, 'planId is required', 400);

    await SchoolStudyPlanEnrollment.findOneAndUpdate(
      { user: req.user.id, classNumber, planId },
      { user: req.user.id, classNumber, planId },
      { upsert: true, new: true }
    );

    return successResponse(res, { enrolled: true, planId, classNumber }, 'Study plan started!');
  } catch (err) {
    next(err);
  }
};

// ─── PROCTORED ASSESSMENT ENDPOINTS ───────────────────────────────────────────
exports.getAssessments = async (req, res, next) => {
  try {
    await seedSchoolCurriculum();
    const profile = await Profile.findOne({ user: req.user.id }).select('grade').lean();
    const authClass = resolveAuthorizedClass(req, profile, req.query.classNumber);
    if (!authClass.ok) return errorResponse(res, authClass.error, authClass.status);
    const classNumber = authClass.classNumber;

    const [subjectCountsAgg, catalog, history, classAttemptsStats] = await Promise.all([
      SchoolQuestion.aggregate([
        { $match: { classNumber, status: 'published' } },
        { $group: { _id: '$subjectKey', count: { $sum: 1 } } },
      ]),
      CurriculumCatalog.find({ classNumber, status: 'published' }).sort({ isOptional: 1 }).lean(),
      SchoolAssessmentAttempt.find({ user: req.user.id, classNumber })
        .sort({ createdAt: -1 })
        .limit(25)
        .lean(),
      SchoolAssessmentAttempt.aggregate([
        { $match: { classNumber } },
        {
          $group: {
            _id: '$assessmentId',
            attempts: { $sum: 1 },
            avgAcc: { $avg: '$accuracy' },
          },
        },
      ]),
    ]);

    const statMap = {};
    classAttemptsStats.forEach((s) => {
      statMap[s._id] = { attempts: s.attempts, avgAcc: Math.round(s.avgAcc || 0) };
    });

    const subjectCountMap = {};
    subjectCountsAgg.forEach((r) => {
      subjectCountMap[r._id] = r.count;
    });

    const premStatus = await getUserPremiumStatus(req.user.id, req.user.role);

    const coreAssessments = [
      {
        assessmentId: `c${classNumber}-quick-10`,
        category: 'DAILY ASSESSMENT',
        title: `Class ${classNumber} Quick Mock Test`,
        description: `10 randomized syllabus questions across Maths, Science, English & GK for Class ${classNumber}.`,
        subjectKey: 'all',
        questionCount: 10,
        durationMin: 10,
        isPremium: false,
        isLocked: false,
        attemptedCount: (statMap[`c${classNumber}-quick-10`]?.attempts || 0) + 1280,
        successRate: statMap[`c${classNumber}-quick-10`]?.avgAcc || 74.5,
      },
      {
        assessmentId: `c${classNumber}-midterm-15`,
        category: 'UNIT ASSESSMENT',
        title: `Class ${classNumber} Mid-Term Exam`,
        description: `15 medium-to-hard NCERT assessment problems under fullscreen & webcam proctoring.`,
        subjectKey: 'all',
        difficultyFilter: ['medium', 'hard'],
        questionCount: 15,
        durationMin: 15,
        isPremium: false,
        isLocked: false,
        attemptedCount: (statMap[`c${classNumber}-midterm-15`]?.attempts || 0) + 845,
        successRate: statMap[`c${classNumber}-midterm-15`]?.avgAcc || 61.2,
      },
      {
        assessmentId: `c${classNumber}-scholar-20`,
        category: 'ACE PREMIUM MOCK EXAM',
        title: `All-India Class ${classNumber} Scholar Exam`,
        description: `20 curated hard & conceptual board-pattern questions with 2x exam bonus coins.`,
        subjectKey: 'all',
        difficultyFilter: ['hard', 'medium'],
        questionCount: 20,
        durationMin: 20,
        isPremium: true,
        isLocked: !premStatus.isPremium,
        attemptedCount: (statMap[`c${classNumber}-scholar-20`]?.attempts || 0) + 640,
        successRate: statMap[`c${classNumber}-scholar-20`]?.avgAcc || 52.4,
      },
      {
        assessmentId: `c${classNumber}-toppers-olympiad-15`,
        category: 'ACE PREMIUM OLYMPIAD',
        title: `Class ${classNumber} Olympiad Practice Test`,
        description: `Exclusive high-difficulty reasoning & conceptual exam paper unlocked for Premium members.`,
        subjectKey: 'all',
        difficultyFilter: ['hard'],
        questionCount: 15,
        durationMin: 18,
        isPremium: true,
        isLocked: !premStatus.isPremium,
        attemptedCount: (statMap[`c${classNumber}-toppers-olympiad-15`]?.attempts || 0) + 412,
        successRate: statMap[`c${classNumber}-toppers-olympiad-15`]?.avgAcc || 48.1,
      },
    ];

    const subjectAssessments = catalog
      .filter((s) => (subjectCountMap[s.subjectKey] || 0) >= 4)
      .slice(0, 6)
      .map((s, idx) => {
        const available = subjectCountMap[s.subjectKey] || 5;
        const qCount = Math.min(10, available);
        const aid = `c${classNumber}-subj-${s.subjectKey}`;
        const isPremSubject = idx >= 4; // Unlock first 4 core subjects free, remaining specialized tests Premium
        return {
          assessmentId: aid,
          category: isPremSubject
            ? `PREMIUM SUBJECT EXAM`
            : `CLASS ${classNumber} SUBJECT EXAM`,
          title: `${s.subjectName.replace(' (हिन्दी)', '')} Test`,
          description: `Dedicated Class ${classNumber} ${s.subjectName} proctored quiz (${qCount} questions).`,
          subjectKey: s.subjectKey,
          questionCount: qCount,
          durationMin: Math.max(6, qCount),
          isPremium: isPremSubject,
          isLocked: isPremSubject && !premStatus.isPremium,
          attemptedCount: (statMap[aid]?.attempts || 0) + 310,
          successRate: statMap[aid]?.avgAcc || 68.4,
        };
      });

    return successResponse(res, {
      classNumber,
      isPremiumUser: premStatus.isPremium,
      subscriptionPlan: premStatus.plan,
      coreAssessments,
      subjectAssessments,
      history,
    });
  } catch (err) {
    next(err);
  }
};

exports.startAssessment = async (req, res, next) => {
  try {
    await seedSchoolCurriculum();
    const profile = await Profile.findOne({ user: req.user.id }).select('grade').lean();
    const authClass = resolveAuthorizedClass(req, profile, req.body.classNumber);
    if (!authClass.ok) return errorResponse(res, authClass.error, authClass.status);
    const classNumber = authClass.classNumber;

    const subjectKey = String(req.body.subjectKey || 'all').toLowerCase();
    const questionCount = Math.min(25, Math.max(5, Number(req.body.questionCount) || 10));
    const assessmentId = String(req.body.assessmentId || `c${classNumber}-exam`);
    const title = String(req.body.title || `Class ${classNumber} Assessment`);

    const premStatus = await getUserPremiumStatus(req.user.id, req.user.role);
    const requiresPremium =
      Boolean(req.body.isPremium) ||
      assessmentId.includes('scholar') ||
      assessmentId.includes('olympiad');
    if (requiresPremium && !premStatus.isPremium) {
      return errorResponse(
        res,
        'ACE Premium subscription is required to start this exam assessment.',
        403
      );
    }

    const match = { classNumber, status: 'published' };
    if (!premStatus.isPremium) match.isPremium = { $ne: true };
    if (subjectKey && subjectKey !== 'all') match.subjectKey = subjectKey;
    if (Array.isArray(req.body.difficultyFilter) && req.body.difficultyFilter.length > 0) {
      match.difficulty = { $in: req.body.difficultyFilter };
    }

    let pool = await SchoolQuestion.aggregate([
      { $match: match },
      { $sample: { size: questionCount } },
      {
        $project: {
          correctAnswer: 0,
        },
      },
    ]);

    if (pool.length < 5 && match.difficulty) {
      delete match.difficulty;
      pool = await SchoolQuestion.aggregate([
        { $match: match },
        { $sample: { size: questionCount } },
        { $project: { correctAnswer: 0 } },
      ]);
    }

    return successResponse(res, {
      assessmentId,
      title,
      classNumber,
      subjectKey,
      startedAt: new Date(),
      questions: pool,
    });
  } catch (err) {
    next(err);
  }
};

exports.submitAssessment = async (req, res, next) => {
  try {
    const profile = await Profile.findOne({ user: req.user.id }).select('grade').lean();
    const authClass = resolveAuthorizedClass(req, profile, req.body.classNumber);
    if (!authClass.ok) return errorResponse(res, authClass.error, authClass.status);
    const classNumber = authClass.classNumber;
    const isAdmin = isAdminRole(req.user.role);

    const {
      assessmentId = `c${classNumber}-exam`,
      title = `Class ${classNumber} Assessment`,
      subjectKey = 'all',
      answers = [],
      durationSec = 0,
      exitReason = 'submitted',
      proctoredCamera = true,
      fullscreenEnforced = true,
    } = req.body;

    if (!Array.isArray(answers) || answers.length === 0) {
      return errorResponse(res, 'Assessment answers are required.', 400);
    }

    const qIds = answers.map((a) => a.questionId).filter(Boolean);
    const questionDocs = await SchoolQuestion.find({ _id: { $in: qIds } })
      .select('+correctAnswer')
      .lean();
    const qMap = new Map(questionDocs.map((q) => [String(q._id), q]));

    // Enforce single-class lock on submitted questions
    for (const q of questionDocs) {
      if (!isAdmin && q.classNumber !== classNumber) {
        return errorResponse(
          res,
          `Access restricted: Assessment contains Class ${q.classNumber} items outside Class ${classNumber}.`,
          403
        );
      }
    }

    const previouslySolvedRaw = await SchoolAttempt.distinct('question', {
      user: req.user.id,
      classNumber,
      isCorrect: true,
      question: { $in: qIds },
    });
    const previouslySolvedSet = new Set(previouslySolvedRaw.map((id) => String(id)));

    let correctCount = 0;
    let newlySolvedCount = 0;
    let totalCoinsEarned = 0;
    let totalXpEarned = 0;

    const reviewItems = [];
    const summaryRecords = [];
    const attemptInserts = [];

    for (const item of answers) {
      const q = qMap.get(String(item.questionId));
      if (!q) continue;
      const submitted = String(item.submittedAnswer || '').trim();
      const isCorrect =
        submitted !== '' &&
        normalizeAnswerText(submitted) === normalizeAnswerText(q.correctAnswer);

      if (isCorrect) correctCount += 1;

      const wasSolvedBefore = previouslySolvedSet.has(String(q._id));
      let rowCoins = 0;
      if (isCorrect && !wasSolvedBefore) {
        newlySolvedCount += 1;
        previouslySolvedSet.add(String(q._id));
        const tierCoin = DIFFICULTY_COIN_MAP[String(q.difficulty || 'medium').toLowerCase()] || 2;
        rowCoins = tierCoin;
        totalCoinsEarned += tierCoin;
        totalXpEarned += tierCoin * 5;
      }

      attemptInserts.push({
        user: req.user.id,
        question: q._id,
        questionCode: q.questionCode,
        classNumber: q.classNumber,
        subjectKey: q.subjectKey,
        chapter: q.chapter,
        topic: q.topic,
        difficulty: q.difficulty,
        questionType: q.questionType,
        submittedAnswer: submitted,
        isCorrect,
      });

      summaryRecords.push({
        questionId: q._id,
        problemNumber: q.problemNumber,
        submittedAnswer: submitted,
        isCorrect,
      });

      reviewItems.push({
        questionId: q._id,
        problemNumber: q.problemNumber,
        question: q.question,
        difficulty: q.difficulty,
        subjectKey: q.subjectKey,
        submittedAnswer: submitted,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        isCorrect,
        coinsEarned: rowCoins,
      });
    }

    const totalQuestions = Math.max(1, summaryRecords.length);
    const accuracy = Math.round((correctCount / totalQuestions) * 100);

    // Guarantee at least +1 ACE Coin completion reward if student scored >= 60% cleanly
    if (totalCoinsEarned === 0 && accuracy >= 60) {
      totalCoinsEarned = 1;
      totalXpEarned = Math.max(totalXpEarned, 10);
    }

    if (attemptInserts.length > 0) {
      await SchoolAttempt.insertMany(attemptInserts);
    }

    if (totalCoinsEarned > 0 || totalXpEarned > 0) {
      await grantSchoolReward(req.user.id, {
        coins: totalCoinsEarned,
        xp: totalXpEarned,
        reason: `Completed ${title} (${correctCount}/${totalQuestions} · ${accuracy}%)`,
        activityType: 'school_assessment',
      });
    }

    const doc = await getOrCreateTodayProgress(req.user.id);
    if (!doc.loginMarked) doc.loginMarked = true;
    if (newlySolvedCount > 0) {
      doc.problemsSolved = (doc.problemsSolved || 0) + newlySolvedCount;
    }
    await doc.save();

    if (correctCount > 0) {
      await recordActivity(req.user.id, 'school_assessment');
    }

    const newlyAwarded = await evaluateAndCreditDailyTasks(doc, req.user.id);

    const savedAttempt = await SchoolAssessmentAttempt.create({
      user: req.user.id,
      classNumber,
      assessmentId,
      title,
      subjectKey,
      totalQuestions,
      correctCount,
      accuracy,
      durationSec: Number(durationSec) || 0,
      coinsEarned: totalCoinsEarned,
      proctoredCamera: Boolean(proctoredCamera),
      fullscreenEnforced: Boolean(fullscreenEnforced),
      exitReason,
      answersSummary: summaryRecords,
    });

    const user = await User.findById(req.user.id)
      .select('tokenBalance xp level levelName streak')
      .lean();

    return successResponse(
      res,
      {
        attempt: savedAttempt,
        totalQuestions,
        correctCount,
        accuracy,
        coinsEarned: totalCoinsEarned,
        xpEarned: totalXpEarned,
        exitReason,
        reviewItems,
        dailyTasks: formatDailyTasksResponse(doc),
        newlyAwarded,
        balances: {
          tokenBalance: user?.tokenBalance || 0,
          xp: user?.xp || 0,
          level: user?.level || 1,
          levelName: user?.levelName || 'Beginner',
          streak: user?.streak || 1,
        },
      },
      `Assessment submitted: ${correctCount}/${totalQuestions} (${accuracy}%)`
    );
  } catch (err) {
    next(err);
  }
};

const mongoose = require('mongoose');
const SchoolQuestionList = require('../models/SchoolQuestionList');
const SchoolQuestion = require('../models/SchoolQuestion');
const SchoolAttempt = require('../models/SchoolAttempt');
const Profile = require('../models/Profile');
const User = require('../models/User');
const { grantSchoolReward } = require('../utils/schoolRewards');
const { seedSchoolCurriculum } = require('../utils/seedSchoolCurriculum');
const { successResponse, errorResponse } = require('../utils/apiResponse');
const { _shared } = require('./schoolController');

const { parseClassNumber, resolveAuthorizedClass, getUserPremiumStatus } = _shared;

// ─── MY LISTS (FAVORITE, BEST QUESTIONS & CUSTOM LISTS) ──────────────────────
async function ensureDefaultLists(userId, classNumber) {
  const defaults = [
    {
      slug: 'favorite',
      title: 'Favorite',
      iconType: 'star',
      isPrivate: true,
      isDefault: true,
    },
    {
      slug: 'best-questions',
      title: 'Best Questions',
      iconType: 'list',
      isPrivate: false,
      isDefault: true,
    },
  ];

  await Promise.all(
    defaults.map((def) =>
      SchoolQuestionList.findOneAndUpdate(
        { user: userId, classNumber, slug: def.slug },
        { $setOnInsert: { user: userId, classNumber, ...def, questions: [] } },
        { upsert: true, new: true }
      )
    )
  );
}

function summarizeListStats(listDoc, questionMap, solvedSet, premStatus) {
  const validQs = (listDoc.questions || [])
    .map((id) => questionMap.get(String(id)))
    .filter(Boolean);

  const easyTotal = validQs.filter((q) => q.difficulty === 'easy').length;
  const mediumTotal = validQs.filter((q) => q.difficulty === 'medium').length;
  const hardTotal = validQs.filter((q) => q.difficulty === 'hard').length;

  const solvedQs = validQs.filter((q) => solvedSet.has(String(q._id)));
  const easySolved = solvedQs.filter((q) => q.difficulty === 'easy').length;
  const mediumSolved = solvedQs.filter((q) => q.difficulty === 'medium').length;
  const hardSolved = solvedQs.filter((q) => q.difficulty === 'hard').length;

  const questions = validQs.map((q) => {
    const isLockedForUser = Boolean(q.isPremium && !premStatus.isPremium);
    return {
      ...q,
      isSolved: solvedSet.has(String(q._id)),
      isLockedForUser,
      ...(isLockedForUser ? { options: [] } : {}),
    };
  });

  return {
    _id: listDoc._id,
    slug: listDoc.slug,
    title: listDoc.title,
    iconType: listDoc.iconType,
    isPrivate: listDoc.isPrivate,
    isDefault: listDoc.isDefault,
    classNumber: listDoc.classNumber,
    totalCount: validQs.length,
    solvedCount: solvedQs.length,
    questionIds: validQs.map((q) => String(q._id)),
    breakdown: {
      easyTotal,
      easySolved,
      mediumTotal,
      mediumSolved,
      hardTotal,
      hardSolved,
    },
    questions,
  };
}

exports.getMyLists = async (req, res, next) => {
  try {
    await seedSchoolCurriculum();
    const profile = await Profile.findOne({ user: req.user.id }).select('grade').lean();
    const authClass = resolveAuthorizedClass(req, profile, req.query.classNumber);
    if (!authClass.ok) return errorResponse(res, authClass.error, authClass.status);
    const classNumber = authClass.classNumber;

    await ensureDefaultLists(req.user.id, classNumber);

    const [lists, questions, solvedRaw, premStatus] = await Promise.all([
      SchoolQuestionList.find({ user: req.user.id, classNumber })
        .sort({ isDefault: -1, createdAt: 1 })
        .lean(),
      SchoolQuestion.find({ classNumber, status: 'published' }).select('-correctAnswer').lean(),
      SchoolAttempt.distinct('question', {
        user: req.user.id,
        classNumber,
        isCorrect: true,
        question: { $ne: null },
      }),
      getUserPremiumStatus(req.user.id, req.user.role),
    ]);

    const qMap = new Map(questions.map((q) => [String(q._id), q]));
    const solvedSet = new Set(solvedRaw.map((id) => String(id)));

    const formatted = lists.map((l) => summarizeListStats(l, qMap, solvedSet, premStatus));

    return successResponse(res, {
      classNumber,
      isPremiumUser: premStatus.isPremium,
      lists: formatted,
    });
  } catch (err) {
    next(err);
  }
};

exports.getSingleList = async (req, res, next) => {
  try {
    await seedSchoolCurriculum();
    const profile = await Profile.findOne({ user: req.user.id }).select('grade').lean();
    const authClass = resolveAuthorizedClass(req, profile, req.query.classNumber);
    if (!authClass.ok) return errorResponse(res, authClass.error, authClass.status);
    const classNumber = authClass.classNumber;

    await ensureDefaultLists(req.user.id, classNumber);

    const key = String(req.params.listId || 'favorite').trim();
    const query = mongoose.Types.ObjectId.isValid(key)
      ? { _id: key, user: req.user.id }
      : { slug: key, user: req.user.id, classNumber };

    const listDoc = await SchoolQuestionList.findOne(query).lean();
    if (!listDoc) return errorResponse(res, 'List not found', 404);

    const [questions, solvedRaw, premStatus] = await Promise.all([
      SchoolQuestion.find({ classNumber, status: 'published' }).select('-correctAnswer').lean(),
      SchoolAttempt.distinct('question', {
        user: req.user.id,
        classNumber,
        isCorrect: true,
        question: { $ne: null },
      }),
      getUserPremiumStatus(req.user.id, req.user.role),
    ]);

    const qMap = new Map(questions.map((q) => [String(q._id), q]));
    const solvedSet = new Set(solvedRaw.map((id) => String(id)));

    return successResponse(res, summarizeListStats(listDoc, qMap, solvedSet, premStatus));
  } catch (err) {
    next(err);
  }
};

exports.createMyList = async (req, res, next) => {
  try {
    const profile = await Profile.findOne({ user: req.user.id }).select('grade').lean();
    const authClass = resolveAuthorizedClass(req, profile, req.body.classNumber);
    if (!authClass.ok) return errorResponse(res, authClass.error, authClass.status);
    const classNumber = authClass.classNumber;

    const title = String(req.body.title || '').trim();
    if (title.length < 2) return errorResponse(res, 'List title must be at least 2 characters.', 400);

    const baseSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom';
    const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

    const created = await SchoolQuestionList.create({
      user: req.user.id,
      classNumber,
      slug,
      title,
      iconType: req.body.iconType || 'bookmark',
      isPrivate: req.body.isPrivate !== false,
      isDefault: false,
      questions: [],
    });

    return successResponse(res, created, `Created list "${title}"!`, 201);
  } catch (err) {
    next(err);
  }
};

exports.toggleQuestionInList = async (req, res, next) => {
  try {
    const profile = await Profile.findOne({ user: req.user.id }).select('grade').lean();
    const studentClass = parseClassNumber(profile?.grade);
    const { questionId } = req.body;
    if (!questionId) return errorResponse(res, 'questionId is required', 400);

    const qDoc = await SchoolQuestion.findById(questionId).select('classNumber').lean();
    if (!qDoc) return errorResponse(res, 'Question not found', 404);
    if (req.user.role !== 'admin' && qDoc.classNumber !== studentClass) {
      return errorResponse(res, 'Cannot save questions outside your enrolled class.', 403);
    }

    await ensureDefaultLists(req.user.id, studentClass);

    const key = String(req.params.listId || 'favorite').trim();
    const query = mongoose.Types.ObjectId.isValid(key)
      ? { _id: key, user: req.user.id }
      : { slug: key, user: req.user.id, classNumber: studentClass };

    const listDoc = await SchoolQuestionList.findOne(query);
    if (!listDoc) return errorResponse(res, 'List not found', 404);

    const idx = listDoc.questions.findIndex((id) => String(id) === String(questionId));
    let added = false;
    if (idx >= 0) {
      listDoc.questions.splice(idx, 1);
    } else {
      listDoc.questions.push(questionId);
      added = true;
    }
    await listDoc.save();

    return successResponse(
      res,
      {
        listId: listDoc._id,
        slug: listDoc.slug,
        title: listDoc.title,
        added,
        questionCount: listDoc.questions.length,
      },
      added ? `Saved to ${listDoc.title}!` : `Removed from ${listDoc.title}`
    );
  } catch (err) {
    next(err);
  }
};

exports.deleteMyList = async (req, res, next) => {
  try {
    const listDoc = await SchoolQuestionList.findOne({
      _id: req.params.listId,
      user: req.user.id,
    });
    if (!listDoc) return errorResponse(res, 'List not found', 404);
    if (listDoc.isDefault) {
      return errorResponse(res, 'Default Favorite and Best Questions lists cannot be deleted.', 400);
    }
    await listDoc.deleteOne();
    return successResponse(res, { deleted: true }, 'List deleted');
  } catch (err) {
    next(err);
  }
};

// ─── ACE PREMIUM SUBSCRIPTION & STUDY CHEATSHEETS ────────────────────────────
const PREMIUM_PLANS = [
  {
    id: 'monthly',
    name: 'Monthly',
    priceInr: 199,
    billingLabel: '₹199 billed monthly',
    coinCostOption: 200,
    badge: '',
    description: 'Essential monthly unlock for exams & class preparation.',
    benefits: [
      'Unlock all Class Locked Premium Questions (#65–100)',
      'Unlock Proctored Premium Scholar & Olympiad Exams',
      'Access Class Quick-Revision Study Cheatsheets',
      'Download & copy high-yield NCERT key notes',
    ],
  },
  {
    id: 'yearly',
    name: 'Yearly',
    priceInr: 99,
    billedTotalInr: 1188,
    billingLabel: '₹1,188 billed annually · Save 50%',
    coinCostOption: 1000,
    badge: 'Best Value',
    description: 'Complete all-year scholar companion for Classes 3–10.',
    benefits: [
      'Everything in Monthly Plan unlocked for 12 months',
      'Full All-Subject Printable Formula & Grammar Cheatsheet Vault',
      '+200 Instant Welcome ACE Coins credited to your wallet',
      '2x Bonus Exam Multiplier + Scholar Badge on Discuss & Profile',
    ],
  },
];

exports.getSubscriptionPlans = async (req, res, next) => {
  try {
    const [premStatus, userDoc, profile] = await Promise.all([
      getUserPremiumStatus(req.user.id, req.user.role),
      User.findById(req.user.id).select('tokenBalance').lean(),
      Profile.findOne({ user: req.user.id }).select('grade').lean(),
    ]);

    return successResponse(res, {
      classNumber: parseClassNumber(profile?.grade),
      subscription: premStatus,
      tokenBalance: userDoc?.tokenBalance || 0,
      plans: PREMIUM_PLANS,
    });
  } catch (err) {
    next(err);
  }
};

exports.subscribePlan = async (req, res, next) => {
  try {
    const plan = String(req.body.plan || '').toLowerCase();
    const paymentMethod = String(req.body.paymentMethod || 'instant');
    if (!['monthly', 'yearly'].includes(plan)) {
      return errorResponse(res, 'Select either monthly or yearly subscription plan.', 400);
    }

    const userDoc = await User.findById(req.user.id).select('tokenBalance subscription');
    if (!userDoc) return errorResponse(res, 'User not found', 404);

    if (paymentMethod === 'coins') {
      const cost = plan === 'yearly' ? 1000 : 200;
      if ((userDoc.tokenBalance || 0) < cost) {
        return errorResponse(
          res,
          `You need ${cost} ACE Coins to activate ${plan} via Coins (current: ${userDoc.tokenBalance || 0}).`,
          400
        );
      }
      userDoc.tokenBalance -= cost;
    }

    const now = new Date();
    const days = plan === 'yearly' ? 365 : 30;
    const expiresAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    userDoc.subscription = {
      plan,
      status: 'active',
      startedAt: now,
      expiresAt,
    };
    await userDoc.save();

    if (plan === 'yearly') {
      await grantSchoolReward(req.user.id, {
        coins: 200,
        xp: 150,
        reason: 'ACE Premium Yearly Scholar Activation Bonus',
        activityType: 'premium_yearly_bonus',
      });
    } else {
      await grantSchoolReward(req.user.id, {
        coins: 25,
        xp: 50,
        reason: 'ACE Premium Monthly Activation Bonus',
        activityType: 'premium_monthly_bonus',
      });
    }

    const updatedUser = await User.findById(req.user.id).select('tokenBalance subscription').lean();

    return successResponse(
      res,
      {
        subscription: {
          isPremium: true,
          ...updatedUser.subscription,
        },
        tokenBalance: updatedUser.tokenBalance,
      },
      `ACE ${plan === 'yearly' ? 'Yearly Scholar' : 'Monthly'} Premium activated!`
    );
  } catch (err) {
    next(err);
  }
};

exports.cancelSubscription = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user.id, {
      subscription: {
        plan: 'free',
        status: 'cancelled',
        startedAt: null,
        expiresAt: null,
      },
    });

    return successResponse(
      res,
      { subscription: { isPremium: false, plan: 'free', status: 'cancelled' } },
      'Premium subscription cancelled.'
    );
  } catch (err) {
    next(err);
  }
};

function buildClassCheatsheets(classNumber, plan) {
  const isYearly = plan === 'yearly';
  const baseMaths =
    classNumber <= 5
      ? [
          {
            label: 'BODMAS Rule',
            formula: 'Brackets → Orders → Division → Multiplication → Addition → Subtraction',
            tip: 'Always solve inside brackets ( ) before multiplying or adding.',
          },
          {
            label: 'Perimeter & Area',
            formula: 'Square P = 4×s, A = s×s | Rectangle P = 2×(L+B), A = L×B',
            tip: 'Perimeter is boundary length (cm/m); Area is inside space (sq. cm).',
          },
          {
            label: 'Fractions & Time',
            formula: '1 Hour = 60 min · 1 km = 1000 m · 1 kg = 1000 g · ₹1 = 100 paise',
            tip: 'To add unlike fractions, first find common LCM of denominators.',
          },
        ]
      : classNumber <= 8
      ? [
          {
            label: 'Algebraic Identities',
            formula: '(a+b)² = a²+2ab+b² | (a-b)² = a²-2ab+b² | a²-b² = (a-b)(a+b)',
            tip: 'Used directly in Class 7–8 factorisation & simplification.',
          },
          {
            label: 'Profit, Loss & SI',
            formula: 'SI = (P × R × T) / 100 | Profit% = (Profit / CP) × 100',
            tip: 'Always calculate Profit% or Loss% over Cost Price (CP).',
          },
          {
            label: 'Mensuration & Exponents',
            formula: 'aᵐ × aⁿ = aᵐ⁺ⁿ | Triangle Area = ½ × base × height',
            tip: 'Angle sum of any triangle is 180°; quadrilateral is 360°.',
          },
        ]
      : [
          {
            label: 'Quadratic & AP Formulas',
            formula: 'x = [-b ± √(b²-4ac)] / 2a | aₙ = a + (n-1)d | Sₙ = n/2 [2a+(n-1)d]',
            tip: 'Discriminant D = b² - 4ac > 0 gives two distinct real roots.',
          },
          {
            label: 'Trigonometry & Coordinate',
            formula: 'sin²θ + cos²θ = 1 | Distance = √[(x₂-x₁)² + (y₂-y₁)²]',
            tip: 'sin 30° = ½, cos 60° = ½, tan 45° = 1.',
          },
          {
            label: 'Surface Areas & Heron’s Formula',
            formula: 'Area = √[s(s-a)(s-b)(s-c)] | Cone CSA = πrl | Sphere SA = 4πr²',
            tip: 'Semi-perimeter s = (a+b+c)/2.',
          },
        ];

  const baseScience =
    classNumber <= 5
      ? [
          {
            label: 'Photosynthesis & Plants',
            formula: 'Sunlight + Water + CO₂ + Chlorophyll → Food (Glucose) + O₂',
            tip: 'Stomata on leaf undersides allow air exchange.',
          },
          {
            label: 'Food Nutrients & Vitamins',
            formula: 'Vit A: Eyes | Vit C: Immunity/Gums | Vit D: Bones | Iron: Blood',
            tip: 'Balanced diet includes Carbs, Proteins, Fats, Vitamins & Minerals.',
          },
        ]
      : classNumber <= 8
      ? [
          {
            label: 'Force, Pressure & Motion',
            formula: 'Speed = Distance / Time | Pressure = Force / Area (Pascal, N/m²)',
            tip: 'Sharp knives cut faster because smaller area increases pressure.',
          },
          {
            label: 'Acids, Bases & Cell Biology',
            formula: 'Acid: Blue litmus → Red (pH < 7) | Base: Red → Blue (pH > 7)',
            tip: 'Mitochondria = Powerhouse of Cell; Chloroplast is in plant cells only.',
          },
        ]
      : [
          {
            label: 'Physics Core Laws (Motion, Light, Electricity)',
            formula: 'F = ma | 1/f = 1/v + 1/u (Mirror) | V = IR | P = VI = I²R',
            tip: 'Series R_eq = R₁+R₂; Parallel 1/R_eq = 1/R₁ + 1/R₂.',
          },
          {
            label: 'Chemistry Equations & Life Processes',
            formula: 'Acid + Base → Salt + H₂O | Anaerobic: Glucose → Lactic Acid + Energy',
            tip: 'Covalent bonds form by sharing electron pairs; Alkanes = CₙH₂ₙ₊₂.',
          },
        ];

  const sheets = [
    {
      id: `c${classNumber}-maths-sheet`,
      subject: 'Mathematics',
      title: `Class ${classNumber} Maths Formula & Shortcuts Sheet`,
      summary: `Essential formulas, identities & exam shortcuts tailored for Class ${classNumber} NCERT.`,
      items: baseMaths,
    },
    {
      id: `c${classNumber}-science-sheet`,
      subject: classNumber <= 5 ? 'EVS & Science' : 'Science',
      title: `Class ${classNumber} ${classNumber <= 5 ? 'EVS' : 'Science'} Laws & Diagrams Sheet`,
      summary: `Key scientific equations, biological tables & definitions for fast revision.`,
      items: baseScience,
    },
    {
      id: `c${classNumber}-english-hindi-sheet`,
      subject: 'English & Hindi',
      title: `Class ${classNumber} Grammar, Tenses & Vyakaran Sheet`,
      summary: `12-Tense verb matrix, Active/Passive Voice rules, Sandhi & Samas quick guide.`,
      items: [
        {
          label: 'Tenses Matrix',
          formula: 'Simple Present (V₁/s) · Past (V₂) · Continuous (is/am/are + V-ing) · Perfect (has/have + V₃)',
          tip: 'Match singular subjects ("The quality of apples") with singular verbs ("was").',
        },
        {
          label: 'हिन्दी व्याकरण सार',
          formula: 'संज्ञा (नाम) · सर्वनाम (स्थान पर) · विशेषण (गुण) · उपसर्ग (आगे) · प्रत्यय (पीछे)',
          tip: 'दो शब्दों के मेल से विकार को संधि कहते हैं; वाक्य के दो मुख्य भेद सरल और संयुक्त हैं।',
        },
      ],
    },
  ];

  if (isYearly) {
    sheets.push({
      id: `c${classNumber}-yearly-vault`,
      subject: 'Yearly Scholar Exclusive',
      title: `Class ${classNumber} Olympiad & GK + Exam Last-Day Sheet`,
      summary: `Printable master sheet unlocked exclusively for Yearly Scholar subscribers.`,
      items: [
        {
          label: 'Last-Minute Exam Checklist',
          formula: 'Read Units (cm/m) → Check Signs (+/-) → Estimate Magnitude → Verify Boundary Cases',
          tip: 'Over 40% of lost marks in CBSE exams come from skipped unit conversions.',
        },
        {
          label: 'India & Constitution Quick Facts',
          formula: 'Fundamental Rights: Articles 12–35 | RBI: Central Bank | Preamble: Sovereign Socialist Secular Democratic Republic',
          tip: 'Essential for Social Science & GK rapid-fire assessment questions.',
        },
      ],
    });
  }

  return sheets;
}

exports.getClassCheatsheets = async (req, res, next) => {
  try {
    const profile = await Profile.findOne({ user: req.user.id }).select('grade').lean();
    const authClass = resolveAuthorizedClass(req, profile, req.query.classNumber);
    if (!authClass.ok) return errorResponse(res, authClass.error, authClass.status);
    const classNumber = authClass.classNumber;

    const premStatus = await getUserPremiumStatus(req.user.id, req.user.role);
    if (!premStatus.isPremium) {
      return successResponse(res, {
        classNumber,
        isLocked: true,
        subscription: premStatus,
        previewTitles: [
          `Class ${classNumber} Maths Formula & Shortcuts Sheet`,
          `Class ${classNumber} Science Laws & Key Concepts`,
          `Class ${classNumber} English & Hindi Vyakaran Summary`,
          `Class ${classNumber} Olympiad & Exam Last-Day Sheet`,
        ],
        cheatsheets: [],
      });
    }

    return successResponse(res, {
      classNumber,
      isLocked: false,
      subscription: premStatus,
      cheatsheets: buildClassCheatsheets(classNumber, premStatus.plan),
    });
  } catch (err) {
    next(err);
  }
};

const CurriculumCatalog = require('../models/CurriculumCatalog');
const SchoolQuestion = require('../models/SchoolQuestion');
const SchoolActivityConfig = require('../models/SchoolActivityConfig');
const { _shared } = require('./schoolController');
const { recordAuditLog } = require('../utils/auditLogger');
const { triggerAutomaticNotificationEvent } = require('../utils/announcementDispatcher');
const { parseClassNumber } = require('../utils/schoolClass');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/apiResponse');

const escapeRegex = (str) => String(str || '').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const VALID_STATUSES = ['draft', 'reviewed', 'published', 'archived'];

// ─── CURRICULUM (CLASSES 3–10, SUBJECTS, CHAPTERS & MATERIALS) ───────────────

// GET /api/admin/content/curriculum
exports.getAdminCurriculum = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.classNumber) filter.classNumber = parseClassNumber(req.query.classNumber);
    if (req.query.subjectKey) filter.subjectKey = String(req.query.subjectKey).trim().toLowerCase();
    if (req.query.status) filter.status = String(req.query.status).trim();

    const subjects = await CurriculumCatalog.find(filter)
      .sort({ classNumber: 1, isOptional: 1, subjectName: 1 })
      .lean();

    const counts = await SchoolQuestion.aggregate([
      {
        $group: {
          _id: { classNumber: '$classNumber', subjectKey: '$subjectKey', status: '$status' },
          count: { $sum: 1 },
        },
      },
    ]);

    const countMap = {};
    counts.forEach((c) => {
      const k = `${c._id.classNumber}::${c._id.subjectKey}`;
      if (!countMap[k]) countMap[k] = { published: 0, draft: 0, reviewed: 0, archived: 0, total: 0 };
      countMap[k][c._id.status] = (countMap[k][c._id.status] || 0) + c.count;
      countMap[k].total += c.count;
    });

    const enriched = subjects.map((s) => ({
      ...s,
      questionStats: countMap[`${s.classNumber}::${s.subjectKey}`] || {
        published: 0,
        draft: 0,
        reviewed: 0,
        archived: 0,
        total: 0,
      },
    }));

    return successResponse(res, enriched);
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/content/curriculum
exports.createCurriculumSubject = async (req, res, next) => {
  try {
    const classNumber = parseClassNumber(req.body.classNumber);
    const subjectName = String(req.body.subjectName || '').trim();
    const subjectKey = String(req.body.subjectKey || subjectName)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_');

    if (!subjectName || !subjectKey || classNumber < 3 || classNumber > 10) {
      return errorResponse(res, 'Valid classNumber (3-10) and subjectName are required', 400);
    }

    const doc = await CurriculumCatalog.create({
      board: String(req.body.board || 'CBSE').trim(),
      curriculumVersion: String(req.body.curriculumVersion || '2026.1-NCERT').trim(),
      classNumber,
      subjectKey,
      subjectName,
      iconKey: String(req.body.iconKey || 'book').trim(),
      isOptional: Boolean(req.body.isOptional),
      chapters: Array.isArray(req.body.chapters) ? req.body.chapters : [],
      status: VALID_STATUSES.includes(req.body.status) ? req.body.status : 'published',
    });

    await recordAuditLog({
      req,
      action: 'content_subject_create',
      targetType: 'curriculum',
      targetId: doc._id,
      summary: `Created subject "${doc.subjectName}" for Class ${doc.classNumber}`,
    });

    return successResponse(res, doc, 'Subject created', 201);
  } catch (err) {
    next(err);
  }
};

// PUT /api/admin/content/curriculum/:id
exports.updateCurriculumSubject = async (req, res, next) => {
  try {
    const doc = await CurriculumCatalog.findById(req.params.id);
    if (!doc) return errorResponse(res, 'Subject not found', 404);

    const { subjectName, iconKey, isOptional, status, chapters } = req.body;
    if (subjectName !== undefined) doc.subjectName = String(subjectName).trim();
    if (iconKey !== undefined) doc.iconKey = String(iconKey).trim();
    if (isOptional !== undefined) doc.isOptional = Boolean(isOptional);
    if (status !== undefined && VALID_STATUSES.includes(status)) doc.status = status;
    if (Array.isArray(chapters)) doc.chapters = chapters;

    await doc.save();

    await recordAuditLog({
      req,
      action: 'content_subject_update',
      targetType: 'curriculum',
      targetId: doc._id,
      summary: `Updated subject "${doc.subjectName}" (Class ${doc.classNumber}) [${doc.status}]`,
    });

    return successResponse(res, doc, 'Subject updated');
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/content/curriculum/:id/chapters
exports.upsertCurriculumChapter = async (req, res, next) => {
  try {
    const doc = await CurriculumCatalog.findById(req.params.id);
    if (!doc) return errorResponse(res, 'Subject not found', 404);

    const { chapterNo, title, description = '', topics = [], learningObjectives = [], difficultyRange = 'easy-hard', isActive = true, isArchived = false, materials } = req.body;
    if (!title || !String(title).trim()) {
      return errorResponse(res, 'Chapter title is required', 400);
    }

    const num = Number(chapterNo) || doc.chapters.length + 1;
    const idx = doc.chapters.findIndex((c) => c.chapterNo === num);

    const cleanChapter = {
      chapterNo: num,
      title: String(title).trim(),
      description: String(description || '').trim(),
      topics: Array.isArray(topics)
        ? topics.map((t) => String(t).trim()).filter(Boolean)
        : String(topics || '').split(',').map((t) => t.trim()).filter(Boolean),
      learningObjectives: Array.isArray(learningObjectives) ? learningObjectives : [],
      difficultyRange,
      isActive: Boolean(isActive),
      isArchived: Boolean(isArchived),
      materials: Array.isArray(materials)
        ? materials
        : idx >= 0 && Array.isArray(doc.chapters[idx].materials)
        ? doc.chapters[idx].materials
        : [],
    };

    if (idx >= 0) doc.chapters[idx] = cleanChapter;
    else doc.chapters.push(cleanChapter);

    doc.chapters.sort((a, b) => a.chapterNo - b.chapterNo);
    await doc.save();

    await recordAuditLog({
      req,
      action: 'content_chapter_upsert',
      targetType: 'curriculum',
      targetId: doc._id,
      summary: `${idx >= 0 ? 'Updated' : 'Added'} Chapter ${num} "${cleanChapter.title}" in Class ${doc.classNumber} ${doc.subjectName}`,
    });

    return successResponse(res, doc, 'Chapter saved');
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/content/curriculum/:id/chapters/:chapterNo/materials
exports.addChapterMaterial = async (req, res, next) => {
  try {
    const doc = await CurriculumCatalog.findById(req.params.id);
    if (!doc) return errorResponse(res, 'Subject not found', 404);

    const chNo = Number(req.params.chapterNo);
    const chIdx = doc.chapters.findIndex((c) => c.chapterNo === chNo);
    if (chIdx < 0) return errorResponse(res, 'Chapter not found', 404);

    const { title, kind = 'note', url = '', summary = '', body = '', isPublished = true } = req.body;
    if (!title || !String(title).trim()) {
      return errorResponse(res, 'Material title is required', 400);
    }

    if (!Array.isArray(doc.chapters[chIdx].materials)) {
      doc.chapters[chIdx].materials = [];
    }

    doc.chapters[chIdx].materials.push({
      title: String(title).trim(),
      kind: ['note', 'cheatsheet', 'pdf', 'video_link'].includes(kind) ? kind : 'note',
      url: String(url || '').trim(),
      summary: String(summary || '').trim(),
      body: String(body || '').trim(),
      isPublished: Boolean(isPublished),
      order: doc.chapters[chIdx].materials.length + 1,
    });

    await doc.save();

    await recordAuditLog({
      req,
      action: 'content_material_create',
      targetType: 'curriculum',
      targetId: doc._id,
      summary: `Added learning material "${title}" to Class ${doc.classNumber} ${doc.subjectName} Ch.${chNo}`,
    });

    if (Boolean(req.body.notifyStudents) && Boolean(isPublished)) {
      triggerAutomaticNotificationEvent({
        req,
        adminId: req.user.id,
        title: `New Class ${doc.classNumber} Study Material!`,
        message: `"${String(title).trim()}" is now live in ${doc.subjectName} (Chapter ${chNo}). Open ACE to start studying!`,
        category: 'learning_content',
        targetAudience: 'classes',
        targetClasses: [doc.classNumber],
        deepLink: '/dashboard/school-practice',
        sendPush: true,
        dedupKey: `mat_${doc._id}_${chNo}`,
      }).catch(() => {});
    }

    return successResponse(res, doc, 'Learning material added', 201);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/admin/content/curriculum/:id/chapters/:chapterNo/materials/:materialId
exports.deleteChapterMaterial = async (req, res, next) => {
  try {
    const doc = await CurriculumCatalog.findById(req.params.id);
    if (!doc) return errorResponse(res, 'Subject not found', 404);

    const chNo = Number(req.params.chapterNo);
    const ch = doc.chapters.find((c) => c.chapterNo === chNo);
    if (!ch) return errorResponse(res, 'Chapter not found', 404);

    ch.materials = (ch.materials || []).filter((m) => String(m._id) !== String(req.params.materialId));
    await doc.save();

    await recordAuditLog({
      req,
      action: 'content_material_delete',
      targetType: 'curriculum',
      targetId: doc._id,
      summary: `Removed material ${req.params.materialId} from Class ${doc.classNumber} ${doc.subjectName}`,
    });

    return successResponse(res, doc, 'Material deleted');
  } catch (err) {
    next(err);
  }
};

// ─── QUESTIONS / MCQS / QUIZZES CRUD ────────────────────────────────────────

// GET /api/admin/content/questions
exports.getAdminQuestions = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.classNumber) filter.classNumber = parseClassNumber(req.query.classNumber);
    if (req.query.subjectKey && req.query.subjectKey !== 'all') {
      filter.subjectKey = String(req.query.subjectKey).trim().toLowerCase();
    }
    if (req.query.status && req.query.status !== 'all') {
      filter.status = String(req.query.status).trim();
    }
    if (req.query.difficulty && req.query.difficulty !== 'all') {
      filter.difficulty = String(req.query.difficulty).trim();
    }
    if (req.query.search && String(req.query.search).trim()) {
      const rx = new RegExp(escapeRegex(req.query.search), 'i');
      filter.$or = [{ question: rx }, { topic: rx }, { chapter: rx }, { questionCode: rx }];
    }

    const [questions, total] = await Promise.all([
      SchoolQuestion.find(filter)
        .select('+correctAnswer')
        .sort({ createdAt: -1, problemNumber: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      SchoolQuestion.countDocuments(filter),
    ]);

    return paginatedResponse(res, questions, total, page, limit);
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/content/questions
exports.createAdminQuestion = async (req, res, next) => {
  try {
    const classNumber = parseClassNumber(req.body.classNumber || 3);
    const subjectKey = String(req.body.subjectKey || 'maths').trim().toLowerCase();
    const status = VALID_STATUSES.includes(req.body.status) ? req.body.status : 'published';

    const maxDoc = await SchoolQuestion.findOne({ classNumber })
      .sort({ problemNumber: -1 })
      .select('problemNumber')
      .lean();
    const nextNum = (maxDoc?.problemNumber || 100) + 1;

    const created = await SchoolQuestion.create({
      questionCode: req.body.questionCode || `CMS-C${classNumber}-${Date.now()}`,
      problemNumber: Number(req.body.problemNumber) || nextNum,
      classNumber,
      board: String(req.body.board || 'CBSE').trim(),
      subjectKey,
      chapter: String(req.body.chapter || 'General Practice').trim(),
      topic: String(req.body.topic || 'Core Concept').trim(),
      difficulty: ['easy', 'medium', 'hard'].includes(req.body.difficulty) ? req.body.difficulty : 'medium',
      questionType: req.body.questionType || 'mcq',
      question: String(req.body.question || '').trim(),
      options: Array.isArray(req.body.options) ? req.body.options : [],
      correctAnswer: req.body.correctAnswer,
      explanation: String(req.body.explanation || '').trim(),
      marks: Math.max(1, Number(req.body.marks) || 1),
      isPremium: Boolean(req.body.isPremium),
      status,
      updatedBy: req.user.id,
    });

    await recordAuditLog({
      req,
      action: 'content_question_create',
      targetType: 'question',
      targetId: created._id,
      summary: `Created Class ${classNumber} ${subjectKey} question (${created.questionCode})`,
    });

    if (Boolean(req.body.notifyStudents) && created.status === 'published') {
      triggerAutomaticNotificationEvent({
        req,
        adminId: req.user.id,
        title: `New Class ${classNumber} Practice Problem Added!`,
        message: `New ${subjectKey.toUpperCase()} question in "${created.topic}" is ready to solve and earn ACE Coins.`,
        category: 'learning_content',
        targetAudience: 'classes',
        targetClasses: [classNumber],
        deepLink: '/dashboard/school-practice',
        sendPush: true,
        dedupKey: `q_${classNumber}_${subjectKey}`,
      }).catch(() => {});
    }

    return successResponse(res, created, 'Question created', 201);
  } catch (err) {
    next(err);
  }
};

// PUT /api/admin/content/questions/:id
exports.updateAdminQuestion = async (req, res, next) => {
  try {
    const allowed = [
      'classNumber',
      'subjectKey',
      'chapter',
      'topic',
      'difficulty',
      'questionType',
      'question',
      'options',
      'correctAnswer',
      'explanation',
      'marks',
      'isPremium',
      'status',
    ];
    const updates = { updatedBy: req.user.id };
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });
    if (updates.classNumber !== undefined) updates.classNumber = parseClassNumber(updates.classNumber);
    if (updates.subjectKey !== undefined) updates.subjectKey = String(updates.subjectKey).trim().toLowerCase();

    const updated = await SchoolQuestion.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).select('+correctAnswer');

    if (!updated) return errorResponse(res, 'Question not found', 404);

    await recordAuditLog({
      req,
      action: 'content_question_update',
      targetType: 'question',
      targetId: updated._id,
      summary: `Updated question ${updated.questionCode} (${updated.status})`,
    });

    return successResponse(res, updated, 'Question updated');
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/content/questions/:id/status
exports.updateAdminQuestionStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!VALID_STATUSES.includes(status)) {
      return errorResponse(res, 'Invalid publication status', 400);
    }

    const updated = await SchoolQuestion.findByIdAndUpdate(
      req.params.id,
      { status, updatedBy: req.user.id },
      { new: true }
    );
    if (!updated) return errorResponse(res, 'Question not found', 404);

    await recordAuditLog({
      req,
      action: 'content_question_status',
      targetType: 'question',
      targetId: updated._id,
      summary: `Changed status of question ${updated.questionCode} to ${status}`,
    });

    return successResponse(res, updated, `Question marked as ${status}`);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/admin/content/questions/:id
exports.deleteAdminQuestion = async (req, res, next) => {
  try {
    const deleted = await SchoolQuestion.findByIdAndDelete(req.params.id);
    if (!deleted) return errorResponse(res, 'Question not found', 404);

    await recordAuditLog({
      req,
      action: 'content_question_delete',
      targetType: 'question',
      targetId: req.params.id,
      summary: `Permanently deleted question ${deleted.questionCode}`,
    });

    return successResponse(res, null, 'Question deleted');
  } catch (err) {
    next(err);
  }
};

// ─── DAILY TASKS, GAMES, ACTIVITIES & LEARNING MATERIALS ────────────────────

// GET /api/admin/content/activities
exports.getAdminActivities = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.kind && req.query.kind !== 'all') filter.kind = String(req.query.kind).trim();
    if (req.query.status && req.query.status !== 'all') filter.status = String(req.query.status).trim();
    const list = await SchoolActivityConfig.find(filter).sort({ kind: 1, order: 1, createdAt: -1 }).lean();
    return successResponse(res, list);
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/content/activities
exports.createAdminActivity = async (req, res, next) => {
  try {
    const {
      kind = 'activity',
      title,
      description = '',
      subjectKey = 'all',
      classNumbers = [3, 4, 5, 6, 7, 8, 9, 10],
      rewardCoins = 10,
      rewardXp = 20,
      target = 1,
      metric = 'custom',
      config = {},
      status = 'published',
      order = 10,
    } = req.body;

    if (!title || !String(title).trim()) {
      return errorResponse(res, 'Title is required', 400);
    }

    const cleanClasses = Array.isArray(classNumbers)
      ? classNumbers.map((n) => parseClassNumber(n)).filter((n) => n >= 3 && n <= 10)
      : [3, 4, 5, 6, 7, 8, 9, 10];

    const key =
      req.body.key ||
      `${kind}_${String(title)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .slice(0, 32)}_${Date.now().toString(36)}`;

    const doc = await SchoolActivityConfig.create({
      key,
      kind,
      title: String(title).trim(),
      description: String(description || '').trim(),
      subjectKey: String(subjectKey || 'all').trim().toLowerCase(),
      classNumbers: cleanClasses.length > 0 ? cleanClasses : [3, 4, 5, 6, 7, 8, 9, 10],
      rewardCoins: Math.max(0, Number(rewardCoins) || 0),
      rewardXp: Math.max(0, Number(rewardXp) || 0),
      target: Math.max(1, Number(target) || 1),
      metric: String(metric || 'custom').trim(),
      config,
      order: Number(order) || 10,
      status: ['draft', 'published', 'archived'].includes(status) ? status : 'published',
      createdBy: req.user.id,
      updatedBy: req.user.id,
    });

    _shared.invalidateActivityConfigCache();

    await recordAuditLog({
      req,
      action: 'content_activity_create',
      targetType: 'activity',
      targetId: doc._id,
      summary: `Created ${doc.kind} "${doc.title}" (${doc.status})`,
    });

    if (Boolean(req.body.notifyStudents) && doc.status === 'published') {
      const cat = doc.kind === 'game' ? 'new_game' : 'learning_content';
      triggerAutomaticNotificationEvent({
        req,
        adminId: req.user.id,
        title: doc.kind === 'game' ? `New Educational Game: ${doc.title}` : `New Activity: ${doc.title}`,
        message: doc.description || `Open ACE to play ${doc.title} and earn +${doc.rewardCoins} ACE Coins!`,
        category: cat,
        targetAudience: 'classes',
        targetClasses: doc.classNumbers,
        deepLink: '/dashboard/school-practice',
        sendPush: true,
        dedupKey: `act_${doc.key}`,
      }).catch(() => {});
    }

    return successResponse(res, doc, 'Activity created', 201);
  } catch (err) {
    next(err);
  }
};

// PUT /api/admin/content/activities/:id
exports.updateAdminActivity = async (req, res, next) => {
  try {
    const allowed = ['title', 'description', 'subjectKey', 'classNumbers', 'rewardCoins', 'rewardXp', 'target', 'metric', 'config', 'order', 'status'];
    const updates = { updatedBy: req.user.id };
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });
    if (Array.isArray(updates.classNumbers)) {
      updates.classNumbers = updates.classNumbers.map((n) => parseClassNumber(n)).filter((n) => n >= 3 && n <= 10);
    }

    const updated = await SchoolActivityConfig.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!updated) return errorResponse(res, 'Activity config not found', 404);

    _shared.invalidateActivityConfigCache();

    await recordAuditLog({
      req,
      action: 'content_activity_update',
      targetType: 'activity',
      targetId: updated._id,
      summary: `Updated ${updated.kind} "${updated.title}" (${updated.status})`,
      changes: updates,
    });

    return successResponse(res, updated, 'Activity updated');
  } catch (err) {
    next(err);
  }
};

// DELETE /api/admin/content/activities/:id
exports.deleteAdminActivity = async (req, res, next) => {
  try {
    const deleted = await SchoolActivityConfig.findByIdAndDelete(req.params.id);
    if (!deleted) return errorResponse(res, 'Activity not found', 404);

    _shared.invalidateActivityConfigCache();

    await recordAuditLog({
      req,
      action: 'content_activity_delete',
      targetType: 'activity',
      targetId: req.params.id,
      summary: `Deleted ${deleted.kind} "${deleted.title}"`,
    });

    return successResponse(res, null, 'Activity deleted');
  } catch (err) {
    next(err);
  }
};

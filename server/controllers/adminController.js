const mongoose = require('mongoose');
const User = require('../models/User');
const Profile = require('../models/Profile');
const Streak = require('../models/Streak');
const Project = require('../models/Project');
const Certificate = require('../models/Certificate');
const Achievement = require('../models/Achievement');
const StoreProduct = require('../models/StoreProduct');
const StoreOrder = require('../models/StoreOrder');
const RewardRule = require('../models/RewardRule');
const TokenTransaction = require('../models/TokenTransaction');
const SchoolQuestion = require('../models/SchoolQuestion');
const SchoolAttempt = require('../models/SchoolAttempt');
const SchoolAssessmentAttempt = require('../models/SchoolAssessmentAttempt');
const SchoolDailyProgress = require('../models/SchoolDailyProgress');
const AuditLog = require('../models/AuditLog');
const { recordAuditLog } = require('../utils/auditLogger');
const { createNotification } = require('../utils/notificationService');
const { parseClassNumber } = require('../utils/schoolClass');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/apiResponse');

const escapeRegex = (str) => String(str || '').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getOptionalModel = (name) => {
  try {
    return mongoose.model(name);
  } catch {
    return null;
  }
};

async function deactivateUserDeviceTokens(userId, reason = 'account_restricted') {
  const DeviceToken = getOptionalModel('DeviceToken');
  if (DeviceToken) {
    await DeviceToken.updateMany(
      { user: userId, isActive: true },
      { $set: { isActive: false, invalidReason: reason } }
    );
  }
}

// ─── GET /api/admin/overview ────────────────────────────────────────────────
exports.getOverview = async (req, res, next) => {
  try {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const Announcement = getOptionalModel('Announcement');

    const [
      totalUsers,
      totalStudents,
      activeStudents,
      blockedStudents,
      deletedStudents,
      newRegistrations7d,
      dailyActiveUsers,
      totalProjects,
      totalCertificates,
      totalAchievements,
      totalOrders,
      totalProducts,
      totalQuizzesCompleted,
      totalSchoolAttempts,
      totalQuestionsCount,
      coinsAgg,
      totalAnnouncementsPublished,
      schoolGradeAgg,
      collegeCount,
      regTrendAgg,
      activityTrendAgg,
      recentUsers,
      recentActivity,
    ] = await Promise.all([
      User.countDocuments({ isDeleted: { $ne: true } }),
      User.countDocuments({ role: 'student', isDeleted: { $ne: true } }),
      User.countDocuments({ role: 'student', isActive: true, isBlocked: { $ne: true }, isDeleted: { $ne: true } }),
      User.countDocuments({ role: 'student', isBlocked: true, isDeleted: { $ne: true } }),
      User.countDocuments({ role: 'student', isDeleted: true }),
      User.countDocuments({ role: 'student', isDeleted: { $ne: true }, createdAt: { $gte: sevenDaysAgo } }),
      User.countDocuments({ role: 'student', isDeleted: { $ne: true }, lastLoginAt: { $gte: twentyFourHoursAgo } }),
      Project.countDocuments(),
      Certificate.countDocuments(),
      Achievement.countDocuments(),
      StoreOrder.countDocuments(),
      StoreProduct.countDocuments(),
      SchoolAssessmentAttempt.countDocuments({ status: 'completed' }),
      SchoolAttempt.countDocuments(),
      SchoolQuestion.countDocuments({ status: 'published' }),
      TokenTransaction.aggregate([
        { $match: { type: { $in: ['earned', 'admin_credit'] } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Announcement ? Announcement.countDocuments({ status: 'published', isArchived: { $ne: true } }) : Promise.resolve(0),
      Profile.aggregate([
        { $match: { studentType: 'school' } },
        {
          $lookup: {
            from: 'users',
            localField: 'user',
            foreignField: '_id',
            as: 'u',
          },
        },
        { $unwind: '$u' },
        { $match: { 'u.role': 'student', 'u.isDeleted': { $ne: true } } },
        { $group: { _id: '$grade', count: { $sum: 1 } } },
      ]),
      User.countDocuments({ role: 'student', studentType: 'college', isDeleted: { $ne: true } }),
      User.aggregate([
        { $match: { role: 'student', isDeleted: { $ne: true }, createdAt: { $gte: fourteenDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      SchoolAttempt.aggregate([
        { $match: { createdAt: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            attempts: { $sum: 1 },
            correct: { $sum: { $cond: ['$isCorrect', 1, 0] } },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      User.find({ isDeleted: { $ne: true } })
        .sort({ createdAt: -1 })
        .limit(6)
        .select('name email username aceId role studentType createdAt xp level tokenBalance isBlocked'),
      AuditLog.find().sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    // Normalize Classes 3-10 counts cleanly in order
    const classCounts = new Map();
    for (let c = 3; c <= 10; c++) classCounts.set(c, 0);
    for (const row of schoolGradeAgg) {
      const cls = parseClassNumber(row._id);
      if (cls >= 3 && cls <= 10) {
        classCounts.set(cls, (classCounts.get(cls) || 0) + row.count);
      }
    }
    const classDistribution = [
      ...Array.from(classCounts.entries()).map(([cls, count]) => ({
        label: `Class ${cls}`,
        classNumber: cls,
        count,
      })),
      { label: 'College', classNumber: 0, count: collegeCount },
    ];

    const regMap = new Map(regTrendAgg.map((r) => [r._id, r.count]));
    const registrationTrend = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      registrationTrend.push({
        date: key,
        label: key.slice(5),
        registrations: regMap.get(key) || 0,
      });
    }

    const actMap = new Map(activityTrendAgg.map((r) => [r._id, r]));
    const dailyActivityTrend = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      const entry = actMap.get(key);
      dailyActivityTrend.push({
        date: key,
        label: key.slice(5),
        attempts: entry?.attempts || 0,
        correct: entry?.correct || 0,
      });
    }

    return successResponse(
      res,
      {
        totalUsers,
        totalStudents,
        activeStudents,
        blockedStudents,
        deletedStudents,
        newRegistrations7d,
        dailyActiveUsers,
        totalQuizzesCompleted,
        totalQuestionsAttempted: totalSchoolAttempts,
        totalPublishedQuestions: totalQuestionsCount,
        totalCoinsDistributed: coinsAgg[0]?.total || 0,
        totalAnnouncementsPublished,
        totalProjects,
        totalCertificates,
        totalAchievements,
        totalOrders,
        totalProducts,
        classDistribution,
        registrationTrend,
        dailyActivityTrend,
        recentUsers,
        recentActivity,
      },
      'Admin overview fetched'
    );
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/admin/users  &  GET /api/admin/students ───────────────────────
exports.getUsers = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const filter = {};
    const statusParam = String(req.query.status || '').trim().toLowerCase();
    const includeDeleted = req.query.includeDeleted === 'true' || statusParam === 'deleted';

    if (!includeDeleted) {
      filter.isDeleted = { $ne: true };
    }
    if (statusParam === 'deleted') {
      filter.isDeleted = true;
    } else if (statusParam === 'blocked') {
      filter.isBlocked = true;
      filter.isDeleted = { $ne: true };
    } else if (statusParam === 'inactive') {
      filter.isActive = false;
      filter.isBlocked = { $ne: true };
      filter.isDeleted = { $ne: true };
    } else if (statusParam === 'active') {
      filter.isActive = true;
      filter.isBlocked = { $ne: true };
      filter.isDeleted = { $ne: true };
    }

    if (req.query.role) filter.role = String(req.query.role).trim();
    if (req.query.studentType && ['school', 'college'].includes(req.query.studentType)) {
      filter.studentType = req.query.studentType;
    }

    if (req.query.search && String(req.query.search).trim()) {
      const rx = new RegExp(escapeRegex(req.query.search), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { username: rx }, { aceId: rx }];
    }

    if (req.query.grade) {
      const clsNum = parseClassNumber(req.query.grade);
      const classProfiles = await Profile.find({
        studentType: 'school',
        grade: { $in: [String(clsNum), `Class ${clsNum}`] },
      })
        .select('user')
        .lean();
      const matchingIds = classProfiles.map((p) => p.user);
      filter._id = { $in: matchingIds };
    }

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).select('-password').lean(),
      User.countDocuments(filter),
    ]);

    const userIds = users.map((u) => u._id);
    const profiles = await Profile.find({ user: { $in: userIds } })
      .select('user grade board college studentType city state phone section rollNumber')
      .lean();
    const profileMap = new Map(profiles.map((p) => [String(p.user), p]));

    const enriched = users.map((u) => {
      const prof = profileMap.get(String(u._id)) || {};
      return {
        ...u,
        grade: prof.grade || '',
        board: prof.board || '',
        college: prof.college || '',
        city: prof.city || '',
        state: prof.state || '',
        phone: prof.phone || '',
        section: prof.section || '',
        rollNumber: prof.rollNumber || '',
      };
    });

    return paginatedResponse(res, enriched, total, page, limit);
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/admin/students/:id ────────────────────────────────────────────
exports.getStudentDetail = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password').lean();
    if (!user) return errorResponse(res, 'Student not found', 404);

    const DeviceToken = getOptionalModel('DeviceToken');

    const [profile, streak, attemptsCount, correctCount, quizzesCount, recentAttempts, recentTx, deviceCount, todayProgress] =
      await Promise.all([
        Profile.findOne({ user: user._id }).lean(),
        Streak.findOne({ user: user._id }).lean(),
        SchoolAttempt.countDocuments({ user: user._id }),
        SchoolAttempt.countDocuments({ user: user._id, isCorrect: true }),
        SchoolAssessmentAttempt.countDocuments({ user: user._id, status: 'completed' }),
        SchoolAttempt.find({ user: user._id }).sort({ createdAt: -1 }).limit(10).lean(),
        TokenTransaction.find({ user: user._id }).sort({ createdAt: -1 }).limit(10).lean(),
        DeviceToken ? DeviceToken.countDocuments({ user: user._id, isActive: true }) : Promise.resolve(0),
        SchoolDailyProgress.findOne({ user: user._id }).sort({ dateStr: -1 }).lean(),
      ]);

    return successResponse(res, {
      user,
      profile,
      streak,
      learningProgress: {
        questionsAttempted: attemptsCount,
        questionsCorrect: correctCount,
        accuracy: attemptsCount > 0 ? Math.round((correctCount / attemptsCount) * 100) : 0,
        quizzesCompleted: quizzesCount,
        recentAttempts,
        latestDailyProgress: todayProgress,
      },
      recentTransactions: recentTx,
      activePushDevices: deviceCount,
    });
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/admin/users/:id  &  PUT /api/admin/students/:id ───────────────
exports.updateUser = async (req, res, next) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) return errorResponse(res, 'User not found', 404);

    const isSelf = String(targetUser._id) === String(req.user.id);
    const isCallerSuperAdmin = req.user.role === 'super_admin';

    const {
      name,
      role,
      isActive,
      isBlocked,
      blockReason,
      studentType,
      grade,
      section,
      board,
      college,
      city,
      state,
      phone,
      rollNumber,
    } = req.body;

    if (isSelf && (isBlocked === true || isActive === false || (role && role !== targetUser.role))) {
      return errorResponse(res, 'You cannot block, deactivate, or demote your own account.', 400);
    }

    if (targetUser.role === 'super_admin' && !isSelf) {
      return errorResponse(res, 'Cannot modify another Super Admin account.', 403);
    }

    const before = {
      name: targetUser.name,
      role: targetUser.role,
      isActive: targetUser.isActive,
      isBlocked: targetUser.isBlocked,
      studentType: targetUser.studentType,
    };

    if (name !== undefined && String(name).trim().length >= 2) {
      targetUser.name = String(name).trim().slice(0, 80);
    }

    if (role !== undefined && role !== targetUser.role) {
      if (!isCallerSuperAdmin) {
        return errorResponse(res, 'Only Super Admin can change account roles.', 403);
      }
      if (!['student', 'admin'].includes(role)) {
        return errorResponse(res, 'Role can only be set to student or admin.', 400);
      }
      targetUser.role = role;
      targetUser.tokenVersion = (targetUser.tokenVersion || 0) + 1;
    }

    if (studentType !== undefined) {
      const normalizedTrack = String(studentType).toLowerCase().includes('school') ? 'school' : 'college';
      targetUser.studentType = normalizedTrack;
    }

    let revokeSessions = false;

    if (isActive !== undefined) {
      targetUser.isActive = Boolean(isActive);
      if (!targetUser.isActive) revokeSessions = true;
    }

    if (isBlocked !== undefined) {
      targetUser.isBlocked = Boolean(isBlocked);
      if (targetUser.isBlocked) {
        targetUser.blockReason = String(blockReason || 'Suspended by administration').trim().slice(0, 300);
        targetUser.blockedAt = new Date();
        targetUser.blockedBy = req.user.id;
        revokeSessions = true;
      } else {
        targetUser.blockReason = '';
        targetUser.blockedAt = null;
        targetUser.blockedBy = null;
      }
    }

    if (revokeSessions) {
      targetUser.tokenVersion = (targetUser.tokenVersion || 0) + 1;
      await deactivateUserDeviceTokens(targetUser._id, targetUser.isBlocked ? 'user_blocked' : 'user_deactivated');
    }

    await targetUser.save({ validateBeforeSave: false });

    const profileUpdates = {};
    if (studentType !== undefined) profileUpdates.studentType = targetUser.studentType;
    if (grade !== undefined) profileUpdates.grade = String(parseClassNumber(grade));
    if (section !== undefined) profileUpdates.section = String(section).trim();
    if (board !== undefined) profileUpdates.board = String(board).trim();
    if (college !== undefined) profileUpdates.college = String(college).trim();
    if (city !== undefined) profileUpdates.city = String(city).trim();
    if (state !== undefined) profileUpdates.state = String(state).trim();
    if (phone !== undefined) profileUpdates.phone = String(phone).trim();
    if (rollNumber !== undefined) profileUpdates.rollNumber = String(rollNumber).trim();

    let updatedProfile = null;
    if (Object.keys(profileUpdates).length > 0) {
      updatedProfile = await Profile.findOneAndUpdate(
        { user: targetUser._id },
        { $set: profileUpdates },
        { upsert: true, new: true }
      ).lean();
    } else {
      updatedProfile = await Profile.findOne({ user: targetUser._id }).lean();
    }

    const actionName =
      isBlocked === true
        ? 'student_block'
        : isBlocked === false
        ? 'student_unblock'
        : isActive === false
        ? 'student_deactivate'
        : isActive === true
        ? 'student_activate'
        : 'student_update';

    await recordAuditLog({
      req,
      action: actionName,
      targetType: 'user',
      targetId: targetUser._id,
      summary: `Updated account ${targetUser.email} (${actionName})`,
      changes: {
        before,
        after: {
          name: targetUser.name,
          role: targetUser.role,
          isActive: targetUser.isActive,
          isBlocked: targetUser.isBlocked,
          studentType: targetUser.studentType,
          grade: updatedProfile?.grade,
        },
      },
    });

    const userObj = targetUser.toObject();
    delete userObj.password;

    return successResponse(res, { ...userObj, profile: updatedProfile }, 'Student account updated successfully');
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/admin/students/:id (Soft Delete) ───────────────────────────
exports.softDeleteStudent = async (req, res, next) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) return errorResponse(res, 'Student not found', 404);
    if (String(targetUser._id) === String(req.user.id)) {
      return errorResponse(res, 'Cannot delete your own active admin account.', 400);
    }
    if (targetUser.role === 'super_admin') {
      return errorResponse(res, 'Super Admin accounts cannot be deleted.', 403);
    }

    targetUser.isDeleted = true;
    targetUser.isActive = false;
    targetUser.deletedAt = new Date();
    targetUser.deletedBy = req.user.id;
    targetUser.tokenVersion = (targetUser.tokenVersion || 0) + 1;
    await targetUser.save({ validateBeforeSave: false });
    await deactivateUserDeviceTokens(targetUser._id, 'user_deleted');

    await recordAuditLog({
      req,
      action: 'student_soft_delete',
      targetType: 'user',
      targetId: targetUser._id,
      summary: `Soft-deleted account ${targetUser.email}`,
    });

    return successResponse(res, { _id: targetUser._id, isDeleted: true }, 'Student account soft-deleted');
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/admin/students/:id/restore ───────────────────────────────────
exports.restoreStudent = async (req, res, next) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) return errorResponse(res, 'Student not found', 404);

    targetUser.isDeleted = false;
    targetUser.isActive = true;
    targetUser.deletedAt = null;
    targetUser.deletedBy = null;
    await targetUser.save({ validateBeforeSave: false });

    await recordAuditLog({
      req,
      action: 'student_restore',
      targetType: 'user',
      targetId: targetUser._id,
      summary: `Restored soft-deleted account ${targetUser.email}`,
    });

    return successResponse(res, { _id: targetUser._id, isDeleted: false, isActive: true }, 'Student account restored');
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/admin/students/bulk ──────────────────────────────────────────
exports.bulkUpdateStudents = async (req, res, next) => {
  try {
    const { ids, operation, reason = '', confirmed } = req.body;
    if (confirmed !== true) {
      return errorResponse(res, 'Bulk confirmation is required before executing this action.', 400);
    }
    if (!Array.isArray(ids) || ids.length === 0) {
      return errorResponse(res, 'Select at least one student.', 400);
    }
    const allowedOps = ['activate', 'deactivate', 'block', 'unblock', 'soft_delete', 'restore'];
    if (!allowedOps.includes(operation)) {
      return errorResponse(res, 'Unsupported bulk student operation.', 400);
    }

    const safeIds = ids.filter((id) => String(id) !== String(req.user.id));
    if (safeIds.length === 0) {
      return errorResponse(res, 'No eligible target students selected.', 400);
    }

    const filter = {
      _id: { $in: safeIds },
      role: { $ne: 'super_admin' },
    };

    let update = {};
    if (operation === 'activate') {
      update = { $set: { isActive: true } };
    } else if (operation === 'deactivate') {
      update = { $set: { isActive: false }, $inc: { tokenVersion: 1 } };
    } else if (operation === 'block') {
      update = {
        $set: {
          isBlocked: true,
          blockReason: String(reason || 'Bulk block by administration').slice(0, 300),
          blockedAt: new Date(),
          blockedBy: req.user.id,
        },
        $inc: { tokenVersion: 1 },
      };
    } else if (operation === 'unblock') {
      update = { $set: { isBlocked: false, blockReason: '', blockedAt: null, blockedBy: null } };
    } else if (operation === 'soft_delete') {
      update = {
        $set: { isDeleted: true, isActive: false, deletedAt: new Date(), deletedBy: req.user.id },
        $inc: { tokenVersion: 1 },
      };
    } else if (operation === 'restore') {
      update = { $set: { isDeleted: false, isActive: true, deletedAt: null, deletedBy: null } };
    }

    const result = await User.updateMany(filter, update);
    if (['deactivate', 'block', 'soft_delete'].includes(operation)) {
      const DeviceToken = getOptionalModel('DeviceToken');
      if (DeviceToken) {
        await DeviceToken.updateMany(
          { user: { $in: safeIds } },
          { $set: { isActive: false, invalidReason: `bulk_${operation}` } }
        );
      }
    }

    await recordAuditLog({
      req,
      action: `student_bulk_${operation}`,
      targetType: 'user',
      targetId: `${safeIds.length}_users`,
      summary: `Bulk ${operation} applied to ${result.modifiedCount || 0} student(s)`,
      changes: { operation, count: safeIds.length, reason },
    });

    return successResponse(
      res,
      { matchedCount: result.matchedCount, modifiedCount: result.modifiedCount },
      `Bulk action (${operation}) completed for ${result.modifiedCount || 0} account(s).`
    );
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/admin/store/products ──────────────────────────────────────────
exports.getStoreProducts = async (req, res, next) => {
  try {
    const products = await StoreProduct.find().sort({ createdAt: -1 }).lean();
    return successResponse(res, products);
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/admin/store/products ─────────────────────────────────────────
exports.createStoreProduct = async (req, res, next) => {
  try {
    const { name, description, category, image, tokenPrice, isAvailable, stock, details, tags, isFeatured } = req.body;
    const product = await StoreProduct.create({
      name,
      description,
      category,
      image,
      tokenPrice: Number(tokenPrice) || 0,
      isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
      stock: stock !== undefined ? Number(stock) : -1,
      details,
      tags: Array.isArray(tags) ? tags : [],
      isFeatured: Boolean(isFeatured),
    });

    await recordAuditLog({
      req,
      action: 'store_product_create',
      targetType: 'store',
      targetId: product._id,
      summary: `Created store item "${product.name}" (${product.tokenPrice} coins)`,
    });

    return successResponse(res, product, 'Product created successfully', 201);
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/admin/store/products/:id ──────────────────────────────────────
exports.updateStoreProduct = async (req, res, next) => {
  try {
    const allowed = ['name', 'description', 'category', 'image', 'tokenPrice', 'isAvailable', 'stock', 'details', 'tags', 'isFeatured'];
    const updates = {};
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    });
    if (updates.tokenPrice !== undefined) updates.tokenPrice = Number(updates.tokenPrice);
    if (updates.stock !== undefined) updates.stock = Number(updates.stock);

    const product = await StoreProduct.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!product) return errorResponse(res, 'Product not found', 404);

    await recordAuditLog({
      req,
      action: 'store_product_update',
      targetType: 'store',
      targetId: product._id,
      summary: `Updated store item "${product.name}"`,
      changes: updates,
    });

    return successResponse(res, product, 'Product updated successfully');
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/admin/store/products/:id ───────────────────────────────────
exports.deleteStoreProduct = async (req, res, next) => {
  try {
    const product = await StoreProduct.findByIdAndDelete(req.params.id);
    if (!product) return errorResponse(res, 'Product not found', 404);

    await recordAuditLog({
      req,
      action: 'store_product_delete',
      targetType: 'store',
      targetId: req.params.id,
      summary: `Deleted store item "${product.name}"`,
    });

    return successResponse(res, null, 'Product deleted successfully');
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/admin/orders ──────────────────────────────────────────────────
exports.getOrders = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status) filter.status = String(req.query.status).trim();

    const [orders, total] = await Promise.all([
      StoreOrder.find(filter)
        .populate('user', 'name email username aceId')
        .populate('product')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      StoreOrder.countDocuments(filter),
    ]);

    return paginatedResponse(res, orders, total, page, limit);
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/admin/orders/:id ──────────────────────────────────────────────
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { status, notes } = req.body;
    const order = await StoreOrder.findById(req.params.id).populate('product');
    if (!order) return errorResponse(res, 'Order not found', 404);

    const prevStatus = order.status;
    if (status) {
      if (!['pending', 'processing', 'completed', 'cancelled'].includes(status)) {
        return errorResponse(res, 'Invalid order status', 400);
      }
      order.status = status;
    }
    if (notes !== undefined) order.notes = String(notes).trim();
    await order.save();

    // Refund spent coins + restore finite stock if newly cancelled
    if (status === 'cancelled' && prevStatus !== 'cancelled' && order.tokensSpent > 0) {
      const buyer = await User.findById(order.user).select('tokenBalance');
      if (buyer) {
        const beforeCoins = buyer.tokenBalance || 0;
        const afterCoins = beforeCoins + order.tokensSpent;
        await User.findByIdAndUpdate(buyer._id, { $inc: { tokenBalance: order.tokensSpent } });
        await TokenTransaction.create({
          user: buyer._id,
          type: 'refunded',
          amount: order.tokensSpent,
          reason: `Order cancelled & refunded: ${order.product?.name || 'ACE Store item'}`,
          activityType: 'order_refund',
          orderId: order._id,
          balanceBefore: beforeCoins,
          balanceAfter: afterCoins,
          adminId: req.user.id,
        });
        await createNotification(
          buyer._id,
          'order_success',
          'Store Order Refunded',
          `Your order for ${order.product?.name || 'ACE Store item'} was cancelled and ${order.tokensSpent} ACE Coins were refunded.`,
          { orderId: order._id, deepLink: '/dashboard/store' }
        );
      }
      if (order.product && order.product.stock >= 0) {
        await StoreProduct.findByIdAndUpdate(order.product._id, { $inc: { stock: 1 } });
      }
    }

    await recordAuditLog({
      req,
      action: 'order_status_update',
      targetType: 'order',
      targetId: order._id,
      summary: `Order ${order._id} updated from ${prevStatus} to ${order.status}`,
      changes: { prevStatus, status: order.status, notes },
    });

    return successResponse(res, order, 'Order updated');
  } catch (err) {
    next(err);
  }
};

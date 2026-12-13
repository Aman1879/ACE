const mongoose = require('mongoose');
const Announcement = require('../models/Announcement');
const DeviceToken = require('../models/DeviceToken');
const User = require('../models/User');
const {
  resolveTargetAudience,
  dispatchAnnouncement,
} = require('../utils/announcementDispatcher');
const {
  sanitizeDeepLink,
  sanitizeOptionalImageUrl,
  getFcmStatus,
} = require('../utils/fcmService');
const { recordAuditLog } = require('../utils/auditLogger');
const { parseClassNumber } = require('../utils/schoolClass');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/apiResponse');

const ALLOWED_CATEGORIES = [
  'general',
  'new_feature',
  'new_game',
  'learning_content',
  'maintenance',
  'app_update',
  'reminder',
];

const ALLOWED_AUDIENCES = ['all', 'classes', 'selected_users', 'individual', 'school', 'college'];

function normalizeTargets(body) {
  const targetAudience = ALLOWED_AUDIENCES.includes(body.targetAudience) ? body.targetAudience : 'all';
  const targetClasses =
    targetAudience === 'classes' && Array.isArray(body.targetClasses)
      ? Array.from(new Set(body.targetClasses.map((c) => parseClassNumber(c)).filter((c) => c >= 3 && c <= 10)))
      : [];
  const recipientUserIds =
    (targetAudience === 'selected_users' || targetAudience === 'individual') && Array.isArray(body.recipientUserIds)
      ? Array.from(new Set(body.recipientUserIds.filter((id) => mongoose.Types.ObjectId.isValid(id))))
      : [];

  return { targetAudience, targetClasses, recipientUserIds };
}

// ─── POST /api/admin/announcements/preview-audience ─────────────────────────
exports.previewAudience = async (req, res, next) => {
  try {
    const targets = normalizeTargets(req.body || {});
    const audience = await resolveTargetAudience(targets);
    return successResponse(res, {
      totalTargetedStudents: audience.totalTargetedStudents,
      totalDeviceTokens: audience.totalDeviceTokens,
      fcmConfigured: audience.fcmStatus.configured,
      fcmReason: audience.fcmStatus.reason,
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/admin/announcements ───────────────────────────────────────────
exports.getAnnouncements = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status && req.query.status !== 'all') {
      filter.status = String(req.query.status).trim();
    } else if (req.query.includeArchived !== 'true') {
      filter.isArchived = { $ne: true };
    }
    if (req.query.category && req.query.category !== 'all') {
      filter.category = String(req.query.category).trim();
    }

    const [items, total] = await Promise.all([
      Announcement.find(filter)
        .populate('createdBy', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Announcement.countDocuments(filter),
    ]);

    return paginatedResponse(res, items, total, page, limit);
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/admin/announcements ──────────────────────────────────────────
exports.createAnnouncement = async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim();
    const message = String(req.body.message || '').trim();
    if (!title || !message) {
      return errorResponse(res, 'Notification title and message are required', 400);
    }

    const category = ALLOWED_CATEGORIES.includes(req.body.category) ? req.body.category : 'general';
    const notificationType = ['announcement', 'push_campaign', 'auto_event'].includes(req.body.notificationType)
      ? req.body.notificationType
      : 'announcement';
    const targets = normalizeTargets(req.body);

    if (targets.targetAudience === 'classes' && targets.targetClasses.length === 0) {
      return errorResponse(res, 'Select at least one class between Class 3 and Class 10', 400);
    }
    if (
      (targets.targetAudience === 'selected_users' || targets.targetAudience === 'individual') &&
      targets.recipientUserIds.length === 0
    ) {
      return errorResponse(res, 'Select at least one recipient student', 400);
    }

    const mode = String(req.body.publishMode || 'now').toLowerCase(); // 'now' | 'schedule' | 'draft'
    let scheduledFor = null;
    if (mode === 'schedule') {
      scheduledFor = req.body.scheduledFor ? new Date(req.body.scheduledFor) : null;
      if (!scheduledFor || Number.isNaN(scheduledFor.getTime()) || scheduledFor <= new Date()) {
        return errorResponse(res, 'Provide a valid future scheduled date and time', 400);
      }
    }

    // Require explicit confirmation when triggering an immediate bulk campaign (>= 5 targeted students)
    if (mode === 'now') {
      const audienceCheck = await resolveTargetAudience(targets);
      if (audienceCheck.totalTargetedStudents >= 5 && req.body.confirmed !== true) {
        return errorResponse(
          res,
          `Confirmation required before sending to ${audienceCheck.totalTargetedStudents} students.`,
          400
        );
      }
    }

    const created = await Announcement.create({
      title: title.slice(0, 140),
      message: message.slice(0, 2000),
      category,
      notificationType,
      targetAudience: targets.targetAudience,
      targetClasses: targets.targetClasses,
      recipientUserIds: targets.recipientUserIds,
      imageUrl: sanitizeOptionalImageUrl(req.body.imageUrl),
      deepLink: sanitizeDeepLink(req.body.deepLink),
      isImportant: Boolean(req.body.isImportant),
      sendPush: req.body.sendPush !== undefined ? Boolean(req.body.sendPush) : true,
      sendInApp: req.body.sendInApp !== undefined ? Boolean(req.body.sendInApp) : true,
      status: mode === 'schedule' ? 'scheduled' : 'draft',
      scheduledFor,
      createdBy: req.user.id,
      updatedBy: req.user.id,
    });

    if (mode === 'now') {
      const published = await dispatchAnnouncement(created._id, {
        req,
        triggeredByAdminId: req.user.id,
      });
      return successResponse(res, published, 'Announcement published and dispatched', 201);
    }

    await recordAuditLog({
      req,
      action: mode === 'schedule' ? 'announcement_schedule' : 'announcement_draft',
      targetType: 'announcement',
      targetId: created._id,
      summary: `${mode === 'schedule' ? 'Scheduled' : 'Saved draft'} announcement "${created.title}"`,
    });

    return successResponse(
      res,
      created,
      mode === 'schedule' ? 'Announcement scheduled successfully' : 'Announcement saved as draft',
      201
    );
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/admin/announcements/:id ───────────────────────────────────────
exports.updateAnnouncement = async (req, res, next) => {
  try {
    const doc = await Announcement.findById(req.params.id);
    if (!doc) return errorResponse(res, 'Announcement not found', 404);

    if (req.body.title !== undefined) doc.title = String(req.body.title).trim().slice(0, 140);
    if (req.body.message !== undefined) doc.message = String(req.body.message).trim().slice(0, 2000);
    if (req.body.category && ALLOWED_CATEGORIES.includes(req.body.category)) doc.category = req.body.category;
    if (req.body.imageUrl !== undefined) doc.imageUrl = sanitizeOptionalImageUrl(req.body.imageUrl);
    if (req.body.deepLink !== undefined) doc.deepLink = sanitizeDeepLink(req.body.deepLink);
    if (req.body.isImportant !== undefined) doc.isImportant = Boolean(req.body.isImportant);
    if (req.body.sendPush !== undefined) doc.sendPush = Boolean(req.body.sendPush);
    if (req.body.sendInApp !== undefined) doc.sendInApp = Boolean(req.body.sendInApp);

    if (doc.status !== 'published' && req.body.targetAudience !== undefined) {
      const targets = normalizeTargets(req.body);
      doc.targetAudience = targets.targetAudience;
      doc.targetClasses = targets.targetClasses;
      doc.recipientUserIds = targets.recipientUserIds;
    }

    if (doc.status !== 'published' && req.body.scheduledFor !== undefined) {
      if (req.body.scheduledFor) {
        const dt = new Date(req.body.scheduledFor);
        if (Number.isNaN(dt.getTime()) || dt <= new Date()) {
          return errorResponse(res, 'Provide a valid future scheduled date and time', 400);
        }
        doc.scheduledFor = dt;
        doc.status = 'scheduled';
      } else {
        doc.scheduledFor = null;
        doc.status = 'draft';
      }
    }

    doc.updatedBy = req.user.id;
    await doc.save();

    await recordAuditLog({
      req,
      action: 'announcement_update',
      targetType: 'announcement',
      targetId: doc._id,
      summary: `Updated announcement "${doc.title}"`,
    });

    return successResponse(res, doc, 'Announcement updated');
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/admin/announcements/:id/send-now ─────────────────────────────
exports.sendAnnouncementNow = async (req, res, next) => {
  try {
    const existing = await Announcement.findById(req.params.id);
    if (!existing) return errorResponse(res, 'Announcement not found', 404);
    if (existing.status === 'published') {
      return errorResponse(res, 'Announcement has already been published.', 400);
    }

    const audience = await resolveTargetAudience({
      targetAudience: existing.targetAudience,
      targetClasses: existing.targetClasses,
      recipientUserIds: existing.recipientUserIds,
    });
    if (audience.totalTargetedStudents >= 5 && req.body.confirmed !== true) {
      return errorResponse(
        res,
        `Confirmation required before sending to ${audience.totalTargetedStudents} students.`,
        400
      );
    }

    const published = await dispatchAnnouncement(existing._id, {
      req,
      triggeredByAdminId: req.user.id,
    });
    return successResponse(res, published, 'Announcement published');
  } catch (err) {
    next(err);
  }
};

// ─── PATCH /api/admin/announcements/:id/archive ─────────────────────────────
exports.archiveAnnouncement = async (req, res, next) => {
  try {
    const doc = await Announcement.findByIdAndUpdate(
      req.params.id,
      { $set: { isArchived: true, status: 'archived', updatedBy: req.user.id } },
      { new: true }
    );
    if (!doc) return errorResponse(res, 'Announcement not found', 404);

    await recordAuditLog({
      req,
      action: 'announcement_archive',
      targetType: 'announcement',
      targetId: doc._id,
      summary: `Archived announcement "${doc.title}"`,
    });

    return successResponse(res, doc, 'Announcement archived');
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/admin/announcements/:id ────────────────────────────────────
exports.deleteAnnouncement = async (req, res, next) => {
  try {
    const doc = await Announcement.findByIdAndDelete(req.params.id);
    if (!doc) return errorResponse(res, 'Announcement not found', 404);

    await recordAuditLog({
      req,
      action: 'announcement_delete',
      targetType: 'announcement',
      targetId: req.params.id,
      summary: `Deleted announcement "${doc.title}"`,
    });

    return successResponse(res, null, 'Announcement deleted');
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/admin/notifications/delivery-logs ─────────────────────────────
exports.getDeliveryLogs = async (req, res, next) => {
  try {
    const fcm = getFcmStatus();
    const [activeAndroidDevices, totalDevices, uniqueUsersWithPush, campaigns] = await Promise.all([
      DeviceToken.countDocuments({ platform: 'android', isActive: true }),
      DeviceToken.countDocuments({ isActive: true }),
      DeviceToken.distinct('user', { isActive: true }),
      Announcement.find({ status: { $in: ['published', 'failed'] } })
        .sort({ sentAt: -1, updatedAt: -1 })
        .limit(20)
        .select('title category targetAudience targetClasses status sentAt deliveryStats deliveryErrors')
        .lean(),
    ]);

    return successResponse(res, {
      fcmConfigured: fcm.configured,
      fcmReason: fcm.reason,
      activeAndroidDevices,
      totalActiveDevices: totalDevices,
      uniqueStudentsWithPush: uniqueUsersWithPush.length,
      campaigns,
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/admin/students/search-lite (Autocomplete for Individual Targeting)
exports.searchStudentsForTargeting = async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const filter = {
      role: 'student',
      isDeleted: { $ne: true },
      isActive: true,
    };
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { aceId: rx }, { username: rx }];
    }
    const users = await User.find(filter)
      .sort({ name: 1 })
      .limit(25)
      .select('_id name email aceId studentType')
      .lean();
    return successResponse(res, users);
  } catch (err) {
    next(err);
  }
};

const crypto = require('crypto');
const mongoose = require('mongoose');
const User = require('../models/User');
const Profile = require('../models/Profile');
const DeviceToken = require('../models/DeviceToken');
const Notification = require('../models/Notification');
const Announcement = require('../models/Announcement');
const { sendPushToTokens, sanitizeDeepLink, sanitizeOptionalImageUrl, getFcmStatus } = require('./fcmService');
const { recordAuditLog } = require('./auditLogger');
const { parseClassNumber } = require('./schoolClass');

const CATEGORY_ICON_MAP = {
  general: '📢',
  new_feature: '✨',
  new_game: '🎮',
  learning_content: '📚',
  maintenance: '🛠️',
  app_update: '📲',
  reminder: '⏰',
};

const CATEGORY_NOTIFICATION_TYPE = {
  general: 'announcement',
  new_feature: 'new_feature',
  new_game: 'new_game',
  learning_content: 'learning_content',
  maintenance: 'maintenance',
  app_update: 'app_update',
  reminder: 'reminder',
};

const AUTO_EVENT_COOLDOWN_MS = 60 * 1000;
const recentAutoEvents = new Map();

/**
 * Resolve eligible active, non-blocked, non-deleted target student ObjectIds + active device tokens.
 */
exports.resolveTargetAudience = async ({
  targetAudience = 'all',
  targetClasses = [],
  recipientUserIds = [],
}) => {
  const baseUserFilter = {
    role: 'student',
    isActive: true,
    isBlocked: { $ne: true },
    isDeleted: { $ne: true },
  };

  let matchingUsers = [];

  if (targetAudience === 'all') {
    matchingUsers = await User.find(baseUserFilter).select('_id').lean();
  } else if (targetAudience === 'school' || targetAudience === 'college') {
    matchingUsers = await User.find({ ...baseUserFilter, studentType: targetAudience })
      .select('_id')
      .lean();
  } else if (targetAudience === 'classes') {
    const cleanClasses = Array.from(
      new Set(
        (Array.isArray(targetClasses) ? targetClasses : [])
          .map((c) => parseClassNumber(c))
          .filter((c) => c >= 3 && c <= 10)
      )
    );
    if (cleanClasses.length > 0) {
      const gradeValues = cleanClasses.flatMap((c) => [String(c), `Class ${c}`]);
      const profDocs = await Profile.find({
        studentType: 'school',
        grade: { $in: gradeValues },
      })
        .select('user')
        .lean();
      const ids = profDocs.map((p) => p.user);
      matchingUsers = await User.find({
        ...baseUserFilter,
        studentType: 'school',
        _id: { $in: ids },
      })
        .select('_id')
        .lean();
    }
  } else if (targetAudience === 'selected_users' || targetAudience === 'individual') {
    const ids = (Array.isArray(recipientUserIds) ? recipientUserIds : [])
      .filter((id) => mongoose.Types.ObjectId.isValid(id));
    if (ids.length > 0) {
      matchingUsers = await User.find({
        ...baseUserFilter,
        _id: { $in: ids },
      })
        .select('_id')
        .lean();
    }
  }

  const userIds = matchingUsers.map((u) => u._id);
  const tokensDocs =
    userIds.length > 0
      ? await DeviceToken.find({ user: { $in: userIds }, isActive: true })
          .select('token user')
          .lean()
      : [];

  return {
    userIds,
    totalTargetedStudents: userIds.length,
    tokens: tokensDocs.map((t) => t.token),
    totalDeviceTokens: tokensDocs.length,
    fcmStatus: getFcmStatus(),
  };
};

/**
 * Atomically claim, create in-app notification records, send Android FCM batches,
 * and persist full delivery metrics onto the Announcement record.
 */
exports.dispatchAnnouncement = async (announcementId, { req = null, triggeredByAdminId = null } = {}) => {
  const lockId = crypto.randomUUID();
  const lockExpiry = new Date(Date.now() - 5 * 60 * 1000);

  const announcement = await Announcement.findOneAndUpdate(
    {
      _id: announcementId,
      isArchived: { $ne: true },
      $or: [
        { status: { $in: ['draft', 'scheduled'] } },
        { status: 'publishing', dispatchLockedAt: { $lte: lockExpiry } },
      ],
    },
    {
      $set: {
        status: 'publishing',
        dispatchLockId: lockId,
        dispatchLockedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!announcement) {
    return null;
  }

  try {
    const audience = await exports.resolveTargetAudience({
      targetAudience: announcement.targetAudience,
      targetClasses: announcement.targetClasses,
      recipientUserIds: announcement.recipientUserIds,
    });

    const deepLink = sanitizeDeepLink(announcement.deepLink);
    const imageUrl = sanitizeOptionalImageUrl(announcement.imageUrl);
    const notifType = CATEGORY_NOTIFICATION_TYPE[announcement.category] || 'announcement';
    const icon = CATEGORY_ICON_MAP[announcement.category] || '📢';

    let pushResult = {
      fcmConfigured: audience.fcmStatus.configured,
      totalDeviceTokens: audience.totalDeviceTokens,
      pushAcceptedCount: 0,
      pushFailedCount: 0,
      invalidTokensRemoved: 0,
      errors: [],
    };

    if (announcement.sendPush && audience.totalDeviceTokens > 0) {
      pushResult = await sendPushToTokens({
        tokens: audience.tokens,
        title: announcement.title,
        message: announcement.message,
        imageUrl,
        deepLink,
        category: announcement.category,
        announcementId: announcement._id,
        isImportant: announcement.isImportant,
      });
    }

    let inAppCreated = 0;
    if (announcement.sendInApp !== false && audience.userIds.length > 0) {
      const docs = audience.userIds.map((uid) => ({
        user: uid,
        type: notifType,
        category: announcement.category,
        announcementId: announcement._id,
        title: announcement.title,
        message: announcement.message,
        imageUrl,
        deepLink,
        isImportant: Boolean(announcement.isImportant),
        isRead: false,
        icon,
        createdBy: triggeredByAdminId || announcement.createdBy,
        data: {
          announcementId: String(announcement._id),
          category: announcement.category,
          deepLink,
          imageUrl,
          isImportant: Boolean(announcement.isImportant),
        },
        deliveryStatus: {
          inApp: true,
          pushAttempted: Boolean(announcement.sendPush && audience.totalDeviceTokens > 0),
          pushAccepted: pushResult.pushAcceptedCount,
          pushFailed: pushResult.pushFailedCount,
        },
      }));

      try {
        const inserted = await Notification.insertMany(docs, { ordered: false });
        inAppCreated = inserted.length;
      } catch (bulkErr) {
        inAppCreated = bulkErr.insertedDocs?.length || 0;
      }
    }

    announcement.status = 'published';
    announcement.sentAt = new Date();
    announcement.dispatchLockId = null;
    announcement.dispatchLockedAt = null;
    announcement.deliveryStats = {
      totalTargetedStudents: audience.totalTargetedStudents,
      totalDeviceTokens: audience.totalDeviceTokens,
      inAppCreated,
      pushAcceptedCount: pushResult.pushAcceptedCount,
      pushFailedCount: pushResult.pushFailedCount,
      invalidTokensRemoved: pushResult.invalidTokensRemoved,
      fcmConfigured: pushResult.fcmConfigured,
    };
    announcement.deliveryErrors = (pushResult.errors || []).slice(0, 20);
    await announcement.save();

    await recordAuditLog({
      req,
      adminUser: triggeredByAdminId ? { _id: triggeredByAdminId } : { _id: announcement.createdBy },
      action: announcement.notificationType === 'push_campaign' ? 'push_campaign_send' : 'announcement_publish',
      targetType: announcement.sendPush ? 'push' : 'announcement',
      targetId: announcement._id,
      summary: `Published "${announcement.title}" to ${audience.totalTargetedStudents} student(s) (FCM accepted: ${pushResult.pushAcceptedCount}, failed: ${pushResult.pushFailedCount})`,
      changes: announcement.deliveryStats,
    });

    return announcement;
  } catch (err) {
    announcement.status = 'failed';
    announcement.dispatchLockId = null;
    announcement.dispatchLockedAt = null;
    announcement.deliveryErrors = [
      {
        tokenSuffix: 'system',
        code: 'dispatch/error',
        message: String(err.message || 'Announcement dispatch error').slice(0, 200),
        at: new Date(),
      },
    ];
    await announcement.save();
    throw err;
  }
};

/**
 * Reusable service for real event-driven announcements & optional FCM pushes
 * (e.g., new learning content published, new quiz/game added, maintenance, app update).
 */
exports.triggerAutomaticNotificationEvent = async ({
  req = null,
  adminId,
  title,
  message,
  category = 'learning_content',
  targetAudience = 'all',
  targetClasses = [],
  recipientUserIds = [],
  deepLink = '/dashboard/notifications',
  imageUrl = '',
  isImportant = false,
  sendPush = true,
  dedupKey = '',
}) => {
  if (dedupKey) {
    const prevTs = recentAutoEvents.get(dedupKey);
    if (prevTs && Date.now() - prevTs < AUTO_EVENT_COOLDOWN_MS) {
      return null;
    }
    recentAutoEvents.set(dedupKey, Date.now());
  }

  const created = await Announcement.create({
    title: String(title).trim().slice(0, 140),
    message: String(message).trim().slice(0, 2000),
    category,
    notificationType: 'auto_event',
    targetAudience,
    targetClasses,
    recipientUserIds,
    deepLink: sanitizeDeepLink(deepLink),
    imageUrl: sanitizeOptionalImageUrl(imageUrl),
    isImportant: Boolean(isImportant),
    sendPush: Boolean(sendPush),
    sendInApp: true,
    status: 'draft',
    createdBy: adminId,
  });

  return exports.dispatchAnnouncement(created._id, { req, triggeredByAdminId: adminId });
};

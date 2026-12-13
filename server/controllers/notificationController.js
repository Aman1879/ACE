const Notification = require('../models/Notification');
const DeviceToken = require('../models/DeviceToken');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/apiResponse');

const escapeRegex = (str) => String(str || '').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ─── GET /api/notifications ─────────────────────────────────────────────────
exports.getNotifications = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = { user: req.user.id };
    if (req.query.unreadOnly === 'true') {
      filter.isRead = false;
    }
    if (req.query.category && req.query.category !== 'all') {
      filter.category = String(req.query.category).trim();
    }
    if (req.query.type && req.query.type !== 'all') {
      filter.type = String(req.query.type).trim();
    }
    if (req.query.search && String(req.query.search).trim()) {
      const rx = new RegExp(escapeRegex(req.query.search), 'i');
      filter.$or = [{ title: rx }, { message: rx }];
    }

    const [notifications, total] = await Promise.all([
      Notification.find(filter)
        .sort({ isImportant: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Notification.countDocuments(filter),
    ]);

    return paginatedResponse(res, notifications, total, page, limit);
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/notifications/unread-count ────────────────────────────────────
exports.getUnreadCount = async (req, res, next) => {
  try {
    const count = await Notification.countDocuments({ user: req.user.id, isRead: false });
    return successResponse(res, { count });
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/notifications/:id/read ────────────────────────────────────────
exports.markRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: { isRead: true, readAt: new Date() } },
      { new: true }
    );
    if (!notification) return errorResponse(res, 'Notification not found', 404);
    return successResponse(res, notification, 'Marked as read');
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/notifications/by-announcement/:announcementId/read ────────────
exports.markAnnouncementRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { announcementId: req.params.announcementId, user: req.user.id },
      { $set: { isRead: true, readAt: new Date() } },
      { new: true }
    );
    if (!notification) return errorResponse(res, 'Notification not found', 404);
    return successResponse(res, notification, 'Marked as read');
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/notifications/read-all ────────────────────────────────────────
exports.markAllRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { user: req.user.id, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );
    return successResponse(res, null, 'All notifications marked as read');
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/notifications/:id ──────────────────────────────────────────
exports.deleteNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });
    if (!notification) return errorResponse(res, 'Notification not found', 404);
    return successResponse(res, null, 'Notification deleted');
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/notifications/devices/register ───────────────────────────────
exports.registerDeviceToken = async (req, res, next) => {
  try {
    const token = String(req.body.token || '').trim();
    const platform = ['android', 'ios', 'web'].includes(req.body.platform) ? req.body.platform : 'android';
    const deviceId = String(req.body.deviceId || '').trim().slice(0, 120);
    const deviceName = String(req.body.deviceName || '').trim().slice(0, 120);
    const appVersion = String(req.body.appVersion || '').trim().slice(0, 40);

    if (!token || token.length < 20 || token.length > 4096) {
      return errorResponse(res, 'Valid FCM device token is required', 400);
    }

    // Bind token ownership strictly to the currently authenticated user (req.user.id)
    const record = await DeviceToken.findOneAndUpdate(
      { token },
      {
        $set: {
          user: req.user.id,
          token,
          platform,
          deviceId,
          deviceName,
          appVersion,
          isActive: true,
          lastSeenAt: new Date(),
          invalidReason: '',
        },
      },
      { upsert: true, new: true }
    ).select('_id platform deviceName appVersion isActive lastSeenAt');

    return successResponse(res, record, 'Device registered for notifications');
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/notifications/devices/unregister ─────────────────────────────
exports.unregisterDeviceToken = async (req, res, next) => {
  try {
    const token = String(req.body?.token || req.params?.token || '').trim();
    if (!token) {
      return errorResponse(res, 'Device token is required', 400);
    }

    await DeviceToken.deleteOne({ token, user: req.user.id });
    return successResponse(res, null, 'Device unregistered from notifications');
  } catch (err) {
    next(err);
  }
};

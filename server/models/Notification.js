const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: [
        'xp_earned',
        'token_earned',
        'badge_unlocked',
        'streak_milestone',
        'goal_completed',
        'order_success',
        'welcome',
        'system',
        'announcement',
        'new_feature',
        'new_game',
        'learning_content',
        'maintenance',
        'app_update',
        'reminder',
        'coin_adjustment',
      ],
      required: true,
    },
    category: {
      type: String,
      trim: true,
      default: 'general',
    },
    announcementId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Announcement',
      default: null,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    deepLink: {
      type: String,
      trim: true,
      default: '',
    },
    isImportant: {
      type: Boolean,
      default: false,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
    },
    icon: {
      type: String,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    deliveryStatus: {
      inApp: { type: Boolean, default: true },
      pushAttempted: { type: Boolean, default: false },
      pushAccepted: { type: Number, default: 0 },
      pushFailed: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1 });
notificationSchema.index({ user: 1, isRead: 1 });
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, category: 1, createdAt: -1 });
notificationSchema.index(
  { user: 1, announcementId: 1 },
  {
    unique: true,
    partialFilterExpression: { announcementId: { $type: 'objectId' } },
  }
);

module.exports = mongoose.model('Notification', notificationSchema);

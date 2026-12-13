const mongoose = require('mongoose');

const deliveryErrorSchema = new mongoose.Schema(
  {
    tokenSuffix: { type: String, default: '' },
    code: { type: String, default: '' },
    message: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Announcement title is required'],
      trim: true,
      maxlength: 140,
    },
    message: {
      type: String,
      required: [true, 'Announcement message is required'],
      trim: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      enum: ['general', 'new_feature', 'new_game', 'learning_content', 'maintenance', 'app_update', 'reminder'],
      default: 'general',
    },
    notificationType: {
      type: String,
      enum: ['announcement', 'push_campaign', 'auto_event'],
      default: 'announcement',
    },
    targetAudience: {
      type: String,
      enum: ['all', 'classes', 'selected_users', 'individual', 'school', 'college'],
      default: 'all',
    },
    targetClasses: {
      type: [Number],
      default: [],
    },
    recipientUserIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    deepLink: {
      type: String,
      trim: true,
      default: '/dashboard/notifications',
    },
    isImportant: {
      type: Boolean,
      default: false,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    sendPush: {
      type: Boolean,
      default: true,
    },
    sendInApp: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: ['draft', 'scheduled', 'publishing', 'published', 'failed', 'archived'],
      default: 'draft',
    },
    scheduledFor: {
      type: Date,
      default: null,
    },
    sentAt: {
      type: Date,
      default: null,
    },
    dispatchLockId: {
      type: String,
      default: null,
    },
    dispatchLockedAt: {
      type: Date,
      default: null,
    },
    deliveryStats: {
      totalTargetedStudents: { type: Number, default: 0 },
      totalDeviceTokens: { type: Number, default: 0 },
      inAppCreated: { type: Number, default: 0 },
      pushAcceptedCount: { type: Number, default: 0 },
      pushFailedCount: { type: Number, default: 0 },
      invalidTokensRemoved: { type: Number, default: 0 },
      fcmConfigured: { type: Boolean, default: false },
    },
    deliveryErrors: {
      type: [deliveryErrorSchema],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

announcementSchema.index({ status: 1, scheduledFor: 1 });
announcementSchema.index({ isArchived: 1, createdAt: -1 });
announcementSchema.index({ category: 1, createdAt: -1 });

module.exports = mongoose.model('Announcement', announcementSchema);

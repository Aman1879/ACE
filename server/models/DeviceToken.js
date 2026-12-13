const mongoose = require('mongoose');

const deviceTokenSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    token: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    platform: {
      type: String,
      enum: ['android', 'ios', 'web'],
      default: 'android',
    },
    deviceId: {
      type: String,
      trim: true,
      default: '',
    },
    deviceName: {
      type: String,
      trim: true,
      default: '',
    },
    appVersion: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastSeenAt: {
      type: Date,
      default: Date.now,
    },
    invalidReason: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

deviceTokenSchema.index({ user: 1, isActive: 1 });
deviceTokenSchema.index({ platform: 1, isActive: 1 });

module.exports = mongoose.model('DeviceToken', deviceTokenSchema);

const mongoose = require('mongoose');

const schoolActivityConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    kind: {
      type: String,
      enum: ['daily_task', 'game', 'activity', 'material'],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    subjectKey: {
      type: String,
      trim: true,
      lowercase: true,
      default: 'all',
    },
    classNumbers: {
      type: [Number],
      default: [3, 4, 5, 6, 7, 8, 9, 10],
    },
    rewardCoins: {
      type: Number,
      default: 0,
      min: 0,
    },
    rewardXp: {
      type: Number,
      default: 0,
      min: 0,
    },
    target: {
      type: Number,
      default: 1,
      min: 1,
    },
    metric: {
      type: String,
      trim: true,
      default: 'custom',
    },
    config: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    order: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'published',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

schoolActivityConfigSchema.index({ kind: 1, status: 1, order: 1 });
schoolActivityConfigSchema.index({ classNumbers: 1, status: 1 });

module.exports = mongoose.model('SchoolActivityConfig', schoolActivityConfigSchema);

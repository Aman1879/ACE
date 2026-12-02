const mongoose = require('mongoose');

const claimedRewardSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    coins: { type: Number, default: 0 },
    xp: { type: Number, default: 0 },
    claimedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const schoolDailyProgressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    dateStr: {
      type: String,
      required: true, // YYYY-MM-DD (UTC / local unified date string)
    },
    loginMarked: {
      type: Boolean,
      default: false,
    },
    attendanceMarked: {
      type: Boolean,
      default: false,
    },
    attendanceAt: {
      type: Date,
    },
    problemsSolved: {
      type: Number,
      default: 0,
    },
    problemsBySubject: {
      maths: { type: Number, default: 0 },
      science: { type: Number, default: 0 },
      english: { type: Number, default: 0 },
      gk: { type: Number, default: 0 },
      bubbleGame: { type: Number, default: 0 },
      englishGame: { type: Number, default: 0 },
    },
    tasksAddedToday: {
      type: Number,
      default: 0,
    },
    gamesPlayed: {
      type: Number,
      default: 0,
    },
    bestBubbleScore: {
      type: Number,
      default: 0,
    },
    claimedRewards: [claimedRewardSchema],
  },
  { timestamps: true }
);

schoolDailyProgressSchema.index({ user: 1, dateStr: 1 }, { unique: true });

module.exports = mongoose.model('SchoolDailyProgress', schoolDailyProgressSchema);

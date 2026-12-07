const mongoose = require('mongoose');

const schoolGameSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    classNumber: {
      type: Number,
      required: true,
    },
    subjectKey: {
      type: String,
      required: true,
      lowercase: true,
    },
    gameId: {
      type: String,
      required: true,
      trim: true,
    },
    gameTitle: {
      type: String,
      required: true,
      trim: true,
    },
    score: {
      type: Number,
      default: 0,
    },
    totalQuestions: {
      type: Number,
      default: 1,
    },
    accuracy: {
      type: Number,
      default: 100,
    },
    durationSec: {
      type: Number,
      default: 12,
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed'],
      default: 'completed',
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

schoolGameSessionSchema.index({ user: 1, gameId: 1, createdAt: -1 });

module.exports = mongoose.model('SchoolGameSession', schoolGameSessionSchema);

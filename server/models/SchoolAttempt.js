const mongoose = require('mongoose');

const schoolAttemptSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SchoolQuestion',
    },
    questionCode: {
      type: String,
      trim: true,
    },
    classNumber: {
      type: Number,
      required: true,
    },
    board: {
      type: String,
      default: 'CBSE',
    },
    subjectKey: {
      type: String,
      required: true,
      lowercase: true,
    },
    chapter: {
      type: String,
      default: 'General Practice',
    },
    topic: {
      type: String,
      default: 'General',
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'easy',
    },
    questionType: {
      type: String,
      default: 'mcq',
    },
    submittedAnswer: {
      type: mongoose.Schema.Types.Mixed,
    },
    isCorrect: {
      type: Boolean,
      required: true,
    },
    timeSpentSec: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

schoolAttemptSchema.index({ user: 1, classNumber: 1, subjectKey: 1, createdAt: -1 });
schoolAttemptSchema.index({ user: 1, question: 1, isCorrect: 1 });
schoolAttemptSchema.index({ user: 1, classNumber: 1, isCorrect: 1 });
schoolAttemptSchema.index({ user: 1, topic: 1 });

module.exports = mongoose.model('SchoolAttempt', schoolAttemptSchema);

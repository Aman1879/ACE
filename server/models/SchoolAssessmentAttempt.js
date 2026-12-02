const mongoose = require('mongoose');

const assessmentAnswerSchema = new mongoose.Schema(
  {
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolQuestion' },
    problemNumber: { type: Number },
    submittedAnswer: { type: String, default: '' },
    isCorrect: { type: Boolean, default: false },
  },
  { _id: false }
);

const schoolAssessmentAttemptSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    classNumber: { type: Number, required: true, index: true },
    assessmentId: { type: String, required: true },
    title: { type: String, required: true },
    subjectKey: { type: String, default: 'all' },
    totalQuestions: { type: Number, required: true },
    correctCount: { type: Number, required: true },
    accuracy: { type: Number, required: true },
    durationSec: { type: Number, default: 0 },
    coinsEarned: { type: Number, default: 0 },
    proctoredCamera: { type: Boolean, default: true },
    fullscreenEnforced: { type: Boolean, default: true },
    exitReason: {
      type: String,
      enum: ['submitted', 'fullscreen_exit', 'back_navigation', 'tab_switch', 'time_up'],
      default: 'submitted',
    },
    answersSummary: [assessmentAnswerSchema],
  },
  { timestamps: true }
);

schoolAssessmentAttemptSchema.index({ user: 1, classNumber: 1, createdAt: -1 });

module.exports = mongoose.model('SchoolAssessmentAttempt', schoolAssessmentAttemptSchema);

const mongoose = require('mongoose');

const schoolQuestionSchema = new mongoose.Schema(
  {
    questionCode: {
      type: String,
      unique: true,
      required: true,
      trim: true,
    },
    problemNumber: {
      type: Number,
      default: 1,
    },
    acceptanceRate: {
      type: Number,
      default: 72.5,
    },
    classNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    board: {
      type: String,
      default: 'CBSE',
      trim: true,
    },
    curriculumVersion: {
      type: String,
      default: '2026.1-NCERT',
      trim: true,
    },
    subjectKey: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    chapter: {
      type: String,
      required: true,
      trim: true,
    },
    topic: {
      type: String,
      required: true,
      trim: true,
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'easy',
    },
    questionType: {
      type: String,
      enum: [
        'mcq',
        'fill_blank',
        'true_false',
        'ordering',
        'numerical',
        'word_problem',
        'match',
        'sentence_fix',
      ],
      default: 'mcq',
    },
    question: {
      type: String,
      required: true,
      trim: true,
    },
    options: [{ type: String }],
    // Structured payload for match pairs / word tiles / sentence builder without leaking answer order
    structuredContent: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    // Strictly hidden on unsubmitted fetches via select: false
    correctAnswer: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
      select: false,
    },
    explanation: {
      type: String,
      default: '',
      trim: true,
    },
    marks: {
      type: Number,
      default: 1,
    },
    isPremium: {
      type: Boolean,
      default: false,
    },
    language: {
      type: String,
      default: 'en',
    },
    sourceRef: {
      type: String,
      default: 'ACE-NCERT-Aligned',
    },
    status: {
      type: String,
      enum: ['draft', 'reviewed', 'published', 'archived'],
      default: 'published',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    timesAttempted: {
      type: Number,
      default: 0,
    },
    timesCorrect: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

schoolQuestionSchema.index({
  classNumber: 1,
  board: 1,
  subjectKey: 1,
  chapter: 1,
  difficulty: 1,
  status: 1,
});
schoolQuestionSchema.index({ classNumber: 1, status: 1, problemNumber: 1 });
schoolQuestionSchema.index({ classNumber: 1, difficulty: 1 });

module.exports = mongoose.model('SchoolQuestion', schoolQuestionSchema);

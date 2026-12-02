const mongoose = require('mongoose');

const chapterSchema = new mongoose.Schema(
  {
    chapterNo: { type: Number, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    topics: [{ type: String, trim: true }],
    learningObjectives: [{ type: String, trim: true }],
    difficultyRange: {
      type: String,
      default: 'easy-hard',
    },
    isActive: { type: Boolean, default: true },
  },
  { _id: false }
);

const curriculumCatalogSchema = new mongoose.Schema(
  {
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
    classNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    subjectKey: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    subjectName: {
      type: String,
      required: true,
      trim: true,
    },
    language: {
      type: String,
      default: 'en',
    },
    isOptional: {
      type: Boolean,
      default: false,
    },
    iconKey: {
      type: String,
      default: 'book',
    },
    chapters: [chapterSchema],
    status: {
      type: String,
      enum: ['draft', 'reviewed', 'published'],
      default: 'published',
    },
  },
  { timestamps: true }
);

curriculumCatalogSchema.index(
  { board: 1, curriculumVersion: 1, classNumber: 1, subjectKey: 1 },
  { unique: true }
);

module.exports = mongoose.model('CurriculumCatalog', curriculumCatalogSchema);

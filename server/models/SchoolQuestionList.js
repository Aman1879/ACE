const mongoose = require('mongoose');

const schoolQuestionListSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    classNumber: { type: Number, required: true, index: true },
    slug: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 60 },
    iconType: { type: String, enum: ['star', 'list', 'bookmark'], default: 'star' },
    isPrivate: { type: Boolean, default: true },
    isDefault: { type: Boolean, default: false },
    questions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'SchoolQuestion' }],
  },
  { timestamps: true }
);

schoolQuestionListSchema.index({ user: 1, classNumber: 1, slug: 1 }, { unique: true });

module.exports = mongoose.model('SchoolQuestionList', schoolQuestionListSchema);

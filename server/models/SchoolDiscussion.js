const mongoose = require('mongoose');

const discussionCommentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, required: true, trim: true },
    authorClass: { type: Number, default: 5 },
    text: { type: String, required: true, trim: true, maxlength: 1500 },
  },
  { timestamps: true }
);

const schoolDiscussionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    authorName: { type: String, required: true, trim: true },
    authorClass: { type: Number, default: 5 },
    classNumber: { type: Number, required: true, index: true },
    category: {
      type: String,
      enum: ['For You', 'Problem Help', 'Maths & Science', 'Study Tips', 'Exam Doubt', 'Feedback'],
      default: 'Problem Help',
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    content: { type: String, required: true, trim: true, maxlength: 4000 },
    tags: [{ type: String, trim: true }],
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolQuestion', default: null },
    problemNumber: { type: Number, default: null },
    problemTitle: { type: String, default: '' },
    upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    views: { type: Number, default: 1 },
    comments: [discussionCommentSchema],
    isSeeded: { type: Boolean, default: false },
  },
  { timestamps: true }
);

schoolDiscussionSchema.index({ classNumber: 1, createdAt: -1 });
schoolDiscussionSchema.index({ problemId: 1, createdAt: -1 });

module.exports = mongoose.model('SchoolDiscussion', schoolDiscussionSchema);

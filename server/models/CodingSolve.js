const mongoose = require('mongoose');

const codingSolveSchema = new mongoose.Schema(
  {
    user: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'User',
      required: true,
    },
    platform: {
      type:    String,
      enum:    ['LeetCode', 'GeeksforGeeks', 'HackerRank', 'CodeChef', 'Codeforces', 'Other'],
      default: 'LeetCode',
    },
    title: {
      type:     String,
      required: [true, 'Problem title is required'],
      trim:     true,
      maxlength: [180, 'Title cannot exceed 180 characters'],
    },
    problemUrl: { type: String, trim: true, default: '' },
    difficulty: {
      type:    String,
      enum:    ['Easy', 'Medium', 'Hard'],
      default: 'Medium',
    },
    topic:  { type: String, trim: true, default: 'General' },
    notes:  { type: String, trim: true, default: '' },
    solvedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

codingSolveSchema.index({ user: 1, solvedAt: -1 });
codingSolveSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('CodingSolve', codingSolveSchema);

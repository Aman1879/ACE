const mongoose = require('mongoose');

const schoolStudyPlanEnrollmentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    planId: { type: String, required: true },
    classNumber: { type: Number, required: true, index: true },
  },
  { timestamps: true }
);

schoolStudyPlanEnrollmentSchema.index(
  { user: 1, classNumber: 1, planId: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  'SchoolStudyPlanEnrollment',
  schoolStudyPlanEnrollmentSchema
);

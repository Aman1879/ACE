const mongoose = require('mongoose');

const profileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    avatar:         { type: String },
    headline:       { type: String, trim: true, maxlength: [160, 'Headline cannot exceed 160 characters'] },
    bio:            { type: String, maxlength: [500, 'Bio cannot exceed 500 characters'] },
    gender:         { type: String, trim: true, default: '' },
    birthday:       { type: String, trim: true, default: '' },
    dateOfBirth:    { type: String, trim: true, default: '' },
    phone:          { type: String, trim: true },
    studentType:    { type: String, enum: ['college', 'school'], trim: true, default: 'college' },
    college:        { type: String, trim: true },
    grade:          { type: String, trim: true },
    section:        { type: String, trim: true },
    rollNumber:     { type: String, trim: true },
    admissionNumber:{ type: String, trim: true },
    academicYear:   { type: String, trim: true },
    board:          { type: String, trim: true },
    academicMarks:  { type: String, trim: true },
    cgpa:           { type: String, trim: true },
    careerTrack:    { type: String, trim: true },
    semester:       { type: String, trim: true },
    guardianName:   { type: String, trim: true },
    parentPhone:    { type: String, trim: true },
    parentEmail:    { type: String, trim: true },
    emergencyContact: { type: String, trim: true },
    state:          { type: String, trim: true },
    city:           { type: String, trim: true },
    degree:         { type: String, trim: true },
    branch:         { type: String, trim: true },
    graduationYear: { type: mongoose.Schema.Types.Mixed },
    skills: { type: [String], default: [] },
    careerInterests: { type: [String], default: [] },
    github: { type: String, trim: true },
    linkedin: { type: String, trim: true },
    portfolio: { type: String, trim: true },
    twitter: { type: String, trim: true },
    timezone: { type: String, default: 'Asia/Kolkata' },
    portfolioTheme: { type: String, enum: ['light', 'dark'], default: 'light' },
    isPublic: { type: Boolean, default: true },
    showEmail: { type: Boolean, default: false },
    location: { type: String, trim: true },

    // Section visibility controls
    showProjects: { type: Boolean, default: true },
    showCertificates: { type: Boolean, default: true },
    showAchievements: { type: Boolean, default: true },
    showCoding: { type: Boolean, default: true },
    showInternships: { type: Boolean, default: true },
    showResume: { type: Boolean, default: false },
  },
  { timestamps: true }
);

profileSchema.pre('validate', function (next) {
  if (this.studentType !== undefined && this.studentType !== null) {
    const clean = String(this.studentType).toLowerCase();
    this.studentType = clean.includes('school') ? 'school' : 'college';
  }
  next();
});

profileSchema.index({ isPublic: 1, studentType: 1, grade: 1 });
profileSchema.index({ college: 1 });
profileSchema.index({ branch: 1 });

module.exports = mongoose.model('Profile', profileSchema);

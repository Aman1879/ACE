const mongoose  = require('mongoose');
const bcrypt    = require('bcryptjs');
const jwt       = require('jsonwebtoken');

const userSchema = new mongoose.Schema(
  {
    name: {
      type:     String,
      required: [true, 'Name is required'],
      trim:     true,
    },
    email: {
      type:      String,
      required:  [true, 'Email is required'],
      unique:    true,
      lowercase: true,
      trim:      true,
      match:     [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    password: {
      type:     String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select:   false,
    },
    role: {
      type:    String,
      enum:    ['student', 'admin', 'super_admin'],
      default: 'student',
    },
    studentType: {
      type:    String,
      enum:    ['college', 'school'],
      trim:    true,
      default: 'college',
    },
    avatar: {
      type:    String,
      default: '',
    },
    rewardedPlatforms: {
      type:    [String],
      default: [],
    },
    tokenVersion: {
      type:    Number,
      default: 0,
    },
    emailVerified: {
      type:    Boolean,
      default: false,
    },
    username: {
      type:   String,
      unique: true,
      trim:   true,
    },
    aceId: {
      type:   String,
      unique: true,
      sparse: true,
      trim:   true,
    },
    isActive: {
      type:    Boolean,
      default: true,
    },
    isBlocked: {
      type:    Boolean,
      default: false,
    },
    blockReason: {
      type:    String,
      trim:    true,
      default: '',
    },
    blockedAt: {
      type: Date,
      default: null,
    },
    blockedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  'User',
      default: null,
    },
    isDeleted: {
      type:    Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  'User',
      default: null,
    },
    lastLoginAt: {
      type: Date,
    },
    xp: {
      type:    Number,
      default: 0,
    },
    level: {
      type:    Number,
      default: 1,
    },
    levelName: {
      type:    String,
      default: 'Beginner',
    },
    tokenBalance: {
      type:    Number,
      default: 0,
    },
    totalTokensEarned: {
      type:    Number,
      default: 0,
    },
    streak: {
      type:    Number,
      default: 1,
    },
    profileCompleted: {
      type:    Boolean,
      default: false,
    },
    profileCompletionPercent: {
      type:    Number,
      default: 0,
    },
    subscription: {
      plan: {
        type: String,
        enum: ['free', 'monthly', 'yearly'],
        default: 'free',
      },
      status: {
        type: String,
        enum: ['inactive', 'active', 'cancelled'],
        default: 'inactive',
      },
      startedAt: { type: Date, default: null },
      expiresAt: { type: Date, default: null },
    },
    resetPasswordOtpHash: {
      type:   String,
      select: false,
    },
    resetPasswordTokenHash: {
      type:   String,
      select: false,
    },
    resetPasswordExpiresAt: {
      type:   Date,
      select: false,
    },
    resetPasswordAttempts: {
      type:    Number,
      default: 0,
      select:  false,
    },
  },
  { timestamps: true }
);

// ─── Pre-validate: normalize studentType ─────────────────────────────────────
userSchema.pre('validate', function (next) {
  if (this.studentType !== undefined && this.studentType !== null) {
    const clean = String(this.studentType).toLowerCase();
    this.studentType = clean.includes('school') ? 'school' : 'college';
  }
  next();
});

// ─── Pre-save: hash password ─────────────────────────────────────────────────
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.index({ xp: -1 });
userSchema.index({ tokenBalance: -1 });
userSchema.index({ streak: -1 });
userSchema.index({ studentType: 1, isActive: 1, xp: -1 });
userSchema.index({ role: 1, isDeleted: 1, isBlocked: 1 });
userSchema.index({ createdAt: -1 });

// ─── Instance method: comparePassword ───────────────────────────────────────
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// ─── Instance method: getSignedJWT ──────────────────────────────────────────
userSchema.methods.getSignedJWT = function () {
  const secret = process.env.JWT_SECRET || (process.env.NODE_ENV !== 'production' ? 'ace_secret_dev_key' : null);
  if (!secret) {
    throw new Error('JWT_SECRET environment variable must be set in production.');
  }
  return jwt.sign(
    { id: this._id, role: this.role, tv: this.tokenVersion || 0 },
    secret,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

module.exports = mongoose.model('User', userSchema);

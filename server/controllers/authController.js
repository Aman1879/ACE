const crypto                  = require('crypto');
const { validationResult }  = require('express-validator');
const User                  = require('../models/User');
const Profile               = require('../models/Profile');
const Streak                = require('../models/Streak');
const Achievement           = require('../models/Achievement');
const EmailVerification     = require('../models/EmailVerification');
const { generateSlug }      = require('../utils/slugGenerator');
const {
  sendVerificationOtpEmail,
  sendPasswordResetEmail,
} = require('../utils/emailService');
const { awardXP, awardTokens, checkBadgeUnlocks } = require('../utils/rewardEngine');
const { checkAndSyncStreak, getTodayStr } = require('../utils/streakEngine');
const { ensureUserAceId } = require('../utils/aceIdGenerator');
const { validateExplicitSchoolClass } = require('../utils/schoolClass');
const { createNotification }= require('../utils/notificationService');
const { successResponse, errorResponse } = require('../utils/apiResponse');

const hashOtpCode = (code) =>
  crypto.createHash('sha256').update(String(code).trim()).digest('hex');

// ─── Helper: send token response ─────────────────────────────────────────────
const sendTokenResponse = (user, statusCode, res, message = 'Success') => {
  const token = user.getSignedJWT();
  const cookieOptions = {
    expires:  new Date(Date.now() + (process.env.JWT_COOKIE_EXPIRE || 7) * 24 * 60 * 60 * 1000),
    httpOnly: true,
    secure:   process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  };
  res.cookie('ace_token', token, cookieOptions);
  return res.status(statusCode).json({
    success: true,
    message,
    token,
    data: {
      _id:                     user._id,
      name:                    user.name,
      email:                   user.email,
      username:                user.username,
      aceId:                   user.aceId,
      role:                    user.role,
      studentType:             user.studentType || 'college',
      emailVerified:           !!user.emailVerified,
      xp:                      user.xp,
      level:                   user.level,
      levelName:               user.levelName,
      tokenBalance:            user.tokenBalance,
      streak:                  user.streak || 1,
      profileCompleted:        user.profileCompleted,
      profileCompletionPercent:user.profileCompletionPercent,
      subscription:            user.subscription || { plan: 'free', status: 'inactive' },
    },
  });
};

// ─── @route  POST /api/auth/send-verification-code ──────────────────────────
exports.sendVerificationCode = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, errors.array()[0]?.msg || 'Valid email is required', 400, errors.array());
    }

    const email = String(req.body.email || '').trim().toLowerCase();
    const name = String(req.body.name || '').trim();

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return errorResponse(res, 'An account with this email already exists. Please sign in instead.', 400);
    }

    const otpCode = String(crypto.randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await EmailVerification.findOneAndUpdate(
      { email },
      {
        email,
        codeHash: hashOtpCode(otpCode),
        expiresAt,
        verified: false,
        verificationToken: null,
        attempts: 0,
      },
      { upsert: true, new: true }
    );

    const emailResult = await sendVerificationOtpEmail({ to: email, name, code: otpCode });

    const payload = {
      email,
      expiresInSeconds: 600,
      deliveryMode: emailResult.deliveryMode,
      ...(emailResult.previewUrl ? { previewUrl: emailResult.previewUrl } : {}),
      // In local development only (when SMTP isn't active), expose sandboxCode for dev testing
      ...(emailResult.deliveryMode !== 'smtp' &&
      process.env.NODE_ENV === 'development' &&
      process.env.ENABLE_OTP_SANDBOX !== 'false'
        ? { sandboxCode: otpCode }
        : {}),
    };

    const msg =
      emailResult.deliveryMode === 'smtp'
        ? `Verification code sent to ${email}`
        : `Verification code generated for ${email} (${emailResult.deliveryMode} mode)`;

    return successResponse(res, payload, msg);
  } catch (err) {
    next(err);
  }
};

// ─── @route  POST /api/auth/verify-email-code ────────────────────────────────
exports.verifyEmailCode = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, errors.array()[0]?.msg || 'Email and 6-digit code are required', 400, errors.array());
    }

    const email = String(req.body.email || '').trim().toLowerCase();
    const code = String(req.body.code || '').trim();

    const record = await EmailVerification.findOne({ email });
    if (!record) {
      return errorResponse(res, 'No active verification code found. Please request a new code.', 400);
    }
    if (record.expiresAt < new Date()) {
      return errorResponse(res, 'Verification code has expired. Please request a new code.', 400);
    }
    if (record.attempts >= 5) {
      return errorResponse(res, 'Too many failed attempts. Please request a fresh verification code.', 429);
    }

    if (hashOtpCode(code) !== record.codeHash) {
      record.attempts += 1;
      await record.save();
      return errorResponse(res, 'Invalid verification code. Please check and try again.', 400);
    }

    const verificationToken = crypto.randomBytes(24).toString('hex');
    record.verified = true;
    record.verificationToken = verificationToken;
    record.expiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await record.save();

    return successResponse(res, { email, verified: true, verificationToken }, 'Email verified successfully!');
  } catch (err) {
    next(err);
  }
};

// ─── @route  POST /api/auth/register ─────────────────────────────────────────
exports.register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const {
      name,
      email,
      password,
      verificationToken,
      studentType = 'college',
      college,
      schoolName,
      grade,
      board,
      academicMarks,
      state,
      city,
      degree,
      branch,
      graduationYear,
      initialAchievements,
    } = req.body;

    const normalizedEmail = String(email || '').trim().toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return errorResponse(res, 'An account with this email already exists', 400);
    }

    // Enforce email OTP verification before creating account
    const verRecord = await EmailVerification.findOne({
      email: normalizedEmail,
      verified: true,
      verificationToken,
    });
    if (!verRecord || verRecord.expiresAt < new Date()) {
      return errorResponse(
        res,
        'Please verify your email address using the 6-digit code before registering.',
        400
      );
    }

    const username = await generateSlug(name, User);
    const resolvedStudentType = String(studentType || 'college').trim() || 'college';
    const isSchool = resolvedStudentType.toLowerCase().includes('school');
    let resolvedSchoolClass = null;
    if (isSchool) {
      const gradeCheck = validateExplicitSchoolClass(grade);
      if (!gradeCheck.ok) {
        return errorResponse(res, gradeCheck.message, 400);
      }
      resolvedSchoolClass = gradeCheck.classNumber;
    }
    const resolvedInstitution = isSchool
      ? String(schoolName || college || '').trim()
      : String(college || schoolName || '').trim();
    const resolvedLocation =
      [city, state].filter(Boolean).join(', ') + (city || state ? ', India' : '');

    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      username,
      studentType: resolvedStudentType,
      emailVerified: true,
    });

    await ensureUserAceId(user);

    // Create companion Profile with full school/college & location metadata
    const today = getTodayStr();
    await Profile.create({
      user: user._id,
      studentType: resolvedStudentType,
      college: resolvedInstitution,
      grade: isSchool ? String(resolvedSchoolClass) : '',
      board: isSchool ? String(board || 'CBSE').trim() || 'CBSE' : '',
      academicMarks: String(academicMarks || '').trim(),
      state: String(state || '').trim(),
      city: String(city || '').trim(),
      location: resolvedLocation,
      degree: isSchool ? `Class ${resolvedSchoolClass}` : String(degree || ''),
      branch: isSchool ? String(board || 'School Track') : String(branch || ''),
      graduationYear: graduationYear ? graduationYear : isSchool ? null : 2026,
    });

    await Streak.create({
      user:             user._id,
      currentStreak:    1,
      longestStreak:    1,
      lastActivityDate: today,
      totalActiveDays:  1,
      activityLog:      [{ date: today, activities: ['genesis_kit'] }],
    });

    // Welcome rewards (Genesis Welcome Kit: +100 XP, 50 ACE Coins, Day 1 Streak)
    await awardXP(user._id, 'welcome');
    await awardTokens(user._id, 'welcome');

    // Save initial academic achievements added during registration cleanly
    if (Array.isArray(initialAchievements) && initialAchievements.length > 0) {
      const cleanAchievements = initialAchievements
        .filter((a) => a && String(a.title || '').trim())
        .slice(0, 5);
      for (const ach of cleanAchievements) {
        await Achievement.create({
          user: user._id,
          title: String(ach.title).trim(),
          category: ach.category || 'Academic',
          position: String(ach.position || '').trim(),
          organization: String(ach.organization || resolvedInstitution || '').trim(),
          description: String(ach.description || '').trim(),
          date: ach.date ? new Date(ach.date) : new Date(),
          isPublic: true,
        });
        await awardXP(user._id, 'add_achievement');
        await awardTokens(user._id, 'add_achievement');
      }
    }

    // Consume verification token
    await EmailVerification.deleteOne({ _id: verRecord._id });

    // Welcome notification
    await createNotification(
      user._id,
      'welcome',
      'Welcome to ACE! 🎉',
      `Hey ${user.name}, welcome to the Academic & Career Engine! Start by exploring your ${
        isSchool ? 'School Track & Achievements' : 'Dashboard'
      }.`,
      {}
    );

    // Check badge unlocks
    await checkBadgeUnlocks(user._id);

    // Reload user for updated XP/tokens
    const freshUser = await User.findById(user._id);
    return sendTokenResponse(freshUser, 201, res, 'Registration successful');
  } catch (err) {
    next(err);
  }
};

// ─── @route  POST /api/auth/login ────────────────────────────────────────────
exports.login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return errorResponse(res, 'Invalid credentials', 401);
    }

    if (user.isDeleted) {
      return errorResponse(res, 'This account has been removed. Please contact support.', 403);
    }

    if (user.isBlocked) {
      return errorResponse(
        res,
        user.blockReason ? `Account blocked: ${user.blockReason}` : 'Your account has been blocked by ACE administration.',
        403
      );
    }

    if (!user.isActive) {
      return errorResponse(res, 'Account has been deactivated. Please contact support.', 403);
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return errorResponse(res, 'Invalid credentials', 401);
    }

    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });
    if (!user.aceId) {
      await ensureUserAceId(user);
    }

    // Check, continue or reset streak on daily login (students only)
    if (user.role === 'student') {
      await checkAndSyncStreak(user._id, true);
    }
    const freshUser = await User.findById(user._id);

    return sendTokenResponse(freshUser, 200, res, 'Login successful');
  } catch (err) {
    next(err);
  }
};

// ─── @route  POST /api/auth/logout ───────────────────────────────────────────
exports.logout = async (req, res) => {
  try {
    let token = null;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.ace_token) {
      token = req.cookies.ace_token;
    }

    if (token && token !== 'none') {
      const jwt = require('jsonwebtoken');
      const { getJwtSecret } = require('../middleware/auth');
      try {
        const decoded = jwt.verify(token, getJwtSecret());
        if (decoded?.id) {
          await User.findByIdAndUpdate(decoded.id, { $inc: { tokenVersion: 1 } });
          if (req.body?.fcmToken) {
            const DeviceToken = require('../models/DeviceToken');
            await DeviceToken.deleteOne({
              user: decoded.id,
              token: String(req.body.fcmToken).trim(),
            });
          }
        }
      } catch (_err) {
        // Token may already be expired/invalid — continue clearing cookie cleanly
      }
    }
  } catch (_outer) {
    // Non-fatal logout guard
  }

  res.cookie('ace_token', 'none', {
    expires:  new Date(Date.now() + 1000),
    httpOnly: true,
    secure:   process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  });
  return successResponse(res, null, 'Logged out successfully');
};

// ─── @route  GET /api/auth/me ────────────────────────────────────────────────
exports.getMe = async (req, res, next) => {
  try {
    await checkAndSyncStreak(req.user.id, true);
    let user = await User.findById(req.user.id);
    if (user && !user.aceId) {
      await ensureUserAceId(user);
      user = await User.findById(req.user.id);
    }
    const profile = await Profile.findOne({ user: req.user.id });
    const userObj = user ? user.toObject() : {};
    if (!userObj.avatar && profile?.avatar) {
      userObj.avatar = profile.avatar;
    }
    return successResponse(res, { ...userObj, profile }, 'User fetched successfully');
  } catch (err) {
    next(err);
  }
};

// ─── @route  POST /api/auth/forgot-password ──────────────────────────────────
exports.forgotPassword = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, errors.array()[0]?.msg || 'Valid email is required', 400, errors.array());
    }

    const email = String(req.body.email || '').trim().toLowerCase();
    const user = await User.findOne({ email });

    if (!user) {
      // Security: avoid revealing whether an account exists for unverified inquiries
      return successResponse(
        res,
        { email, expiresInSeconds: 900, deliveryMode: 'smtp' },
        'If an account exists with this email, a recovery code and reset link have been sent.'
      );
    }

    const otpCode = String(crypto.randomInt(100000, 1000000));
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    user.resetPasswordOtpHash = hashOtpCode(otpCode);
    user.resetPasswordTokenHash = hashOtpCode(resetToken);
    user.resetPasswordExpiresAt = expiresAt;
    user.resetPasswordAttempts = 0;
    await user.save({ validateBeforeSave: false });

    const clientBaseUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
    const resetUrl = `${clientBaseUrl}/reset-password/${resetToken}`;

    const emailResult = await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      code: otpCode,
      resetUrl,
    });

    const payload = {
      email: user.email,
      expiresInSeconds: 900,
      deliveryMode: emailResult.deliveryMode,
      ...(emailResult.previewUrl ? { previewUrl: emailResult.previewUrl } : {}),
      ...(emailResult.deliveryMode !== 'smtp' &&
      process.env.NODE_ENV === 'development' &&
      process.env.ENABLE_OTP_SANDBOX !== 'false'
        ? { sandboxCode: otpCode }
        : {}),
    };

    const msg =
      emailResult.deliveryMode === 'smtp'
        ? `If an account exists with this email, a recovery code and reset link have been sent.`
        : `Recovery code generated for ${user.email}`;

    return successResponse(res, payload, msg);
  } catch (err) {
    next(err);
  }
};

// Helper to apply a new password, revoke existing JWTs, and clear reset fields cleanly
const applyPasswordReset = async (user, newPassword) => {
  user.password = newPassword;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  user.resetPasswordOtpHash = undefined;
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  user.resetPasswordAttempts = 0;
  await user.save();
};

// ─── @route  POST /api/auth/reset-password-otp ────────────────────────────────
exports.resetPasswordWithOtp = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, errors.array()[0]?.msg || 'Valid inputs required', 400, errors.array());
    }

    const email = String(req.body.email || '').trim().toLowerCase();
    const code = String(req.body.code || '').trim();
    const { newPassword } = req.body;

    const user = await User.findOne({ email }).select(
      '+password +resetPasswordOtpHash +resetPasswordExpiresAt +resetPasswordAttempts'
    );

    if (!user || !user.resetPasswordOtpHash || !user.resetPasswordExpiresAt) {
      return errorResponse(res, 'No active password reset request found. Please request a new code.', 400);
    }

    if (user.resetPasswordExpiresAt < new Date()) {
      return errorResponse(res, 'Your recovery code has expired. Please request a fresh one.', 400);
    }

    if ((user.resetPasswordAttempts || 0) >= 5) {
      return errorResponse(res, 'Too many invalid attempts. Please request a fresh recovery code.', 429);
    }

    if (hashOtpCode(code) !== user.resetPasswordOtpHash) {
      user.resetPasswordAttempts = (user.resetPasswordAttempts || 0) + 1;
      await user.save({ validateBeforeSave: false });
      return errorResponse(res, 'Invalid recovery code. Please check and try again.', 400);
    }

    await applyPasswordReset(user, newPassword);
    return successResponse(res, null, 'Password updated successfully! You can now sign in with your new password.');
  } catch (err) {
    next(err);
  }
};

// ─── @route  PUT /api/auth/reset-password/:token ─────────────────────────────
exports.resetPassword = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, errors.array()[0]?.msg || 'New password must be at least 6 characters', 400, errors.array());
    }

    const rawToken = String(req.params.token || '').trim();
    const tokenHash = hashOtpCode(rawToken);
    const { newPassword } = req.body;

    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: { $gt: new Date() },
    }).select('+password +resetPasswordTokenHash +resetPasswordExpiresAt');

    if (!user) {
      return errorResponse(res, 'This password reset link is invalid or has expired. Please request a new one.', 400);
    }

    await applyPasswordReset(user, newPassword);
    return successResponse(res, null, 'Password updated successfully! You can now sign in with your new password.');
  } catch (err) {
    next(err);
  }
};

// ─── @route  PUT /api/auth/change-password ───────────────────────────────────
exports.changePassword = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id).select('+password');
    if (!user) {
      return errorResponse(res, 'User not found', 404);
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return errorResponse(res, 'Current password is incorrect', 401);
    }

    user.password = newPassword;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    return successResponse(res, null, 'Password changed successfully');
  } catch (err) {
    next(err);
  }
};

// ─── @route  DELETE /api/auth/me ─────────────────────────────────────────────
exports.deleteMyAccount = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const password = String(req.body?.password || '');
    if (!password) {
      return errorResponse(res, 'Please enter your current password to confirm account deletion.', 400);
    }

    const user = await User.findById(userId).select('+password');
    if (!user) {
      return errorResponse(res, 'User not found', 404);
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return errorResponse(res, 'Incorrect password. Account deletion cancelled.', 401);
    }

    const CodingProfile = require('../models/CodingProfile');
    const CodingSolve = require('../models/CodingSolve');
    const Project = require('../models/Project');
    const Certificate = require('../models/Certificate');
    const Goal = require('../models/Goal');
    const Internship = require('../models/Internship');
    const PlacementApplication = require('../models/PlacementApplication');
    const Note = require('../models/Note');
    const Resume = require('../models/Resume');
    const Skill = require('../models/Skill');
    const StoreOrder = require('../models/StoreOrder');
    const TokenTransaction = require('../models/TokenTransaction');
    const XPTransaction = require('../models/XPTransaction');
    const Notification = require('../models/Notification');
    const UserBadge = require('../models/UserBadge');
    const SchoolAttempt = require('../models/SchoolAttempt');
    const SchoolAssessmentAttempt = require('../models/SchoolAssessmentAttempt');
    const SchoolDailyProgress = require('../models/SchoolDailyProgress');
    const SchoolDiscussion = require('../models/SchoolDiscussion');
    const SchoolGameSession = require('../models/SchoolGameSession');
    const SchoolQuestionList = require('../models/SchoolQuestionList');
    const SchoolStudyPlanEnrollment = require('../models/SchoolStudyPlanEnrollment');
    const DeviceToken = require('../models/DeviceToken');

    await Promise.all([
      Profile.deleteMany({ user: userId }),
      Streak.deleteMany({ user: userId }),
      Achievement.deleteMany({ user: userId }),
      CodingProfile.deleteMany({ user: userId }),
      CodingSolve.deleteMany({ user: userId }),
      Project.deleteMany({ user: userId }),
      Certificate.deleteMany({ user: userId }),
      Goal.deleteMany({ user: userId }),
      Internship.deleteMany({ user: userId }),
      PlacementApplication.deleteMany({ user: userId }),
      Note.deleteMany({ user: userId }),
      Resume.deleteMany({ user: userId }),
      Skill.deleteMany({ user: userId }),
      StoreOrder.deleteMany({ user: userId }),
      TokenTransaction.deleteMany({ user: userId }),
      XPTransaction.deleteMany({ user: userId }),
      Notification.deleteMany({ user: userId }),
      UserBadge.deleteMany({ user: userId }),
      SchoolAttempt.deleteMany({ user: userId }),
      SchoolAssessmentAttempt.deleteMany({ user: userId }),
      SchoolDailyProgress.deleteMany({ user: userId }),
      SchoolDiscussion.deleteMany({ user: userId }),
      SchoolGameSession.deleteMany({ user: userId }),
      SchoolQuestionList.deleteMany({ user: userId }),
      SchoolStudyPlanEnrollment.deleteMany({ user: userId }),
      DeviceToken.deleteMany({ user: userId }),
      EmailVerification.deleteMany({ email: user.email }),
    ]);

    await User.deleteOne({ _id: userId });

    res.cookie('ace_token', 'none', {
      expires: new Date(Date.now() + 1000),
      httpOnly: true,
    });

    return successResponse(res, null, 'Account and associated student records permanently deleted.');
  } catch (err) {
    next(err);
  }
};

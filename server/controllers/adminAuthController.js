const User = require('../models/User');
const Profile = require('../models/Profile');
const AuditLog = require('../models/AuditLog');
const { isAdminRole } = require('../middleware/admin');
const { recordAuditLog } = require('../utils/auditLogger');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/apiResponse');

const buildCookieOptions = () => ({
  expires: new Date(Date.now() + (Number(process.env.JWT_COOKIE_EXPIRE) || 7) * 24 * 60 * 60 * 1000),
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
});

// ─── POST /api/admin/auth/login ─────────────────────────────────────────────
exports.adminLogin = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return errorResponse(res, 'Email and password are required', 400);
    }

    const adminUser = await User.findOne({ email }).select('+password');
    if (!adminUser || !isAdminRole(adminUser.role)) {
      return errorResponse(res, 'Invalid administrator credentials', 401);
    }

    if (adminUser.isDeleted || adminUser.isBlocked || !adminUser.isActive) {
      return errorResponse(res, 'This administrator account is disabled or blocked.', 403);
    }

    const isMatch = await adminUser.comparePassword(password);
    if (!isMatch) {
      return errorResponse(res, 'Invalid administrator credentials', 401);
    }

    adminUser.lastLoginAt = new Date();
    await adminUser.save({ validateBeforeSave: false });

    const token = adminUser.getSignedJWT();
    res.cookie('ace_token', token, buildCookieOptions());

    await recordAuditLog({
      req,
      adminUser,
      action: 'admin_login',
      targetType: 'auth',
      targetId: adminUser._id,
      summary: `${adminUser.role === 'super_admin' ? 'Super Admin' : 'Admin'} (${adminUser.email}) signed in`,
    });

    const profile = await Profile.findOne({ user: adminUser._id }).lean();

    return res.status(200).json({
      success: true,
      message: 'Admin login successful',
      token,
      data: {
        _id: adminUser._id,
        name: adminUser.name,
        email: adminUser.email,
        username: adminUser.username,
        aceId: adminUser.aceId,
        role: adminUser.role,
        avatar: adminUser.avatar || profile?.avatar || '',
        isSuperAdmin: adminUser.role === 'super_admin',
        lastLoginAt: adminUser.lastLoginAt,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/admin/auth/logout ────────────────────────────────────────────
exports.adminLogout = async (req, res, next) => {
  try {
    const adminUser = await User.findByIdAndUpdate(
      req.user.id,
      { $inc: { tokenVersion: 1 } },
      { new: true }
    );

    await recordAuditLog({
      req,
      adminUser,
      action: 'admin_logout',
      targetType: 'auth',
      targetId: req.user.id,
      summary: `Admin (${adminUser?.email || req.user.id}) signed out and invalidated session tokens`,
    });

    res.cookie('ace_token', 'none', {
      expires: new Date(Date.now() + 1000),
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });

    return successResponse(res, null, 'Admin logged out cleanly');
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/admin/auth/me ─────────────────────────────────────────────────
exports.getAdminMe = async (req, res, next) => {
  try {
    const adminUser = await User.findById(req.user.id).select(
      '_id name email username aceId role avatar isActive isBlocked lastLoginAt createdAt'
    );
    if (!adminUser || !isAdminRole(adminUser.role)) {
      return errorResponse(res, 'Admin account not found', 404);
    }
    const profile = await Profile.findOne({ user: adminUser._id }).lean();
    return successResponse(
      res,
      {
        ...adminUser.toObject(),
        avatar: adminUser.avatar || profile?.avatar || '',
        profile,
        isSuperAdmin: adminUser.role === 'super_admin',
      },
      'Admin profile fetched'
    );
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/admin/auth/profile ────────────────────────────────────────────
exports.updateAdminProfile = async (req, res, next) => {
  try {
    const adminUser = await User.findById(req.user.id);
    if (!adminUser || !isAdminRole(adminUser.role)) {
      return errorResponse(res, 'Admin account not found', 404);
    }

    const { name, avatar, phone, bio } = req.body;
    const before = { name: adminUser.name, avatar: adminUser.avatar };

    if (name !== undefined && String(name).trim().length >= 2) {
      adminUser.name = String(name).trim().slice(0, 80);
    }
    if (avatar !== undefined) {
      adminUser.avatar = String(avatar).trim();
    }
    await adminUser.save({ validateBeforeSave: false });

    const profileUpdates = {};
    if (avatar !== undefined) profileUpdates.avatar = adminUser.avatar;
    if (phone !== undefined) profileUpdates.phone = String(phone).trim().slice(0, 30);
    if (bio !== undefined) profileUpdates.bio = String(bio).trim().slice(0, 500);

    const profile = await Profile.findOneAndUpdate(
      { user: adminUser._id },
      { $set: profileUpdates },
      { upsert: true, new: true }
    );

    await recordAuditLog({
      req,
      adminUser,
      action: 'admin_profile_update',
      targetType: 'auth',
      targetId: adminUser._id,
      summary: `Updated admin profile (${adminUser.email})`,
      changes: { before, after: { name: adminUser.name, avatar: adminUser.avatar } },
    });

    return successResponse(
      res,
      {
        ...adminUser.toObject(),
        profile,
        isSuperAdmin: adminUser.role === 'super_admin',
      },
      'Admin profile updated'
    );
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/admin/auth/password ───────────────────────────────────────────
exports.updateAdminPassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).length < 8) {
      return errorResponse(res, 'Current password and a new password (min 8 characters) are required', 400);
    }

    const adminUser = await User.findById(req.user.id).select('+password');
    if (!adminUser || !isAdminRole(adminUser.role)) {
      return errorResponse(res, 'Admin account not found', 404);
    }

    const isMatch = await adminUser.comparePassword(String(currentPassword));
    if (!isMatch) {
      return errorResponse(res, 'Current password is incorrect', 401);
    }

    adminUser.password = String(newPassword);
    adminUser.tokenVersion = (adminUser.tokenVersion || 0) + 1;
    await adminUser.save();

    const freshToken = adminUser.getSignedJWT();
    res.cookie('ace_token', freshToken, buildCookieOptions());

    await recordAuditLog({
      req,
      adminUser,
      action: 'admin_password_change',
      targetType: 'auth',
      targetId: adminUser._id,
      summary: `Admin (${adminUser.email}) rotated password and invalidated prior sessions`,
    });

    return successResponse(res, { token: freshToken }, 'Admin password updated successfully');
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/admin/audit-logs (Super Admin Only) ───────────────────────────
exports.getAuditLogs = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.action) filter.action = String(req.query.action).trim();
    if (req.query.targetType) filter.targetType = String(req.query.targetType).trim();
    if (req.query.adminId) filter.adminId = req.query.adminId;
    if (req.query.search) {
      const escaped = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { summary: { $regex: escaped, $options: 'i' } },
        { adminEmail: { $regex: escaped, $options: 'i' } },
        { action: { $regex: escaped, $options: 'i' } },
      ];
    }
    if (req.query.startDate || req.query.endDate) {
      filter.createdAt = {};
      if (req.query.startDate) filter.createdAt.$gte = new Date(req.query.startDate);
      if (req.query.endDate) filter.createdAt.$lte = new Date(req.query.endDate);
    }

    const [logs, total] = await Promise.all([
      AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      AuditLog.countDocuments(filter),
    ]);

    return paginatedResponse(res, logs, total, page, limit);
  } catch (err) {
    next(err);
  }
};

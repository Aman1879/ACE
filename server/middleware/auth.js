const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const { isAdminRole } = require('./admin');

exports.getJwtSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV !== 'production') return 'ace_secret_dev_key';
  throw new Error('JWT_SECRET must be set in production');
};

const getJwtSecret = exports.getJwtSecret;

/**
 * protect – require a valid JWT; attaches fresh req.user from MongoDB.
 */
exports.protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.ace_token) {
      token = req.cookies.ace_token;
    }

    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authorized – no token provided' });
    }

    const decoded = jwt.verify(token, getJwtSecret());

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable' });
    }

    const user = await User.findById(decoded.id).select('_id role isActive isBlocked blockReason isDeleted tokenVersion studentType');
    if (!user || !user.isActive || user.isDeleted) {
      return res.status(401).json({ success: false, message: 'User no longer exists or has been deactivated' });
    }
    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: user.blockReason ? `Account blocked: ${user.blockReason}` : 'Account has been blocked by administration',
      });
    }

    if ((decoded.tv || 0) !== (user.tokenVersion || 0)) {
      return res.status(401).json({ success: false, message: 'Session expired. Please sign in again.' });
    }

    req.user = {
      id: user._id.toString(),
      role: user.role || 'student',
      studentType: user.studentType || 'college',
    };
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ success: false, message: 'Invalid token' });
    }
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token has expired' });
    }
    next(err);
  }
};

/**
 * optionalAuth – attach req.user if valid token present; otherwise continue
 */
exports.optionalAuth = async (req, _res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.ace_token) {
      token = req.cookies.ace_token;
    }

    if (!token || mongoose.connection.readyState !== 1) {
      return next();
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.id).select('_id role isActive isBlocked isDeleted tokenVersion studentType');
    if (user && user.isActive && !user.isDeleted && !user.isBlocked && (decoded.tv || 0) === (user.tokenVersion || 0)) {
      req.user = {
        id: user._id.toString(),
        role: user.role,
        studentType: user.studentType || 'college',
      };
    }
    next();
  } catch (_err) {
    next();
  }
};

/**
 * requireSchoolTrack – ensure only school students (or admins) access School endpoints.
 */
exports.requireSchoolTrack = (req, res, next) => {
  if (isAdminRole(req.user?.role)) return next();
  if (String(req.user?.studentType || '').toLowerCase().includes('school')) {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: 'Access restricted: This workspace module is reserved for ACE School (Classes 3–10) students.',
  });
};

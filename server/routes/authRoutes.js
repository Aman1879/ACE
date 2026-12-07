const express = require('express');
const { body } = require('express-validator');
const router  = express.Router();
const { protect } = require('../middleware/auth');
const {
  sendVerificationCode,
  verifyEmailCode,
  register,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPasswordWithOtp,
  resetPassword,
  changePassword,
  deleteMyAccount,
} = require('../controllers/authController');

// Public routes
router.post(
  '/send-verification-code',
  [body('email').isEmail().withMessage('Valid email is required').normalizeEmail()],
  sendVerificationCode
);

router.post(
  '/verify-email-code',
  [
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('code').trim().isLength({ min: 6, max: 6 }).withMessage('6-digit verification code is required'),
  ],
  verifyEmailCode
);

router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('verificationToken').trim().notEmpty().withMessage('Email verification is required'),
  ],
  register
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  login
);

router.post('/logout', logout);
router.post(
  '/forgot-password',
  [body('email').isEmail().withMessage('Valid email is required').normalizeEmail()],
  forgotPassword
);
router.post(
  '/reset-password-otp',
  [
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('code').trim().isLength({ min: 6, max: 6 }).withMessage('6-digit recovery code is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  ],
  resetPasswordWithOtp
);
router.put(
  '/reset-password/:token',
  [body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')],
  resetPassword
);

// Protected routes
router.get('/me', protect, getMe);
router.put(
  '/change-password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  ],
  changePassword
);
router.delete('/me', protect, deleteMyAccount);

module.exports = router;

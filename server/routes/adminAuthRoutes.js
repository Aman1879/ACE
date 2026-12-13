const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { adminOnly } = require('../middleware/admin');
const {
  adminLogin,
  adminLogout,
  getAdminMe,
  updateAdminProfile,
  updateAdminPassword,
} = require('../controllers/adminAuthController');

router.post('/login', adminLogin);
router.post('/logout', protect, adminOnly, adminLogout);
router.get('/me', protect, adminOnly, getAdminMe);
router.put('/profile', protect, adminOnly, updateAdminProfile);
router.put('/password', protect, adminOnly, updateAdminPassword);

module.exports = router;

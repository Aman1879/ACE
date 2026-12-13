const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { adminOnly, superAdminOnly } = require('../middleware/admin');
const { getAuditLogs } = require('../controllers/adminAuthController');
const {
  previewAudience,
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  sendAnnouncementNow,
  archiveAnnouncement,
  deleteAnnouncement,
  getDeliveryLogs,
  searchStudentsForTargeting,
} = require('../controllers/adminNotificationController');

const campaignLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: { success: false, message: 'Too many announcement or push dispatches. Wait a few minutes before sending again.' },
  standardHeaders: true,
  legacyHeaders: false,
});
const {
  getOverview,
  getUsers,
  getStudentDetail,
  updateUser,
  softDeleteStudent,
  restoreStudent,
  bulkUpdateStudents,
  getStoreProducts,
  createStoreProduct,
  updateStoreProduct,
  deleteStoreProduct,
  getOrders,
  updateOrderStatus,
} = require('../controllers/adminController');
const {
  getAdminCurriculum,
  createCurriculumSubject,
  updateCurriculumSubject,
  upsertCurriculumChapter,
  addChapterMaterial,
  deleteChapterMaterial,
  getAdminQuestions,
  createAdminQuestion,
  updateAdminQuestion,
  updateAdminQuestionStatus,
  deleteAdminQuestion,
  getAdminActivities,
  createAdminActivity,
  updateAdminActivity,
  deleteAdminActivity,
} = require('../controllers/adminContentController');
const {
  adjustStudentRewards,
  getRewardTransactions,
  getRewardRules,
  createRewardRule,
  updateRewardRule,
  deleteRewardRule,
  getAdminBadges,
  createAdminBadge,
  updateAdminBadge,
  deleteAdminBadge,
} = require('../controllers/adminRewardsController');

// All admin routes require authentication + admin or super_admin role
router.use(protect, adminOnly);

// Analytics Overview
router.get('/overview', getOverview);

// Student & Account Management (both /users and /students aliases supported cleanly)
router.get('/users', getUsers);
router.put('/users/:id', updateUser);

router.get('/students', getUsers);
router.get('/students/search-lite', searchStudentsForTargeting);
router.post('/students/bulk', superAdminOnly, bulkUpdateStudents);
router.get('/students/:id', getStudentDetail);
router.put('/students/:id', updateUser);
router.delete('/students/:id', superAdminOnly, softDeleteStudent);
router.post('/students/:id/restore', superAdminOnly, restoreStudent);

// Learning Content CMS (Classes 3-10, Subjects, Chapters, Materials, Questions, Tasks & Games)
router.get('/content/curriculum', getAdminCurriculum);
router.post('/content/curriculum', createCurriculumSubject);
router.put('/content/curriculum/:id', updateCurriculumSubject);
router.post('/content/curriculum/:id/chapters', upsertCurriculumChapter);
router.post('/content/curriculum/:id/chapters/:chapterNo/materials', addChapterMaterial);
router.delete('/content/curriculum/:id/chapters/:chapterNo/materials/:materialId', deleteChapterMaterial);

router.get('/content/questions', getAdminQuestions);
router.post('/content/questions', createAdminQuestion);
router.put('/content/questions/:id', updateAdminQuestion);
router.patch('/content/questions/:id/status', updateAdminQuestionStatus);
router.delete('/content/questions/:id', deleteAdminQuestion);

router.get('/content/activities', getAdminActivities);
router.post('/content/activities', createAdminActivity);
router.put('/content/activities/:id', updateAdminActivity);
router.delete('/content/activities/:id', deleteAdminActivity);

// Rewards, Manual Coin/XP Adjustments, Badges & Reward Rules
router.post('/rewards/adjust', superAdminOnly, adjustStudentRewards);
router.get('/rewards/transactions', getRewardTransactions);
router.get('/rewards/rules', getRewardRules);
router.post('/rewards/rules', createRewardRule);
router.put('/rewards/rules/:id', updateRewardRule);
router.delete('/rewards/rules/:id', deleteRewardRule);
router.get('/rewards/badges', getAdminBadges);
router.post('/rewards/badges', createAdminBadge);
router.put('/rewards/badges/:id', updateAdminBadge);
router.delete('/rewards/badges/:id', deleteAdminBadge);

// Legacy Reward Rule paths preserved cleanly
router.get('/reward-rules', getRewardRules);
router.put('/reward-rules/:id', updateRewardRule);

// Store & Orders Management
router.get('/store/products', getStoreProducts);
router.post('/store/products', createStoreProduct);
router.put('/store/products/:id', updateStoreProduct);
router.delete('/store/products/:id', deleteStoreProduct);

router.get('/orders', getOrders);
router.put('/orders/:id', updateOrderStatus);

// Announcements, Scheduled Broadcasts & Real Android Push Notifications (Super Admin Only)
router.post('/announcements/preview-audience', superAdminOnly, previewAudience);
router.get('/announcements', superAdminOnly, getAnnouncements);
router.post('/announcements', superAdminOnly, campaignLimiter, createAnnouncement);
router.put('/announcements/:id', superAdminOnly, updateAnnouncement);
router.post('/announcements/:id/send-now', superAdminOnly, campaignLimiter, sendAnnouncementNow);
router.patch('/announcements/:id/archive', superAdminOnly, archiveAnnouncement);
router.delete('/announcements/:id', superAdminOnly, deleteAnnouncement);
router.get('/notifications/delivery-logs', superAdminOnly, getDeliveryLogs);

// Immutable Audit Logs (Super Admin Only)
router.get('/audit-logs', superAdminOnly, getAuditLogs);

module.exports = router;

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getNotifications,
  getUnreadCount,
  markRead,
  markAnnouncementRead,
  markAllRead,
  deleteNotification,
  registerDeviceToken,
  unregisterDeviceToken,
} = require('../controllers/notificationController');

router.use(protect);

router.post('/devices/register', registerDeviceToken);
router.post('/devices/unregister', unregisterDeviceToken);
router.delete('/devices/:token', unregisterDeviceToken);

router.get('/', getNotifications);
router.get('/unread-count', getUnreadCount);
router.put('/read-all', markAllRead);
router.put('/by-announcement/:announcementId/read', markAnnouncementRead);
router.put('/:id/read', markRead);
router.delete('/:id', deleteNotification);

module.exports = router;

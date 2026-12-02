const express = require('express');
const router = express.Router();
const {
  getPublicProfile,
  searchPublicUsers,
  sendPublicContactMessage,
} = require('../controllers/publicController');

router.get('/users/:username', getPublicProfile);
router.post('/users/:username/contact', sendPublicContactMessage);
router.get('/users', searchPublicUsers);

module.exports = router;


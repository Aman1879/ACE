const mongoose = require('mongoose');

/**
 * Fail-closed database availability guard.
 * Allows /api/health checks while rejecting API calls cleanly with 503 if MongoDB is disconnected.
 */
const offlineFallback = (req, res, next) => {
  if (req.path === '/health') {
    return next();
  }

  if (mongoose.connection.readyState === 1) {
    return next();
  }

  return res.status(503).json({
    success: false,
    message: 'Database service temporarily unavailable. Please try again shortly.',
  });
};

module.exports = offlineFallback;

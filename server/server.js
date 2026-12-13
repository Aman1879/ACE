const mongoose = require('mongoose');
mongoose.set('bufferCommands', false);

require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { closeDB } = require('./config/db');
const { startAnnouncementScheduler, stopAnnouncementScheduler } = require('./utils/announcementScheduler');

const PORT = process.env.PORT || 5000;
let server = null;

const validateProdEnv = () => {
  if (process.env.NODE_ENV === 'production') {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.startsWith('your_super_secret')) {
      throw new Error('FATAL: Set a strong JWT_SECRET in production environment variables.');
    }
    if (!process.env.MONGODB_URI) {
      throw new Error('FATAL: MONGODB_URI must be set in production.');
    }
  }
};

const startServer = async () => {
  validateProdEnv();
  await connectDB();
  startAnnouncementScheduler();

  server = app.listen(PORT, () => {
    console.log(`🚀 ACE Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
    console.log(`📡 API Base URL: http://localhost:${PORT}/api`);
  });
};

const shutdown = async (signal) => {
  console.log(`\n🛑 Received ${signal}, shutting down cleanly...`);
  stopAnnouncementScheduler();
  if (server) {
    server.close(async () => {
      await closeDB();
      process.exit(0);
    });
  } else {
    await closeDB();
    process.exit(0);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (err) => {
  console.error('💥 Unhandled rejection:', err);
});

startServer().catch((err) => {
  console.error(`❌ ACE Server startup failed: ${err.message}`);
  process.exit(1);
});

module.exports = { app, startServer };

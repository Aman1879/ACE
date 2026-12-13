const mongoose = require('mongoose');

let mongodInstance = null;

const connectDB = async () => {
  const isProd = process.env.NODE_ENV === 'production';
  const envUri = String(process.env.MONGODB_URI || '').trim();

  // 1. Try primary MONGODB_URI (MongoDB Atlas or configured MongoDB server)
  if (envUri && (envUri.startsWith('mongodb+srv://') || (!envUri.includes('localhost:27017') && !envUri.includes('127.0.0.1:27017')))) {
    try {
      console.log('📡 Connecting to primary MongoDB...');
      const conn = await mongoose.connect(envUri, {
        serverSelectionTimeoutMS: 8000,
      });
      console.log(`✅ Connected to MongoDB: ${conn.connection.host}`);
      await seedOnConnect();
      return conn;
    } catch (err) {
      if (isProd) {
        console.error(`❌ Fatal: Primary MongoDB connection failed in production: ${err.message}`);
        throw err;
      }
      console.warn(`⚠️ Primary MongoDB connection notice (${err.message}), trying local MongoDB...`);
    }
  }

  // 2. Try explicit localhost / default local MongoDB service
  const localUri = envUri || 'mongodb://127.0.0.1:27017/ace_db';
  try {
    const conn = await mongoose.connect(localUri, {
      serverSelectionTimeoutMS: isProd ? 6000 : 2000,
    });
    console.log(`✅ Connected to MongoDB: ${conn.connection.host}`);
    await seedOnConnect();
    return conn;
  } catch (err) {
    if (isProd) {
      console.error(`❌ Fatal: MongoDB unavailable in production: ${err.message}`);
      throw err;
    }
  }

  // 3. Development-only optional in-memory fallback (requires mongodb-memory-server devDep + ALLOW_IN_MEMORY_DB=true)
  if (!isProd && process.env.ALLOW_IN_MEMORY_DB === 'true') {
    console.log('🔄 Initializing embedded dev MongoMemoryServer...');
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mongodInstance = await MongoMemoryServer.create({
      instance: { dbName: 'ace_db' },
    });
    const memoryUri = mongodInstance.getUri();
    const conn = await mongoose.connect(memoryUri);
    console.log(`✅ Embedded Dev MongoDB running at: ${memoryUri}`);
    await seedOnConnect();
    return conn;
  }

  throw new Error('Could not connect to MongoDB. Start local mongod or set valid MONGODB_URI.');
};

const closeDB = async () => {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
    if (mongodInstance) {
      await mongodInstance.stop();
      mongodInstance = null;
    }
  } catch (err) {
    console.error('Error closing MongoDB connection:', err.message);
  }
};

const seedOnConnect = async () => {
  try {
    const { seedInitialData } = require('../utils/seed');
    if (typeof seedInitialData === 'function') {
      await seedInitialData();
    }
    const { seedSuperAdmin } = require('../utils/seedSuperAdmin');
    if (typeof seedSuperAdmin === 'function') {
      await seedSuperAdmin();
    }
    const { seedSchoolCurriculum } = require('../utils/seedSchoolCurriculum');
    if (typeof seedSchoolCurriculum === 'function') {
      await seedSchoolCurriculum();
    }
    const { seedSchoolActivities } = require('../utils/seedSchoolActivities');
    if (typeof seedSchoolActivities === 'function') {
      await seedSchoolActivities();
    }
  } catch (seedErr) {
    console.warn('Seed notice:', seedErr.message);
  }
};

module.exports = connectDB;
module.exports.closeDB = closeDB;

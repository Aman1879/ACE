require('dotenv').config();
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const mongoSanitize = require('express-mongo-sanitize');
const rateLimit = require('express-rate-limit');

const app = express();

// Trust first proxy (Nginx / Render / Railway / Cloudflare) for accurate rate-limit IPs
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// ─── Security Middleware ────────────────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

const normalizeOrigin = (url) => String(url || '').trim().replace(/\/+$/, '');

const envOrigins = String(process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

const defaultProdOrigins = ['https://acecarrer.netlify.app'];
const allowedOrigins = Array.from(new Set([...defaultProdOrigins, ...envOrigins]));
const netlifyPreviewOriginPattern = /^https:\/\/[a-z0-9-]+--acecarrer\.netlify\.app$/i;

const isAllowedOrigin = (origin) => {
  if (!origin) return true;
  const normalized = normalizeOrigin(origin);
  return allowedOrigins.includes(normalized) || netlifyPreviewOriginPattern.test(normalized);
};

const corsOptions = {
  origin: (origin, cb) => cb(null, isAllowedOrigin(origin)),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(mongoSanitize());

// Lightweight HTTP cookie parser so httpOnly ace_token cookies work seamlessly
app.use((req, _res, next) => {
  const header = req.headers.cookie;
  const cookies = {};
  if (header) {
    header.split(';').forEach((pair) => {
      const idx = pair.indexOf('=');
      if (idx > -1) {
        const key = pair.slice(0, idx).trim();
        const val = pair.slice(idx + 1).trim();
        try {
          cookies[key] = decodeURIComponent(val);
        } catch {
          cookies[key] = val;
        }
      }
    });
  }
  req.cookies = cookies;
  next();
});

// ─── Request Logging ────────────────────────────────────────────────────────
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ─── Body Parsers ───────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── Health Check ───────────────────────────────────────────────────────────
app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'ACE API',
    health: '/api/health',
    frontend: 'https://acecarrer.netlify.app',
  });
});

app.get('/api/health', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  return res.status(dbReady ? 200 : 503).json({
    success: dbReady,
    status: dbReady ? 'ok' : 'degraded',
    database: dbReady ? 'connected' : 'disconnected',
    uptimeSec: Math.round(process.uptime()),
  });
});

// ─── Rate Limiters ──────────────────────────────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: { success: false, message: 'Too many requests from this IP, please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const publicContactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many contact messages. Please wait before sending again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const adminAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: { success: false, message: 'Too many administrator authentication attempts. Please try again shortly.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── DB Connectivity Guard (Fail-Closed when DB Disconnected) ───────────────
const offlineFallback = require('./middleware/offlineFallback');
app.use('/api', offlineFallback);

// ─── Routes ─────────────────────────────────────────────────────────────────
const authRoutes          = require('./routes/authRoutes');
const profileRoutes       = require('./routes/profileRoutes');
const projectRoutes       = require('./routes/projectRoutes');
const certificateRoutes   = require('./routes/certificateRoutes');
const achievementRoutes   = require('./routes/achievementRoutes');
const skillRoutes         = require('./routes/skillRoutes');
const codingRoutes        = require('./routes/codingRoutes');
const goalRoutes          = require('./routes/goalRoutes');
const internshipRoutes    = require('./routes/internshipRoutes');
const placementRoutes     = require('./routes/placementRoutes');
const noteRoutes          = require('./routes/noteRoutes');
const resumeRoutes        = require('./routes/resumeRoutes');
const streakRoutes        = require('./routes/streakRoutes');
const gamificationRoutes  = require('./routes/gamificationRoutes');
const storeRoutes         = require('./routes/storeRoutes');
const leaderboardRoutes   = require('./routes/leaderboardRoutes');
const notificationRoutes  = require('./routes/notificationRoutes');
const adminAuthRoutes     = require('./routes/adminAuthRoutes');
const adminRoutes         = require('./routes/adminRoutes');
const publicRoutes        = require('./routes/publicRoutes');
const schoolRoutes        = require('./routes/schoolRoutes');
const paymentRoutes       = require('./routes/paymentRoutes');

app.use('/api/auth',          authLimiter, authRoutes);
app.use('/api/profile',       profileRoutes);
app.use('/api/projects',      projectRoutes);
app.use('/api/certificates',  certificateRoutes);
app.use('/api/achievements',  achievementRoutes);
app.use('/api/skills',        skillRoutes);
app.use('/api/coding',        codingRoutes);
app.use('/api/goals',         goalRoutes);
app.use('/api/internships',   internshipRoutes);
app.use('/api/placements',    placementRoutes);
app.use('/api/notes',         noteRoutes);
app.use('/api/resume',        resumeRoutes);
app.use('/api/streak',        streakRoutes);
app.use('/api/gamification',  gamificationRoutes);
app.use('/api/store',         storeRoutes);
app.use('/api/leaderboard',   leaderboardRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin/auth',    adminAuthLimiter, adminAuthRoutes);
app.use('/api/admin',         adminRoutes);
app.use('/api/public/users/:username/contact', publicContactLimiter);
app.use('/api/public',        publicRoutes);
app.use('/api/school',        schoolRoutes);
app.use('/api/payments',      paymentRoutes);

// ─── 404 Handler ────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// ─── Global Error Handler ────────────────────────────────────────────────────
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

module.exports = app;

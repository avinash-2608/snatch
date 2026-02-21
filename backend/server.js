require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const { apiLimiter } = require('./src/middleware/rateLimiter');
const { errorHandler } = require('./src/middleware/errorHandler');
const logger = require('./src/utils/logger');

// ── Routes ────────────────────────────────────
const authRoutes    = require('./src/routes/auth');
const userRoutes    = require('./src/routes/users');
const storeRoutes   = require('./src/routes/stores');
const offerRoutes   = require('./src/routes/offers');
const couponRoutes  = require('./src/routes/coupons');
const rewardRoutes  = require('./src/routes/rewards');
const feedRoutes    = require('./src/routes/feed');
const adminRoutes   = require('./src/routes/admin');
const analyticsRoutes = require('./src/routes/analytics');

const app = express();

// ── Security Middleware ───────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: { maxAge: 31536000, includeSubDomains: true },
}));

app.use(cors({
  origin: (origin, callback) => {
    const allowed = (process.env.ALLOWED_ORIGINS || '').split(',');
    if (!origin || allowed.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ── General Middleware ────────────────────────
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('combined', { stream: { write: (msg) => logger.info(msg.trim()) } }));

// ── Global Rate Limit ─────────────────────────
app.use('/api/', apiLimiter);

// ── Health Check ──────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), version: '1.0.0' });
});

// ── API Routes ────────────────────────────────
app.use('/api/auth',      authRoutes);
app.use('/api/users',     userRoutes);
app.use('/api/stores',    storeRoutes);
app.use('/api/offers',    offerRoutes);
app.use('/api/coupons',   couponRoutes);
app.use('/api/rewards',   rewardRoutes);
app.use('/api/feed',      feedRoutes);
app.use('/api/admin',     adminRoutes);
app.use('/api/analytics', analyticsRoutes);

// ── 404 Handler ───────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Central Error Handler ─────────────────────
app.use(errorHandler);

// ── Start Server ──────────────────────────────
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  logger.info(`🚀 GeoOffer API running on port ${PORT} [${process.env.NODE_ENV}]`);
});

module.exports = app;

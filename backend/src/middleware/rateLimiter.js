const rateLimit = require('express-rate-limit');

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please slow down' },
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many login attempts, try again later' },
  skipSuccessfulRequests: true,
});

const claimLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  keyGenerator: (req) => `${req.ip}-${req.user?.userId || 'anon'}`,
  message: { error: 'Too many claim attempts, please wait' },
});

const redemptionLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: 'Too many redemption attempts' },
});

module.exports = { apiLimiter, loginLimiter, claimLimiter, redemptionLimiter };

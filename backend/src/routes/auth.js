const router = require('express').Router();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const { loginLimiter } = require('../middleware/rateLimiter');
const { authenticate } = require('../middleware/auth');
const { auditLog } = require('../utils/auditLog');

const prisma = new PrismaClient();

// ── POST /api/auth/register ───────────────────
router.post('/register', async (req, res, next) => {
  try {
    const { email, password, name, referralCode } = req.body;

    // Validation
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }
    if (password.length < 8 || !/(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[^A-Za-z\d])/.test(password)) {
      return res.status(400).json({ 
        error: 'Password must be 8+ chars with uppercase, lowercase, number, and special character' 
      });
    }

    // Check for existing user
    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Handle referral
    let referredById = null;
    if (referralCode) {
      const referrer = await prisma.user.findUnique({ where: { referralCode } });
      if (referrer) referredById = referrer.id;
    }

    // Create user
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        name,
        referredBy: referredById,
      },
      select: { id: true, email: true, name: true, role: true, tier: true, rewardPoints: true },
    });

    // Award referral bonus
    if (referredById) {
      await prisma.user.update({
        where: { id: referredById },
        data: { rewardPoints: { increment: 100 } },
      });
    }

    const accessToken = generateAccessToken({ userId: user.id, role: user.role });
    const refreshToken = generateRefreshToken({ userId: user.id });

    // Store refresh token hash
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash: await bcrypt.hash(refreshToken, 8) },
    });

    await auditLog({ actorId: user.id, actorRole: 'USER', action: 'USER_REGISTERED', resourceType: 'user', resourceId: user.id, ipAddress: req.ip });

    res.status(201).json({
      message: 'Account created successfully',
      user,
      accessToken,
      refreshToken,
    });
  } catch (err) { next(err); }
});

// ── POST /api/auth/login ──────────────────────
router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { id: true, email: true, name: true, role: true, tier: true, rewardPoints: true, plan: true, passwordHash: true, isActive: true, isDeleted: true },
    });

    if (!user || !user.isActive || user.isDeleted) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const accessToken = generateAccessToken({ userId: user.id, role: user.role });
    const refreshToken = generateRefreshToken({ userId: user.id });

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash: await bcrypt.hash(refreshToken, 8) },
    });

    const { passwordHash, ...userWithoutPassword } = user;

    await auditLog({ actorId: user.id, actorRole: user.role, action: 'USER_LOGIN', resourceType: 'user', resourceId: user.id, ipAddress: req.ip });

    res.json({ user: userWithoutPassword, accessToken, refreshToken });
  } catch (err) { next(err); }
});

// ── POST /api/auth/refresh ────────────────────
router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ error: 'Refresh token required' });

    const payload = verifyRefreshToken(refreshToken);
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, role: true, refreshTokenHash: true, isActive: true },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    const isValid = await bcrypt.compare(refreshToken, user.refreshTokenHash || '');
    if (!isValid) {
      return res.status(401).json({ error: 'Refresh token has been revoked' });
    }

    const newAccessToken = generateAccessToken({ userId: user.id, role: user.role });
    const newRefreshToken = generateRefreshToken({ userId: user.id });

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash: await bcrypt.hash(newRefreshToken, 8) },
    });

    res.json({ accessToken: newAccessToken, refreshToken: newRefreshToken });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Refresh token expired, please login again' });
    }
    next(err);
  }
});

// ── POST /api/auth/logout ─────────────────────
router.post('/logout', authenticate, async (req, res, next) => {
  try {
    await prisma.user.update({
      where: { id: req.user.userId },
      data: { refreshTokenHash: null },
    });
    res.json({ message: 'Logged out successfully' });
  } catch (err) { next(err); }
});

module.exports = router;

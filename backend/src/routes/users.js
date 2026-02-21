const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');

const prisma = new PrismaClient();

// ── GET /api/users/me ─────────────────────────
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { id: true, email: true, name: true, avatarUrl: true, lat: true, lng: true, radiusPref: true, tier: true, rewardPoints: true, plan: true, role: true, referralCode: true, createdAt: true, categoryScores: true },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user });
  } catch (err) { next(err); }
});

// ── PATCH /api/users/me ───────────────────────
router.patch('/me', authenticate, async (req, res, next) => {
  try {
    const { name, lat, lng, radiusPref, avatarUrl } = req.body;
    const updateData = {};
    if (name) updateData.name = name;
    if (lat !== undefined) updateData.lat = parseFloat(lat);
    if (lng !== undefined) updateData.lng = parseFloat(lng);
    if (radiusPref) updateData.radiusPref = parseInt(radiusPref);
    if (avatarUrl) updateData.avatarUrl = avatarUrl;

    const user = await prisma.user.update({ where: { id: req.user.userId }, data: updateData, select: { id: true, name: true, lat: true, lng: true, radiusPref: true, avatarUrl: true, tier: true, rewardPoints: true } });
    res.json({ user });
  } catch (err) { next(err); }
});

// ── POST /api/users/preferences ──────────────
router.post('/preferences', authenticate, async (req, res, next) => {
  try {
    const { categories } = req.body;
    if (!Array.isArray(categories) || categories.length < 3) {
      return res.status(400).json({ error: 'Select at least 3 categories' });
    }

    const upserts = categories.map(category =>
      prisma.userCategoryScore.upsert({
        where: { userId_category: { userId: req.user.userId, category } },
        update: { score: 0.6 },
        create: { userId: req.user.userId, category, score: 0.6 },
      })
    );
    await prisma.$transaction(upserts);
    res.json({ message: 'Preferences saved', categories });
  } catch (err) { next(err); }
});

module.exports = router;

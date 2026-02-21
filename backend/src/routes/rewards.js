const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');

const prisma = new PrismaClient();

const TIER_THRESHOLDS = { SILVER: 500, GOLD: 2000 };

const updateTier = async (userId, points) => {
  let tier = 'BRONZE';
  if (points >= TIER_THRESHOLDS.GOLD) tier = 'GOLD';
  else if (points >= TIER_THRESHOLDS.SILVER) tier = 'SILVER';
  await prisma.user.update({ where: { id: userId }, data: { tier } });
  return tier;
};

// ── GET /api/rewards/wallet ───────────────────
router.get('/wallet', authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { rewardPoints: true, tier: true, name: true },
    });
    const transactions = await prisma.rewardTransaction.findMany({
      where: { userId: req.user.userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    const nextTier = user.tier === 'BRONZE' ? { name: 'SILVER', points: TIER_THRESHOLDS.SILVER } :
                     user.tier === 'SILVER' ? { name: 'GOLD', points: TIER_THRESHOLDS.GOLD } : null;

    res.json({ wallet: { ...user, transactions, nextTier } });
  } catch (err) { next(err); }
});

// ── POST /api/rewards/redeem ──────────────────
router.post('/redeem', authenticate, async (req, res, next) => {
  try {
    const { points, rewardType } = req.body;
    if (!points || points <= 0) return res.status(400).json({ error: 'Invalid points amount' });

    const user = await prisma.user.findUnique({ where: { id: req.user.userId }, select: { rewardPoints: true } });
    if (user.rewardPoints < points) return res.status(400).json({ error: 'Insufficient points' });

    const newBalance = user.rewardPoints - points;
    const [transaction] = await prisma.$transaction([
      prisma.rewardTransaction.create({
        data: { userId: req.user.userId, type: 'redeem', points: -points, source: rewardType || 'MANUAL_REDEEM', balanceAfter: newBalance },
      }),
      prisma.user.update({ where: { id: req.user.userId }, data: { rewardPoints: { decrement: points } } }),
    ]);

    res.json({ message: `${points} points redeemed successfully!`, newBalance, transaction });
  } catch (err) { next(err); }
});

module.exports = router;

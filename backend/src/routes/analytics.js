const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

const prisma = new PrismaClient();

// ── GET /api/analytics/store ──────────────────
router.get('/store', authenticate, authorize('STORE_ADMIN', 'SUPER_ADMIN'), async (req, res, next) => {
  try {
    const { days = 30 } = req.query;
    const since = new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000);

    const store = await prisma.store.findFirst({ where: { ownerId: req.user.userId } });
    if (!store) return res.status(404).json({ error: 'No store found' });

    const storeId = store.id;

    const [totalViews, totalClaims, totalRedemptions, offers, recentRedemptions, ads] = await Promise.all([
      prisma.userActivity.count({ where: { offer: { storeId }, action: 'view', createdAt: { gte: since } } }),
      prisma.coupon.count({ where: { offer: { storeId }, claimedAt: { gte: since } } }),
      prisma.coupon.count({ where: { offer: { storeId }, status: 'REDEEMED', redeemedAt: { gte: since } } }),
      prisma.offer.findMany({ where: { storeId, isDeleted: false }, select: { id: true, title: true, redemptionsCount: true, maxRedemptions: true, isActive: true, validUntil: true, claimsLast24h: true } }),
      prisma.coupon.findMany({
        where: { offer: { storeId }, claimedAt: { gte: since } },
        include: { offer: { select: { title: true, discountValue: true } }, user: { select: { name: true } } },
        orderBy: { claimedAt: 'desc' }, take: 10,
      }),
      prisma.ad.findMany({ where: { storeId, status: 'ACTIVE' } }),
    ]);

    const conversionRate = totalClaims > 0 ? ((totalRedemptions / totalClaims) * 100).toFixed(1) : 0;

    // Daily breakdown for chart
    const dailyData = [];
    for (let i = parseInt(days) - 1; i >= 0; i--) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const dayStart = new Date(date.setHours(0,0,0,0));
      const dayEnd = new Date(date.setHours(23,59,59,999));
      const [views, claims] = await Promise.all([
        prisma.userActivity.count({ where: { offer: { storeId }, action: 'view', createdAt: { gte: dayStart, lte: dayEnd } } }),
        prisma.coupon.count({ where: { offer: { storeId }, claimedAt: { gte: dayStart, lte: dayEnd } } }),
      ]);
      dailyData.push({ date: dayStart.toISOString().slice(0,10), views, claims });
    }

    res.json({
      store,
      stats: { totalViews, totalClaims, totalRedemptions, conversionRate: parseFloat(conversionRate) },
      offers,
      recentRedemptions,
      ads,
      dailyData,
    });
  } catch (err) { next(err); }
});

// ── GET /api/analytics/platform ──────────────
router.get('/platform', authenticate, authorize('SUPER_ADMIN'), async (req, res, next) => {
  try {
    const [totalUsers, totalStores, totalOffers, totalCoupons, totalRedemptions, pendingStores, fraudAlerts] = await Promise.all([
      prisma.user.count({ where: { isActive: true, isDeleted: false } }),
      prisma.store.count({ where: { isActive: true, isApproved: true } }),
      prisma.offer.count({ where: { isActive: true, isDeleted: false } }),
      prisma.coupon.count(),
      prisma.coupon.count({ where: { status: 'REDEEMED' } }),
      prisma.store.count({ where: { isApproved: false, isDeleted: false } }),
      prisma.auditLog.count({ where: { action: { contains: 'SUSPICIOUS' } } }),
    ]);

    res.json({
      stats: { totalUsers, totalStores, totalOffers, totalCoupons, totalRedemptions, pendingStores, fraudAlerts },
    });
  } catch (err) { next(err); }
});

module.exports = router;

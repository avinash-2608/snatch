const router = require('express').Router();
const crypto = require('crypto');
const QRCode = require('qrcode');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { claimLimiter, redemptionLimiter } = require('../middleware/rateLimiter');
const { validateCouponClaim, validateRedemption } = require('../services/fraudDetection');
const { auditLog } = require('../utils/auditLog');

const prisma = new PrismaClient();

const generateToken = () => {
  const raw = crypto.randomBytes(16).toString('hex').toUpperCase();
  return `GEO-${raw.slice(0,4)}-${raw.slice(4,8)}-${raw.slice(8,12)}`;
};

// ── POST /api/coupons/claim ───────────────────
router.post('/claim', authenticate, claimLimiter, async (req, res, next) => {
  try {
    const { offerId } = req.body;
    if (!offerId) return res.status(400).json({ error: 'offerId is required' });

    const offer = await validateCouponClaim({ userId: req.user.userId, offerId, ipAddress: req.ip });

    const token = generateToken();
    const expiresAt = new Date(Math.min(new Date(offer.validUntil).getTime(), Date.now() + 48 * 60 * 60 * 1000));
    const qrData = JSON.stringify({ token, offerId, userId: req.user.userId, exp: expiresAt.toISOString() });
    const qrCodeUrl = await QRCode.toDataURL(qrData, { errorCorrectionLevel: 'H', margin: 2 });

    const [coupon] = await prisma.$transaction([
      prisma.coupon.create({
        data: {
          offerId, userId: req.user.userId, token, qrData: qrCodeUrl,
          expiresAt, ipAddress: req.ip, status: 'ACTIVE',
        },
      }),
      prisma.offer.update({
        where: { id: offerId },
        data: { redemptionsCount: { increment: 1 }, claimsLast24h: { increment: 1 } },
      }),
      prisma.user.update({
        where: { id: req.user.userId },
        data: { rewardPoints: { increment: offer.rewardPoints || 10 } },
      }),
      prisma.rewardTransaction.create({
        data: {
          userId: req.user.userId,
          type: 'earn',
          points: offer.rewardPoints || 10,
          source: 'OFFER_CLAIM',
          referenceId: offerId,
          balanceAfter: 0, // updated in a real app
        },
      }),
    ]);

    await auditLog({ actorId: req.user.userId, actorRole: 'USER', action: 'COUPON_CLAIMED', resourceType: 'coupon', resourceId: coupon.id, ipAddress: req.ip });

    const fullCoupon = await prisma.coupon.findUnique({
      where: { id: coupon.id },
      include: {
        offer: { include: { store: { select: { name: true, address: true, logoUrl: true } } } },
      },
    });

    res.status(201).json({ coupon: fullCoupon, message: 'Coupon claimed successfully!' });
  } catch (err) { next(err); }
});

// ── GET /api/coupons/my ───────────────────────
router.get('/my', authenticate, async (req, res, next) => {
  try {
    const { status, page = 0 } = req.query;
    const coupons = await prisma.coupon.findMany({
      where: {
        userId: req.user.userId,
        ...(status && { status }),
      },
      include: {
        offer: { include: { store: { select: { name: true, logoUrl: true, address: true } } } },
      },
      orderBy: { claimedAt: 'desc' },
      take: 20,
      skip: parseInt(page) * 20,
    });
    res.json({ coupons });
  } catch (err) { next(err); }
});

// ── GET /api/coupons/:id ──────────────────────
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const coupon = await prisma.coupon.findUnique({
      where: { id: req.params.id },
      include: {
        offer: { include: { store: true } },
        user: { select: { name: true } },
      },
    });

    if (!coupon) return res.status(404).json({ error: 'Coupon not found' });
    if (coupon.userId !== req.user.userId && req.user.role !== 'STORE_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Not authorized to view this coupon' });
    }

    // Auto-expire
    if (coupon.status === 'ACTIVE' && new Date() > new Date(coupon.expiresAt)) {
      await prisma.coupon.update({ where: { id: coupon.id }, data: { status: 'EXPIRED' } });
      coupon.status = 'EXPIRED';
    }

    res.json({ coupon });
  } catch (err) { next(err); }
});

// ── POST /api/coupons/redeem ──────────────────
router.post('/redeem', authenticate, authorize('STORE_ADMIN', 'SUPER_ADMIN'), redemptionLimiter, async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: 'Token is required' });

    // Get store owned by this admin
    const store = await prisma.store.findFirst({
      where: { ownerId: req.user.userId, isActive: true },
    });
    if (!store && req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'No active store found for your account' });
    }

    const coupon = await validateRedemption({ token, storeId: store?.id });

    const updated = await prisma.coupon.update({
      where: { id: coupon.id },
      data: { status: 'REDEEMED', redeemedAt: new Date() },
      include: {
        offer: { select: { title: true, discountValue: true, offerType: true } },
        user: { select: { name: true } },
      },
    });

    await auditLog({ actorId: req.user.userId, actorRole: 'STORE_ADMIN', action: 'COUPON_REDEEMED', resourceType: 'coupon', resourceId: coupon.id, ipAddress: req.ip });

    res.json({ message: 'Coupon redeemed successfully!', coupon: updated });
  } catch (err) { next(err); }
});

module.exports = router;

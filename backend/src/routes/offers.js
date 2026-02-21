const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { auditLog } = require('../utils/auditLog');

const prisma = new PrismaClient();

// ── GET /api/offers/:id ───────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const offer = await prisma.offer.findUnique({
      where: { id: req.params.id, isDeleted: false },
      include: { store: { select: { id: true, name: true, logoUrl: true, coverUrl: true, address: true, ratingAvg: true, category: true, lat: true, lng: true } } },
    });
    if (!offer) return res.status(404).json({ error: 'Offer not found' });
    res.json({ offer });
  } catch (err) { next(err); }
});

// ── GET /api/offers/store/:storeId ────────────
router.get('/store/:storeId', authenticate, async (req, res, next) => {
  try {
    const { page = 0, status = 'active' } = req.query;
    const where = { storeId: req.params.storeId, isDeleted: false };
    if (status === 'active') { where.isActive = true; where.validUntil = { gte: new Date() }; }
    if (status === 'expired') { where.validUntil = { lt: new Date() }; }
    if (status === 'inactive') { where.isActive = false; }

    const [offers, total] = await Promise.all([
      prisma.offer.findMany({ where, orderBy: { createdAt: 'desc' }, take: 20, skip: parseInt(page) * 20 }),
      prisma.offer.count({ where }),
    ]);
    res.json({ offers, total, page: parseInt(page) });
  } catch (err) { next(err); }
});

// ── POST /api/offers ──────────────────────────
router.post('/', authenticate, authorize('STORE_ADMIN', 'SUPER_ADMIN'), async (req, res, next) => {
  try {
    const { storeId, title, description, offerType, discountValue, minPurchase, maxRedemptions, maxPerUser, validFrom, validUntil, terms, imageUrl, rewardPoints } = req.body;

    if (!storeId || !title || !offerType || !discountValue || !validUntil) {
      return res.status(400).json({ error: 'storeId, title, offerType, discountValue, and validUntil are required' });
    }

    // Verify store ownership
    const store = await prisma.store.findUnique({ where: { id: storeId } });
    if (!store) return res.status(404).json({ error: 'Store not found' });
    if (store.ownerId !== req.user.userId && req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Not authorized to create offers for this store' });
    }

    // Check plan limits
    if (store.plan === 'FREE') {
      const activeCount = await prisma.offer.count({ where: { storeId, isActive: true, isDeleted: false } });
      if (activeCount >= 3) {
        return res.status(403).json({ error: 'Free plan limited to 3 active offers. Upgrade to Pro for unlimited.' });
      }
    }

    const offer = await prisma.offer.create({
      data: {
        storeId, title, description, offerType, discountValue: parseFloat(discountValue),
        minPurchase: parseFloat(minPurchase || 0), maxRedemptions: parseInt(maxRedemptions || 100),
        maxPerUser: parseInt(maxPerUser || 1), validFrom: validFrom ? new Date(validFrom) : new Date(),
        validUntil: new Date(validUntil), terms, imageUrl, rewardPoints: parseInt(rewardPoints || 10),
      },
      include: { store: { select: { name: true } } },
    });

    await auditLog({ actorId: req.user.userId, actorRole: req.user.role, action: 'OFFER_CREATED', resourceType: 'offer', resourceId: offer.id, ipAddress: req.ip });
    res.status(201).json({ offer });
  } catch (err) { next(err); }
});

// ── PATCH /api/offers/:id ─────────────────────
router.patch('/:id', authenticate, authorize('STORE_ADMIN', 'SUPER_ADMIN'), async (req, res, next) => {
  try {
    const offer = await prisma.offer.findUnique({ where: { id: req.params.id }, include: { store: true } });
    if (!offer) return res.status(404).json({ error: 'Offer not found' });
    if (offer.store.ownerId !== req.user.userId && req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const allowed = ['title', 'description', 'discountValue', 'minPurchase', 'maxRedemptions', 'maxPerUser', 'validUntil', 'terms', 'imageUrl', 'isActive', 'rewardPoints'];
    const updateData = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updateData[key] = req.body[key];
    }

    const updated = await prisma.offer.update({ where: { id: req.params.id }, data: updateData });
    await auditLog({ actorId: req.user.userId, actorRole: req.user.role, action: 'OFFER_UPDATED', resourceType: 'offer', resourceId: offer.id, ipAddress: req.ip });
    res.json({ offer: updated });
  } catch (err) { next(err); }
});

// ── DELETE /api/offers/:id ────────────────────
router.delete('/:id', authenticate, authorize('STORE_ADMIN', 'SUPER_ADMIN'), async (req, res, next) => {
  try {
    const offer = await prisma.offer.findUnique({ where: { id: req.params.id }, include: { store: true } });
    if (!offer) return res.status(404).json({ error: 'Offer not found' });
    if (offer.store.ownerId !== req.user.userId && req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await prisma.offer.update({ where: { id: req.params.id }, data: { isDeleted: true, isActive: false } });
    await auditLog({ actorId: req.user.userId, actorRole: req.user.role, action: 'OFFER_DELETED', resourceType: 'offer', resourceId: offer.id, ipAddress: req.ip });
    res.json({ message: 'Offer deleted' });
  } catch (err) { next(err); }
});

// ── POST /api/offers/:id/boost ────────────────
router.post('/:id/boost', authenticate, authorize('STORE_ADMIN'), async (req, res, next) => {
  try {
    const { budget, radius, durationDays } = req.body;
    const offer = await prisma.offer.findUnique({ where: { id: req.params.id }, include: { store: true } });
    if (!offer || offer.store.ownerId !== req.user.userId) return res.status(403).json({ error: 'Not authorized' });
    if (offer.store.plan === 'FREE') return res.status(403).json({ error: 'Upgrade to Pro or Sponsored to use boost campaigns' });

    const endDate = new Date(Date.now() + (durationDays || 7) * 24 * 60 * 60 * 1000);
    const [updatedOffer] = await prisma.$transaction([
      prisma.offer.update({ where: { id: req.params.id }, data: { isBoosted: true, boostBudget: parseFloat(budget), boostRadius: parseInt(radius || 10) } }),
      prisma.ad.create({ data: { storeId: offer.storeId, offerId: offer.id, budget: parseFloat(budget), radius: parseInt(radius || 10), startDate: new Date(), endDate, status: 'ACTIVE' } }),
    ]);

    res.json({ offer: updatedOffer, message: 'Boost campaign started!' });
  } catch (err) { next(err); }
});

module.exports = router;

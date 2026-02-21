const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { auditLog } = require('../utils/auditLog');

const prisma = new PrismaClient();

// ── GET /api/stores ───────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const { category, approved = 'true', page = 0 } = req.query;
    const stores = await prisma.store.findMany({
      where: { isApproved: approved === 'true', isActive: true, isDeleted: false, ...(category && { category }) },
      select: { id: true, name: true, category: true, logoUrl: true, coverUrl: true, ratingAvg: true, address: true, city: true, plan: true },
      take: 20, skip: parseInt(page) * 20,
    });
    res.json({ stores });
  } catch (err) { next(err); }
});

// ── GET /api/stores/:id ───────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const store = await prisma.store.findUnique({
      where: { id: req.params.id },
      include: { offers: { where: { isActive: true, isDeleted: false, validUntil: { gte: new Date() } }, take: 10 } },
    });
    if (!store) return res.status(404).json({ error: 'Store not found' });
    res.json({ store });
  } catch (err) { next(err); }
});

// ── POST /api/stores ──────────────────────────
router.post('/', authenticate, authorize('STORE_ADMIN', 'SUPER_ADMIN'), async (req, res, next) => {
  try {
    const { name, description, category, lat, lng, address, city, phone, website } = req.body;
    if (!name || !category || !lat || !lng || !address || !city) {
      return res.status(400).json({ error: 'name, category, lat, lng, address, city are required' });
    }

    const store = await prisma.store.create({
      data: { ownerId: req.user.userId, name, description, category, lat: parseFloat(lat), lng: parseFloat(lng), address, city, phone, website },
    });
    await auditLog({ actorId: req.user.userId, actorRole: req.user.role, action: 'STORE_CREATED', resourceType: 'store', resourceId: store.id, ipAddress: req.ip });
    res.status(201).json({ store, message: 'Store submitted for approval' });
  } catch (err) { next(err); }
});

// ── PATCH /api/stores/:id ─────────────────────
router.patch('/:id', authenticate, authorize('STORE_ADMIN', 'SUPER_ADMIN'), async (req, res, next) => {
  try {
    const store = await prisma.store.findUnique({ where: { id: req.params.id } });
    if (!store || (store.ownerId !== req.user.userId && req.user.role !== 'SUPER_ADMIN')) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    const allowed = ['name', 'description', 'address', 'phone', 'website', 'logoUrl', 'coverUrl'];
    const updateData = {};
    for (const k of allowed) { if (req.body[k] !== undefined) updateData[k] = req.body[k]; }
    const updated = await prisma.store.update({ where: { id: req.params.id }, data: updateData });
    res.json({ store: updated });
  } catch (err) { next(err); }
});

// ── PATCH /api/stores/:id/plan ────────────────
router.patch('/:id/plan', authenticate, authorize('STORE_ADMIN', 'SUPER_ADMIN'), async (req, res, next) => {
  try {
    const { plan } = req.body;
    if (!['FREE', 'PRO', 'SPONSORED'].includes(plan)) return res.status(400).json({ error: 'Invalid plan' });
    const store = await prisma.store.update({ where: { id: req.params.id }, data: { plan } });
    await auditLog({ actorId: req.user.userId, actorRole: req.user.role, action: 'STORE_PLAN_CHANGED', resourceType: 'store', resourceId: store.id, metadata: { plan }, ipAddress: req.ip });
    res.json({ store });
  } catch (err) { next(err); }
});

module.exports = router;

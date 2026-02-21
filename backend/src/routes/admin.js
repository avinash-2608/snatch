const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { auditLog } = require('../utils/auditLog');

const prisma = new PrismaClient();

// ── GET /api/admin/stores/pending ─────────────
router.get('/stores/pending', authenticate, authorize('SUPER_ADMIN'), async (req, res, next) => {
  try {
    const stores = await prisma.store.findMany({ where: { isApproved: false, isDeleted: false }, include: { offers: { take: 3 } }, orderBy: { createdAt: 'desc' } });
    res.json({ stores });
  } catch (err) { next(err); }
});

// ── POST /api/admin/stores/:id/approve ────────
router.post('/stores/:id/approve', authenticate, authorize('SUPER_ADMIN'), async (req, res, next) => {
  try {
    const store = await prisma.store.update({ where: { id: req.params.id }, data: { isApproved: true } });
    await auditLog({ actorId: req.user.userId, actorRole: 'SUPER_ADMIN', action: 'STORE_APPROVED', resourceType: 'store', resourceId: store.id, ipAddress: req.ip });
    res.json({ store, message: 'Store approved' });
  } catch (err) { next(err); }
});

// ── POST /api/admin/stores/:id/reject ─────────
router.post('/stores/:id/reject', authenticate, authorize('SUPER_ADMIN'), async (req, res, next) => {
  try {
    const { reason } = req.body;
    const store = await prisma.store.update({ where: { id: req.params.id }, data: { isActive: false } });
    await auditLog({ actorId: req.user.userId, actorRole: 'SUPER_ADMIN', action: 'STORE_REJECTED', resourceType: 'store', resourceId: store.id, metadata: { reason }, ipAddress: req.ip });
    res.json({ message: 'Store rejected' });
  } catch (err) { next(err); }
});

// ── POST /api/admin/users/:id/suspend ─────────
router.post('/users/:id/suspend', authenticate, authorize('SUPER_ADMIN'), async (req, res, next) => {
  try {
    await prisma.user.update({ where: { id: req.params.id }, data: { isActive: false, refreshTokenHash: null } });
    await auditLog({ actorId: req.user.userId, actorRole: 'SUPER_ADMIN', action: 'USER_SUSPENDED', resourceType: 'user', resourceId: req.params.id, ipAddress: req.ip });
    res.json({ message: 'User suspended and sessions revoked' });
  } catch (err) { next(err); }
});

// ── GET /api/admin/audit-logs ─────────────────
router.get('/audit-logs', authenticate, authorize('SUPER_ADMIN'), async (req, res, next) => {
  try {
    const { page = 0, action, actorRole } = req.query;
    const logs = await prisma.auditLog.findMany({
      where: { ...(action && { action: { contains: action, mode: 'insensitive' } }), ...(actorRole && { actorRole }) },
      include: { actor: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
      skip: parseInt(page) * 50,
    });
    res.json({ logs });
  } catch (err) { next(err); }
});

// ── PATCH /api/admin/stores/:id/commission ────
router.patch('/stores/:id/commission', authenticate, authorize('SUPER_ADMIN'), async (req, res, next) => {
  try {
    const { commissionRate } = req.body;
    if (commissionRate < 0 || commissionRate > 1) return res.status(400).json({ error: 'Commission must be between 0 and 1 (e.g. 0.05 = 5%)' });
    const store = await prisma.store.update({ where: { id: req.params.id }, data: { commissionRate: parseFloat(commissionRate) } });
    await auditLog({ actorId: req.user.userId, actorRole: 'SUPER_ADMIN', action: 'COMMISSION_UPDATED', resourceType: 'store', resourceId: store.id, metadata: { commissionRate }, ipAddress: req.ip });
    res.json({ store });
  } catch (err) { next(err); }
});

module.exports = router;

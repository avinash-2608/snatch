const { PrismaClient } = require('@prisma/client');
const { auditLog } = require('../utils/auditLog');
const prisma = new PrismaClient();

/**
 * Validates a coupon claim attempt against all fraud rules.
 * Throws an error with appropriate message if any rule is violated.
 */
const validateCouponClaim = async ({ userId, offerId, ipAddress }) => {
  const [offer, userClaimCount, ipClaimsLastHour] = await Promise.all([
    prisma.offer.findUnique({
      where: { id: offerId },
      select: {
        id: true, maxRedemptions: true, redemptionsCount: true,
        maxPerUser: true, validUntil: true, isActive: true,
      },
    }),
    prisma.coupon.count({ where: { userId, offerId } }),
    prisma.coupon.count({
      where: {
        ipAddress,
        claimedAt: { gte: new Date(Date.now() - 60 * 60 * 1000) },
      },
    }),
  ]);

  if (!offer || !offer.isActive) {
    throw Object.assign(new Error('Offer is no longer available'), { status: 410 });
  }
  if (new Date() > new Date(offer.validUntil)) {
    throw Object.assign(new Error('This offer has expired'), { status: 410 });
  }
  if (offer.redemptionsCount >= offer.maxRedemptions) {
    throw Object.assign(new Error('This offer has reached its maximum redemptions'), { status: 409 });
  }
  if (userClaimCount >= offer.maxPerUser) {
    throw Object.assign(new Error('You have already claimed this offer'), { status: 409 });
  }

  // Suspicious: > 10 claims from same IP in last hour
  if (ipClaimsLastHour > 10) {
    await auditLog({
      actorId: userId,
      action: 'SUSPICIOUS_CLAIM_ATTEMPT',
      resourceType: 'offer',
      resourceId: offerId,
      ipAddress,
      metadata: { ipClaimsLastHour },
    });
    throw Object.assign(new Error('Suspicious activity detected. Please try again later.'), { status: 429 });
  }

  return offer;
};

/**
 * Validates a redemption attempt at store side.
 */
const validateRedemption = async ({ token, storeId }) => {
  const coupon = await prisma.coupon.findUnique({
    where: { token },
    include: {
      offer: { select: { storeId: true, validUntil: true, title: true } },
      user: { select: { name: true } },
    },
  });

  if (!coupon) {
    throw Object.assign(new Error('Invalid coupon token'), { status: 404 });
  }
  if (coupon.offer.storeId !== storeId) {
    throw Object.assign(new Error('This coupon is not for your store'), { status: 403 });
  }
  if (coupon.status === 'REDEEMED') {
    await auditLog({ action: 'DOUBLE_REDEMPTION_ATTEMPT', resourceType: 'coupon', resourceId: coupon.id, metadata: { token } });
    throw Object.assign(new Error('This coupon has already been redeemed'), { status: 409 });
  }
  if (coupon.status === 'EXPIRED' || new Date() > new Date(coupon.expiresAt)) {
    throw Object.assign(new Error('This coupon has expired'), { status: 410 });
  }
  if (coupon.status === 'INVALID') {
    throw Object.assign(new Error('This coupon is invalid'), { status: 400 });
  }

  return coupon;
};

module.exports = { validateCouponClaim, validateRedemption };

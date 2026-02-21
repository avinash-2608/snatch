const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * Core hybrid recommendation scoring engine.
 * Combines: Content-Based (30%) + Collaborative (20%) + Distance (20%)
 *         + Trending (15%) + Urgency (10%) + Boost (5%)
 */

// ── Distance Score (closer = higher) ─────────
const getDistanceScore = (distanceMeters, maxRadiusMeters) => {
  if (distanceMeters >= maxRadiusMeters) return 0;
  return 1 - (distanceMeters / maxRadiusMeters);
};

// ── Urgency Score (ending-soon FOMO) ─────────
const getUrgencyScore = (validUntil) => {
  const hoursRemaining = (new Date(validUntil) - new Date()) / (1000 * 60 * 60);
  if (hoursRemaining <= 0) return 0;
  return Math.exp(-hoursRemaining / 48); // exponential decay, peaks as expiry approaches
};

// ── Trending Score (viral velocity) ──────────
const getTrendingScore = (claimsLast24h, maxRedemptions) => {
  if (!maxRedemptions) return 0;
  return Math.min(claimsLast24h / maxRedemptions, 1);
};

// ── User Preference Score (content-based) ────
const getUserPreferenceScore = (categoryScores, offerCategory) => {
  const score = categoryScores.find(s => s.category === offerCategory)?.score || 0;
  return Math.min(score / 10, 1); // normalize 0-10 to 0-1
};

// ── Collaborative Score ───────────────────────
const getCollaborativeScore = async (offerId, userId) => {
  try {
    // Find users with similar category profiles
    const userScores = await prisma.userCategoryScore.findMany({
      where: { userId },
    });
    if (!userScores.length) return 0;

    // Get top 50 offers claimed by similar users (approximation)
    const claimedByOthers = await prisma.coupon.count({
      where: { offerId, status: { in: ['ACTIVE', 'REDEEMED'] } },
    });
    const totalUsers = await prisma.user.count({ where: { isActive: true } });
    return Math.min(claimedByOthers / Math.max(totalUsers * 0.1, 1), 1);
  } catch (_) { return 0; }
};

// ── Main Scoring Function ─────────────────────
const computeHybridScore = async ({ offer, distanceMeters, maxRadiusMeters, categoryScores, userId }) => {
  const [collabScore] = await Promise.all([
    getCollaborativeScore(offer.id, userId),
  ]);

  const userPrefScore  = getUserPreferenceScore(categoryScores, offer.store?.category || '');
  const distanceScore  = getDistanceScore(distanceMeters, maxRadiusMeters);
  const trendingScore  = getTrendingScore(offer.claimsLast24h, offer.maxRedemptions);
  const urgencyScore   = getUrgencyScore(offer.validUntil);
  const boostScore     = offer.isBoosted
    ? Math.min((offer.boostBudget - offer.boostSpent) * 0.1, 1)
    : 0;

  return (
    userPrefScore  * 0.30 +
    collabScore    * 0.20 +
    distanceScore  * 0.20 +
    trendingScore  * 0.15 +
    urgencyScore   * 0.10 +
    boostScore     * 0.05
  );
};

// ── Build Ranked Feed ─────────────────────────
const buildRankedFeed = (scoredOffers) => {
  // Sort by score
  scoredOffers.sort((a, b) => b.hybridScore - a.hybridScore);

  const total = scoredOffers.length;
  if (total === 0) return [];

  // Separate into sponsored vs organic
  const sponsored  = scoredOffers.filter(o => o.isBoosted);
  const organic    = scoredOffers.filter(o => !o.isBoosted);

  // Interleave: 1 sponsored every 7 organic
  const result = [];
  let sIdx = 0, oIdx = 0;

  while (oIdx < organic.length || sIdx < sponsored.length) {
    // Add up to 6 organic
    for (let i = 0; i < 6 && oIdx < organic.length; i++, oIdx++) {
      result.push({ ...organic[oIdx], feedType: 'personalized' });
    }
    // Add 1 sponsored
    if (sIdx < sponsored.length) {
      result.push({ ...sponsored[sIdx++], feedType: 'sponsored' });
    }
  }

  return result;
};

// ── Update Category Score (after user activity) ───
const updateCategoryScore = async (userId, category, delta) => {
  if (!category) return;
  try {
    const existing = await prisma.userCategoryScore.findUnique({
      where: { userId_category: { userId, category } },
    });

    if (existing) {
      const newScore = Math.max(0, Math.min(10, existing.score + delta));
      await prisma.userCategoryScore.update({
        where: { userId_category: { userId, category } },
        data: { score: newScore },
      });
    } else {
      await prisma.userCategoryScore.create({
        data: { userId, category, score: Math.max(0, delta) },
      });
    }
  } catch (_) {}
};

// ── Activity Score Deltas ─────────────────────
const ACTIVITY_DELTAS = {
  view: 0.1, click: 0.3, claim: 1.0, search: 0.2, save: 0.5, dismiss: -0.2,
};

const trackActivity = async (userId, action, offer) => {
  try {
    await prisma.userActivity.create({
      data: { userId, offerId: offer?.id, action, category: offer?.store?.category },
    });
    const delta = ACTIVITY_DELTAS[action] || 0;
    if (delta && offer?.store?.category) {
      await updateCategoryScore(userId, offer.store.category, delta);
    }
  } catch (_) {}
};

module.exports = { computeHybridScore, buildRankedFeed, trackActivity, updateCategoryScore };

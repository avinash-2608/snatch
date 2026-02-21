const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');
const { computeHybridScore, buildRankedFeed } = require('../services/recommendationEngine');

const prisma = new PrismaClient();

// ── GET /api/feed ─────────────────────────────
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { page = 0, limit = 20 } = req.query;
    const pageNum = parseInt(page);
    const limitNum = Math.min(parseInt(limit), 40);

    // Get user with location and category scores
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { lat: true, lng: true, radiusPref: true, categoryScores: true },
    });

    if (!user?.lat || !user?.lng) {
      return res.status(400).json({ error: 'Please set your location to see offers' });
    }

    const radiusMeters = (user.radiusPref || 20) * 1000;

    // Raw PostGIS query for geo-filtered offers
    const offers = await prisma.$queryRaw`
      SELECT 
        o.*,
        s.name AS "storeName",
        s.logo_url AS "storeLogoUrl",
        s.category AS "storeCategory",
        s.rating_avg AS "storeRating",
        s.address AS "storeAddress",
        ST_Distance(
          ST_MakePoint(s.lng, s.lat)::geography,
          ST_MakePoint(${user.lng}, ${user.lat})::geography
        ) AS "distanceMeters"
      FROM offers o
      JOIN stores s ON o.store_id = s.id
      WHERE 
        ST_DWithin(
          ST_MakePoint(s.lng, s.lat)::geography,
          ST_MakePoint(${user.lng}, ${user.lat})::geography,
          ${radiusMeters}
        )
        AND o.is_active = true
        AND o.is_deleted = false
        AND s.is_approved = true
        AND s.is_active = true
        AND o.valid_until > NOW()
        AND o.redemptions_count < o.max_redemptions
      LIMIT ${limitNum * 3}
    `;

    if (!offers.length) {
      return res.json({ offers: [], page: pageNum, hasMore: false, total: 0 });
    }

    // Compute hybrid scores
    const scored = await Promise.all(
      offers.map(async (offer) => {
        const hybridScore = await computeHybridScore({
          offer: {
            ...offer,
            store: { category: offer.storeCategory },
          },
          distanceMeters: parseFloat(offer.distanceMeters),
          maxRadiusMeters: radiusMeters,
          categoryScores: user.categoryScores,
          userId: req.user.userId,
        });
        return { ...offer, hybridScore, distanceKm: (offer.distanceMeters / 1000).toFixed(1) };
      })
    );

    // Build ranked & interleaved feed
    const rankedFeed = buildRankedFeed(scored);

    // Paginate
    const startIdx = pageNum * limitNum;
    const paginated = rankedFeed.slice(startIdx, startIdx + limitNum);

    res.json({
      offers: paginated,
      page: pageNum,
      hasMore: startIdx + limitNum < rankedFeed.length,
      total: rankedFeed.length,
    });
  } catch (err) { next(err); }
});

// ── GET /api/feed/trending ────────────────────
router.get('/trending', authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { lat: true, lng: true, radiusPref: true },
    });

    if (!user?.lat) return res.json({ offers: [] });

    const radiusMeters = (user.radiusPref || 20) * 1000;

    const trending = await prisma.$queryRaw`
      SELECT o.*, s.name AS "storeName", s.logo_url AS "storeLogoUrl", s.category AS "storeCategory",
        ST_Distance(ST_MakePoint(s.lng, s.lat)::geography, ST_MakePoint(${user.lng}, ${user.lat})::geography) AS "distanceMeters"
      FROM offers o
      JOIN stores s ON o.store_id = s.id
      WHERE ST_DWithin(ST_MakePoint(s.lng, s.lat)::geography, ST_MakePoint(${user.lng}, ${user.lat})::geography, ${radiusMeters})
        AND o.is_active = true AND o.is_deleted = false AND s.is_approved = true AND o.valid_until > NOW()
      ORDER BY o.claims_last_24h DESC, o.redemptions_count DESC
      LIMIT 15
    `;

    res.json({ offers: trending.map(o => ({ ...o, distanceKm: (o.distanceMeters / 1000).toFixed(1) })) });
  } catch (err) { next(err); }
});

// ── GET /api/feed/sponsored ───────────────────
router.get('/sponsored', authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { lat: true, lng: true, radiusPref: true },
    });

    if (!user?.lat) return res.json({ offers: [] });

    const radiusMeters = (user.radiusPref || 20) * 1000;

    const sponsored = await prisma.$queryRaw`
      SELECT o.*, s.name AS "storeName", s.logo_url AS "storeLogoUrl", s.category AS "storeCategory",
        ST_Distance(ST_MakePoint(s.lng, s.lat)::geography, ST_MakePoint(${user.lng}, ${user.lat})::geography) AS "distanceMeters"
      FROM offers o
      JOIN stores s ON o.store_id = s.id
      WHERE ST_DWithin(ST_MakePoint(s.lng, s.lat)::geography, ST_MakePoint(${user.lng}, ${user.lat})::geography, ${radiusMeters})
        AND o.is_active = true AND o.is_boosted = true AND o.boost_budget > o.boost_spent
        AND o.is_deleted = false AND s.is_approved = true AND o.valid_until > NOW()
      ORDER BY (o.boost_budget - o.boost_spent) DESC
      LIMIT 5
    `;

    res.json({ offers: sponsored.map(o => ({ ...o, distanceKm: (o.distanceMeters / 1000).toFixed(1) })) });
  } catch (err) { next(err); }
});

module.exports = router;

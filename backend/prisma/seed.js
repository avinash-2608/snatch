const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const CATEGORIES = ['Food & Dining', 'Fashion', 'Electronics', 'Beauty & Wellness', 'Fitness', 'Travel', 'Home & Decor', 'Grocery'];

async function main() {
  console.log('🌱 Seeding GeoOffer database...\n');

  // ── Create Super Admin ─────────────────────
  const adminHash = await bcrypt.hash('Admin@123!', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@geooffer.app' },
    update: {},
    create: {
      email: 'admin@geooffer.app',
      passwordHash: adminHash,
      name: 'Super Admin',
      role: 'SUPER_ADMIN',
      isActive: true,
      emailVerified: true,
    },
  });
  console.log(`✓ Super Admin: admin@geooffer.app / Admin@123!`);

  // ── Create Store Admin ─────────────────────
  const storeAdminHash = await bcrypt.hash('Store@123!', 12);
  const storeAdmin = await prisma.user.upsert({
    where: { email: 'store@geooffer.app' },
    update: {},
    create: {
      email: 'store@geooffer.app',
      passwordHash: storeAdminHash,
      name: 'Raj Kumar',
      role: 'STORE_ADMIN',
      isActive: true,
      emailVerified: true,
    },
  });
  console.log(`✓ Store Admin: store@geooffer.app / Store@123!`);

  // ── Create Demo User ───────────────────────
  const userHash = await bcrypt.hash('User@123!', 12);
  const demoUser = await prisma.user.upsert({
    where: { email: 'user@geooffer.app' },
    update: {},
    create: {
      email: 'user@geooffer.app',
      passwordHash: userHash,
      name: 'Priya Sharma',
      role: 'USER',
      lat: 12.9716,   // Bangalore
      lng: 77.5946,
      radiusPref: 20,
      rewardPoints: 240,
      tier: 'BRONZE',
      isActive: true,
      emailVerified: true,
    },
  });
  console.log(`✓ Demo User: user@geooffer.app / User@123!\n`);

  // ── Set user category scores ───────────────
  const userCategories = ['Food & Dining', 'Electronics', 'Fitness'];
  for (const cat of userCategories) {
    await prisma.userCategoryScore.upsert({
      where: { userId_category: { userId: demoUser.id, category: cat } },
      update: {},
      create: { userId: demoUser.id, category: cat, score: 0.6 },
    });
  }

  // ── Create Demo Stores ─────────────────────
  const storeData = [
    { name: 'Dominos Express Koramangala', category: 'Food & Dining', lat: 12.9352, lng: 77.6245, city: 'Bangalore', address: '5th Block, Koramangala' },
    { name: 'Brew & Co. Coffee House', category: 'Food & Dining', lat: 12.9698, lng: 77.5970, city: 'Bangalore', address: 'MG Road, Brigade Road' },
    { name: 'TechWorld Electronics', category: 'Electronics', lat: 12.9766, lng: 77.6009, city: 'Bangalore', address: 'Indiranagar 100ft Road' },
    { name: 'FitZone Gym & Spa', category: 'Fitness', lat: 12.9551, lng: 77.6215, city: 'Bangalore', address: 'HSR Layout Sector 4' },
    { name: 'Nykaa Studio', category: 'Beauty & Wellness', lat: 12.9716, lng: 77.5946, city: 'Bangalore', address: 'Jayanagar 4th Block' },
    { name: 'Levi\'s Brand Store', category: 'Fashion', lat: 12.9822, lng: 77.6108, city: 'Bangalore', address: 'UB City Mall, Vittal Mallya Road' },
  ];

  const createdStores = [];
  for (const s of storeData) {
    const store = await prisma.store.upsert({
      where: { id: `seed-store-${s.name.toLowerCase().replace(/\s+/g, '-').slice(0, 20)}` },
      update: {},
      create: {
        id: `seed-store-${s.name.toLowerCase().replace(/\s+/g, '-').slice(0, 20)}`,
        ownerId: storeAdmin.id,
        ...s,
        plan: ['FREE', 'PRO', 'SPONSORED'][Math.floor(Math.random() * 3)] as any,
        isApproved: true,
        ratingAvg: 3.8 + Math.random() * 1.2,
        commissionRate: 0.04,
        logoUrl: null,
      },
    });
    createdStores.push(store);
  }
  console.log(`✓ Created ${createdStores.length} demo stores\n`);

  // ── Create Demo Offers ─────────────────────
  const offerData = [
    {
      storeIdx: 0,
      title: '40% Off All Pizzas This Weekend',
      offerType: 'PERCENT_DISCOUNT',
      discountValue: 40,
      maxRedemptions: 200,
      claimsLast24h: 34,
      rewardPoints: 20,
    },
    {
      storeIdx: 0,
      title: 'Buy 1 Pasta Get 1 Free',
      offerType: 'BOGO',
      discountValue: 0,
      maxRedemptions: 100,
      claimsLast24h: 18,
      isBoosted: true,
      boostBudget: 2000,
      rewardPoints: 15,
    },
    {
      storeIdx: 1,
      title: '₹100 Off on Orders Above ₹400',
      offerType: 'FLAT_DISCOUNT',
      discountValue: 100,
      minPurchase: 400,
      maxRedemptions: 150,
      claimsLast24h: 11,
      rewardPoints: 10,
    },
    {
      storeIdx: 2,
      title: '₹1500 Off on Laptops Above ₹40,000',
      offerType: 'FLAT_DISCOUNT',
      discountValue: 1500,
      minPurchase: 40000,
      maxRedemptions: 30,
      isBoosted: true,
      boostBudget: 5000,
      claimsLast24h: 8,
      rewardPoints: 50,
    },
    {
      storeIdx: 2,
      title: '20% Cashback on Earphones',
      offerType: 'CASHBACK',
      discountValue: 20,
      maxRedemptions: 80,
      claimsLast24h: 22,
      rewardPoints: 25,
    },
    {
      storeIdx: 3,
      title: '3 Month Gym Membership at 50% Off',
      offerType: 'PERCENT_DISCOUNT',
      discountValue: 50,
      maxRedemptions: 50,
      claimsLast24h: 5,
      rewardPoints: 100,
    },
    {
      storeIdx: 4,
      title: 'Buy Any 2 Get 1 Free on Skincare',
      offerType: 'BOGO',
      discountValue: 0,
      maxRedemptions: 120,
      claimsLast24h: 15,
      rewardPoints: 20,
    },
    {
      storeIdx: 5,
      title: '30% Off All Denim — Summer Sale',
      offerType: 'PERCENT_DISCOUNT',
      discountValue: 30,
      maxRedemptions: 200,
      isBoosted: true,
      boostBudget: 3000,
      claimsLast24h: 27,
      rewardPoints: 15,
    },
  ];

  let offerCount = 0;
  for (const od of offerData) {
    const store = createdStores[od.storeIdx];
    await prisma.offer.create({
      data: {
        storeId: store.id,
        title: od.title,
        offerType: od.offerType as any,
        discountValue: od.discountValue,
        minPurchase: od.minPurchase || 0,
        maxRedemptions: od.maxRedemptions,
        redemptionsCount: Math.floor(od.maxRedemptions * 0.15),
        maxPerUser: 1,
        validFrom: new Date(),
        validUntil: new Date(Date.now() + (3 + Math.floor(Math.random() * 28)) * 24 * 60 * 60 * 1000),
        isActive: true,
        isBoosted: od.isBoosted || false,
        boostBudget: od.boostBudget || 0,
        claimsLast24h: od.claimsLast24h,
        rewardPoints: od.rewardPoints,
      },
    });
    offerCount++;
  }
  console.log(`✓ Created ${offerCount} demo offers\n`);

  // ── Create sample reward transactions ─────
  await prisma.rewardTransaction.createMany({
    data: [
      { userId: demoUser.id, type: 'earn', points: 20, source: 'OFFER_CLAIM', balanceAfter: 20 },
      { userId: demoUser.id, type: 'earn', points: 15, source: 'OFFER_CLAIM', balanceAfter: 35 },
      { userId: demoUser.id, type: 'earn', points: 100, source: 'REFERRAL', balanceAfter: 135 },
      { userId: demoUser.id, type: 'earn', points: 50, source: 'OFFER_CLAIM', balanceAfter: 185 },
      { userId: demoUser.id, type: 'redeem', points: -50, source: 'MANUAL_REDEEM', balanceAfter: 135 },
      { userId: demoUser.id, type: 'earn', points: 105, source: 'OFFER_CLAIM', balanceAfter: 240 },
    ],
    skipDuplicates: true,
  });
  console.log('✓ Created reward transaction history\n');

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('✅ Seed complete! Quick reference:');
  console.log('');
  console.log('  Super Admin:  admin@geooffer.app / Admin@123!');
  console.log('  Store Admin:  store@geooffer.app / Store@123!');
  console.log('  Demo User:    user@geooffer.app  / User@123!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => { console.error(e); prisma.$disconnect(); process.exit(1); });

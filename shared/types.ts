// shared/types.ts
// Enums and interfaces aligned to backend/prisma/schema.prisma and frontend/lib/store.ts

// ── Enums (match backend/prisma/schema.prisma exactly) ──
export type UserRole = 'USER' | 'STORE_ADMIN' | 'SUPER_ADMIN';
export type UserTier = 'BRONZE' | 'SILVER' | 'GOLD';
export type UserPlan = 'FREE' | 'PREMIUM';
export type StorePlan = 'FREE' | 'PRO' | 'SPONSORED';
export type OfferType = 'PERCENT_DISCOUNT' | 'FLAT_DISCOUNT' | 'BOGO' | 'CASHBACK';
export type CouponStatus = 'ACTIVE' | 'REDEEMED' | 'EXPIRED' | 'INVALID';
export type AdStatus = 'ACTIVE' | 'PAUSED' | 'EXHAUSTED' | 'ENDED';

// ── User (matches useAuthStore in frontend/lib/store.ts) ──
export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  role: UserRole;
  lat?: number;
  lng?: number;
  radiusPref: number;
  tier: UserTier;
  rewardPoints: number;
  referralCode: string;
  plan: UserPlan;
  isActive: boolean;
  createdAt: string;
  stripeCustomerId?: string;
}

// ── Store ──────────────────────────────────────────────────
export interface Store {
  id: string;
  ownerId: string;
  name: string;
  description?: string;
  category: string;
  lat: number;
  lng: number;
  address: string;
  city: string;
  logoUrl?: string;
  coverUrl?: string;
  phone?: string;
  website?: string;
  ratingAvg: number;
  totalRatings: number;
  plan: StorePlan;
  isApproved: boolean;
  isActive: boolean;
  commissionRate: number;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  createdAt: string;
  distanceKm?: number;
}

// ── Offer ──────────────────────────────────────────────────
export interface Offer {
  id: string;
  storeId: string;
  title: string;
  description?: string;
  offerType: OfferType;
  discountValue: number;
  minPurchase: number;
  maxRedemptions: number;
  redemptionsCount: number;
  maxPerUser: number;
  validFrom: string;
  validUntil: string;
  terms?: string;
  imageUrl?: string;
  isActive: boolean;
  isBoosted: boolean;
  boostBudget: number;
  boostSpent: number;
  claimsLast24h: number;
  rewardPoints: number;
  createdAt: string;
  store?: Store;
  distanceKm?: number;
  hybridScore?: number;
}

// ── Coupon ─────────────────────────────────────────────────
export interface Coupon {
  id: string;
  offerId: string;
  userId: string;
  token: string;
  qrData: string;
  claimedAt: string;
  redeemedAt?: string;
  expiresAt: string;
  status: CouponStatus;
  ipAddress?: string;
  offer?: Offer;
  user?: { name: string; email: string };
}

// ── RewardTransaction ──────────────────────────────────────
export interface RewardTransaction {
  id: string;
  userId: string;
  type: 'earn' | 'redeem';
  points: number;
  source: string;
  referenceId?: string;
  balanceAfter: number;
  createdAt: string;
}

// ── AuditLog ───────────────────────────────────────────────
export interface AuditLog {
  id: string;
  actorId?: string;
  actorRole?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  ipAddress?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  actor?: { name: string; email: string };
}

// Map Supabase (snake_case) row to User for frontend/store
export function mapDbUser(row: Record<string, unknown> | null): User | null {
  if (!row) return null;
  return {
    id: row.id as string,
    email: (row.email as string) ?? '',
    name: (row.name as string) ?? '',
    avatarUrl: row.avatar_url as string | undefined,
    role: (row.role as UserRole) ?? 'USER',
    lat: row.lat as number | undefined,
    lng: row.lng as number | undefined,
    radiusPref: (row.radius_pref as number) ?? 20,
    tier: (row.tier as UserTier) ?? 'BRONZE',
    rewardPoints: (row.reward_points as number) ?? 0,
    referralCode: (row.referral_code as string) ?? '',
    plan: (row.plan as UserPlan) ?? 'FREE',
    isActive: (row.is_active as boolean) ?? true,
    createdAt: (row.created_at as string) ?? '',
    stripeCustomerId: row.stripe_customer_id as string | undefined,
  };
}

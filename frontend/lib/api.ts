// frontend/lib/api.ts — Supabase-backed API (replaces Express/axios)
import { createClient } from '@supabase/supabase-js';
import { mapDbUser } from '../../shared/types';

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  }
);

function throwErr(message: string, status?: number) {
  const err: { response?: { data: { error: string }; status?: number } } = new Error(message) as never;
  err.response = { data: { error: message }, status };
  throw err;
}

// ── authApi ────────────────────────────────────────────────
export const authApi = {
  register: async (data: {
    email: string;
    password: string;
    name: string;
    referralCode?: string;
  }) => {
    const { data: res, error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: {
          name: data.name,
          role: 'USER',
          referral_code: data.referralCode,
        },
      },
    });
    if (error) throwErr(error.message);
    let profile = res.user
      ? await supabase.from('users').select('*').eq('id', res.user.id).single()
      : { data: null };
    if (!profile.data && res.user) {
      await new Promise((r) => setTimeout(r, 500));
      profile = await supabase.from('users').select('*').eq('id', res.user.id).single();
    }
    const user = mapDbUser(profile.data as Record<string, unknown> | null);
    return {
      data: {
        user,
        accessToken: res.session?.access_token ?? '',
        refreshToken: res.session?.refresh_token ?? '',
      },
    };
  },
  login: async (data: { email: string; password: string }) => {
    const { data: res, error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });
    if (error) throwErr(error.message);
    const { data: profile } = await supabase
      .from('users')
      .select('*')
      .eq('id', res.user!.id)
      .single();
    const user = mapDbUser(profile as Record<string, unknown> | null);
    return {
      data: {
        user,
        accessToken: res.session?.access_token ?? '',
        refreshToken: res.session?.refresh_token ?? '',
      },
    };
  },
  logout: async () => {
    await supabase.auth.signOut();
    return { data: {} };
  },
};

// ── userApi ────────────────────────────────────────────────
export const userApi = {
  getMe: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throwErr('Not authenticated', 401);
    const { data } = await supabase.from('users').select('*').eq('id', user.id).single();
    return { data: { user: mapDbUser(data as Record<string, unknown> | null) } };
  },
  updateMe: async (updates: Record<string, unknown>) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throwErr('Not authenticated', 401);
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', user.id)
      .select()
      .single();
    if (error) throwErr(error.message);
    return { data: { user: mapDbUser(data as Record<string, unknown> | null) } };
  },
  setPreferences: async (categories: string[]) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throwErr('Not authenticated', 401);
    const rows = categories.map((cat) => ({
      user_id: user.id,
      category: cat,
      score: 0.6,
    }));
    await supabase.from('user_category_scores').upsert(rows, {
      onConflict: 'user_id,category',
    });
    return { data: {} };
  },
};

// ── feedApi ────────────────────────────────────────────────
export const feedApi = {
  getFeed: async (params?: { page?: number; limit?: number; filter?: string }) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throwErr('Not authenticated', 401);
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/recommendation-engine`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(params ?? {}),
      }
    );
    const json = await res.json();
    if (!res.ok) throwErr(json.error ?? 'Feed failed', res.status);
    return { data: json };
  },
  getTrending: async () => {
    const { data, error } = await supabase
      .from('offers')
      .select('*, store:stores(name, logo_url, category, rating_avg, address)')
      .eq('is_active', true)
      .eq('is_deleted', false)
      .gt('valid_until', new Date().toISOString())
      .order('claims_last_24h', { ascending: false })
      .limit(10);
    if (error) throwErr(error.message);
    return { data: { offers: data } };
  },
  getSponsored: async () => {
    const { data, error } = await supabase
      .from('offers')
      .select('*, store:stores(name, logo_url, category, rating_avg, address, cover_url)')
      .eq('is_active', true)
      .eq('is_deleted', false)
      .eq('is_boosted', true)
      .gt('valid_until', new Date().toISOString())
      .limit(5);
    if (error) throwErr(error.message);
    return { data: { offers: data } };
  },
};

// ── offerApi ───────────────────────────────────────────────
export const offerApi = {
  getOffer: async (id: string) => {
    const { data, error } = await supabase
      .from('offers')
      .select('*, store:stores(*)')
      .eq('id', id)
      .single();
    if (error) throwErr(error.message);
    return { data: { offer: data } };
  },
  getStoreOffers: async (storeId: string) => {
    const { data, error } = await supabase
      .from('offers')
      .select('*')
      .eq('store_id', storeId)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false });
    if (error) throwErr(error.message);
    return { data: { offers: data } };
  },
  createOffer: async (form: Record<string, string>) => {
    const { data, error } = await supabase
      .from('offers')
      .insert({
        store_id: form.storeId,
        title: form.title,
        description: form.description ?? null,
        offer_type: form.offerType,
        discount_value: parseFloat(form.discountValue),
        min_purchase: parseFloat(form.minPurchase || '0'),
        max_redemptions: parseInt(form.maxRedemptions, 10),
        max_per_user: parseInt(form.maxPerUser, 10),
        valid_until: form.validUntil,
        terms: form.terms ?? null,
        reward_points: parseInt(form.rewardPoints, 10),
      })
      .select()
      .single();
    if (error) throwErr(error.message);
    return { data: { offer: data } };
  },
  updateOffer: async (id: string, updates: Record<string, unknown>) => {
    const { data, error } = await supabase
      .from('offers')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throwErr(error.message);
    return { data: { offer: data } };
  },
  deleteOffer: async (id: string) => {
    await supabase.from('offers').update({ is_deleted: true }).eq('id', id);
    return { data: {} };
  },
  boostOffer: async (id: string, boostData: Record<string, unknown>) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throwErr('Not authenticated', 401);
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/payment-process`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
          Origin: typeof window !== 'undefined' ? window.location.origin : '',
        },
        body: JSON.stringify({ type: 'boost', offer_id: id, ...boostData }),
      }
    );
    const json = await res.json();
    if (!res.ok) throwErr(json.error ?? 'Boost failed', res.status);
    return { data: json };
  },
};

// ── couponApi ──────────────────────────────────────────────
export const couponApi = {
  claim: async (offerId: string) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throwErr('Not authenticated', 401);
    const fraudRes = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/fraud-detect`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ offer_id: offerId, ip_address: '0.0.0.0' }),
      }
    );
    const fraudData = await fraudRes.json();
    if (!fraudData.allowed)
      throw { response: { data: { error: fraudData.reason }, status: fraudRes.status } };

    const rnd = () => Math.random().toString(36).slice(2, 6).toUpperCase();
    const token = `GEO-${rnd()}-${rnd()}-${rnd()}`;
    const { data: offer } = await supabase
      .from('offers')
      .select('valid_until, reward_points')
      .eq('id', offerId)
      .single();
    const validUntil = offer?.valid_until
      ? new Date(offer.valid_until as string).getTime()
      : Date.now();
    const expiresAt = new Date(
      Math.min(validUntil, Date.now() + 48 * 3_600_000)
    );

    const { data: coupon, error } = await supabase
      .from('coupons')
      .insert({
        offer_id: offerId,
        user_id: session.user.id,
        token,
        qr_data: JSON.stringify({ token, offerId }),
        expires_at: expiresAt.toISOString(),
      })
      .select()
      .single();
    if (error) throwErr(error.message);

    await supabase.rpc('increment_offer_claims', { offer_id: offerId });
    const { data: userRow } = await supabase
      .from('users')
      .select('reward_points')
      .eq('id', session.user.id)
      .single();
    const pts = (offer?.reward_points as number) ?? 10;
    const newBalance = ((userRow?.reward_points as number) ?? 0) + pts;
    await supabase
      .from('users')
      .update({ reward_points: newBalance })
      .eq('id', session.user.id);
    await supabase.from('reward_transactions').insert({
      user_id: session.user.id,
      type: 'earn',
      points: pts,
      source: 'OFFER_CLAIM',
      reference_id: offerId,
      balance_after: newBalance,
    });
    return { data: { coupon } };
  },
  getMyCoupons: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throwErr('Not authenticated', 401);
    const { data, error } = await supabase
      .from('coupons')
      .select(
        '*, offer:offers(title, discount_value, offer_type, valid_until, store:stores(name, address))'
      )
      .eq('user_id', user.id)
      .order('claimed_at', { ascending: false });
    if (error) throwErr(error.message);
    return { data: { coupons: data } };
  },
  getCoupon: async (id: string) => {
    const { data, error } = await supabase
      .from('coupons')
      .select('*, offer:offers(*, store:stores(*))')
      .eq('id', id)
      .single();
    if (error) throwErr(error.message);
    return { data: { coupon: data } };
  },
  redeem: async (token: string) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throwErr('Not authenticated', 401);
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/qr-redeem`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ token }),
      }
    );
    const json = await res.json();
    if (!res.ok) throwErr(json.error ?? 'Redeem failed', res.status);
    return { data: json };
  },
};

// ── storeApi ───────────────────────────────────────────────
export const storeApi = {
  getStores: async () => {
    const { data, error } = await supabase
      .from('stores')
      .select('*')
      .eq('is_approved', true)
      .eq('is_active', true);
    if (error) throwErr(error.message);
    return { data: { stores: data } };
  },
  getStore: async (id: string) => {
    const { data, error } = await supabase
      .from('stores')
      .select('*')
      .eq('id', id)
      .single();
    if (error) throwErr(error.message);
    return { data: { store: data } };
  },
  createStore: async (storeData: Record<string, unknown>) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throwErr('Not authenticated', 401);
    const { data, error } = await supabase
      .from('stores')
      .insert({ ...storeData, owner_id: user.id })
      .select()
      .single();
    if (error) throwErr(error.message);
    return { data: { store: data } };
  },
  updateStore: async (id: string, updates: Record<string, unknown>) => {
    const { data, error } = await supabase
      .from('stores')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throwErr(error.message);
    return { data: { store: data } };
  },
  updatePlan: async (id: string, plan: string) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throwErr('Not authenticated', 401);
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/payment-process`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
          Origin: typeof window !== 'undefined' ? window.location.origin : '',
        },
        body: JSON.stringify({ type: 'subscription', plan, store_id: id }),
      }
    );
    const json = await res.json();
    if (json.checkout_url && typeof window !== 'undefined')
      window.location.href = json.checkout_url;
    return { data: json };
  },
};

// ── rewardsApi ─────────────────────────────────────────────
export const rewardsApi = {
  getWallet: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throwErr('Not authenticated', 401);
    const [profileRes, txRes] = await Promise.all([
      supabase.from('users').select('reward_points, tier').eq('id', user.id).single(),
      supabase
        .from('reward_transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);
    return {
      data: {
        wallet: {
          rewardPoints: (profileRes.data?.reward_points as number) ?? 0,
          tier: profileRes.data?.tier,
          transactions: txRes.data,
        },
      },
    };
  },
  redeem: async (points: number) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throwErr('Not authenticated', 401);
    const { data: profile } = await supabase
      .from('users')
      .select('reward_points')
      .eq('id', user.id)
      .single();
    const current = (profile?.reward_points as number) ?? 0;
    if (current < points) throwErr('Insufficient points');
    const newBalance = current - points;
    await supabase.from('users').update({ reward_points: newBalance }).eq('id', user.id);
    await supabase.from('reward_transactions').insert({
      user_id: user.id,
      type: 'redeem',
      points: -points,
      source: 'MANUAL_REDEEM',
      balance_after: newBalance,
    });
    return { data: { newBalance } };
  },
};

// ── analyticsApi ───────────────────────────────────────────
export const analyticsApi = {
  getStoreAnalytics: async (days = 30) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throwErr('Not authenticated', 401);
    const since = new Date(Date.now() - days * 24 * 3_600_000).toISOString();
    const { data: store } = await supabase
      .from('stores')
      .select('*')
      .eq('owner_id', user.id)
      .single();
    if (!store) {
      return {
        data: {
          store: null,
          offers: [],
          stats: null,
          recentRedemptions: [],
        },
      };
    }
    const { data: offers } = await supabase
      .from('offers')
      .select('*')
      .eq('store_id', store.id)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false });
    const offerIds = (offers ?? []).map((o: { id: string }) => o.id);
    const [
      { count: totalViews },
      { count: totalClaims },
      { count: totalRedemptions },
      { data: recentRedemptions },
    ] = await Promise.all([
      supabase
        .from('user_activity')
        .select('*', { count: 'exact', head: true })
        .in('offer_id', offerIds)
        .eq('action', 'view')
        .gte('created_at', since),
      supabase
        .from('user_activity')
        .select('*', { count: 'exact', head: true })
        .in('offer_id', offerIds)
        .eq('action', 'claim')
        .gte('created_at', since),
      supabase
        .from('coupons')
        .select('*', { count: 'exact', head: true })
        .in('offer_id', offerIds)
        .eq('status', 'REDEEMED')
        .gte('redeemed_at', since),
      supabase
        .from('coupons')
        .select('*, offer:offers(title), user:users(name)')
        .in('offer_id', offerIds)
        .eq('status', 'REDEEMED')
        .order('redeemed_at', { ascending: false })
        .limit(10),
    ]);
    const totalV = (totalViews ?? 0) as number;
    const conversionRate = totalV
      ? Math.round(((totalClaims ?? 0) as number) / totalV * 100)
      : 0;
    const mapOffer = (o: Record<string, unknown>) => ({
      ...o,
      redemptionsCount: o.redemptions_count,
      maxRedemptions: o.max_redemptions,
      claimsLast24h: o.claims_last_24h,
    });
    const mapRedemption = (r: Record<string, unknown>) => ({
      ...r,
      claimedAt: r.claimed_at,
      redeemedAt: r.redeemed_at,
    });
    return {
      data: {
        store,
        offers: (offers ?? []).map(mapOffer),
        recentRedemptions: (recentRedemptions ?? []).map(mapRedemption),
        stats: {
          totalViews,
          totalClaims,
          totalRedemptions,
          conversionRate,
        },
        dailyData: [],
      },
    };
  },
  getPlatformAnalytics: async () => {
    const [
      { count: totalUsers },
      { count: totalStores },
      { count: totalOffers },
      { count: totalRedemptions },
      { count: pendingStores },
    ] = await Promise.all([
      supabase.from('users').select('*', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('stores').select('*', { count: 'exact', head: true }).eq('is_approved', true),
      supabase.from('offers').select('*', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('coupons').select('*', { count: 'exact', head: true }).eq('status', 'REDEEMED'),
      supabase
        .from('stores')
        .select('*', { count: 'exact', head: true })
        .eq('is_approved', false)
        .eq('is_deleted', false),
    ]);
    return {
      data: {
        stats: {
          totalUsers,
          totalStores,
          totalOffers,
          totalRedemptions,
          pendingStores,
          fraudAlerts: 0,
        },
      },
    };
  },
};

// ── adminApi ───────────────────────────────────────────────
export const adminApi = {
  getPendingStores: async () => {
    const { data, error } = await supabase
      .from('stores')
      .select('*, owner:users(name, email)')
      .eq('is_approved', false)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false });
    if (error) throwErr(error.message);
    return { data: { stores: data ?? [] } };
  },
  approveStore: async (id: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throwErr('Not authenticated', 401);
    await supabase.from('stores').update({ is_approved: true }).eq('id', id);
    await supabase.from('audit_logs').insert({
      actor_id: user.id,
      actor_role: 'SUPER_ADMIN',
      action: 'STORE_APPROVED',
      resource_type: 'store',
      resource_id: id,
    });
    return { data: {} };
  },
  rejectStore: async (id: string, reason?: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throwErr('Not authenticated', 401);
    await supabase.from('stores').update({ is_deleted: true }).eq('id', id);
    await supabase.from('audit_logs').insert({
      actor_id: user.id,
      actor_role: 'SUPER_ADMIN',
      action: 'STORE_REJECTED',
      resource_type: 'store',
      resource_id: id,
      metadata: { reason },
    });
    return { data: {} };
  },
  suspendUser: async (id: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throwErr('Not authenticated', 401);
    await supabase.from('users').update({ is_active: false }).eq('id', id);
    await supabase.from('audit_logs').insert({
      actor_id: user.id,
      actor_role: 'SUPER_ADMIN',
      action: 'USER_SUSPENDED',
      resource_type: 'user',
      resource_id: id,
    });
    return { data: {} };
  },
  getAuditLogs: async () => {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*, actor:users(name, email)')
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throwErr(error.message);
    const logs = (data ?? []).map((log: Record<string, unknown>) => ({
      ...log,
      createdAt: log.created_at,
      actorRole: log.actor_role,
      resourceType: log.resource_type,
      resourceId: log.resource_id,
    }));
    return { data: { logs } };
  },
  updateCommission: async (storeId: string, rate: number) => {
    await supabase.from('stores').update({ commission_rate: rate }).eq('id', storeId);
    return { data: {} };
  },
};

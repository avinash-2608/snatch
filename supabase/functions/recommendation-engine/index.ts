import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const W = { userPref: 0.3, collab: 0.2, distance: 0.2, trending: 0.15, urgency: 0.1, boost: 0.05 };

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const authHeader = req.headers.get('Authorization')!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
    } = await userClient.auth.getUser();
    if (!user)
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: CORS,
      });

    const admin = createClient(supabaseUrl, serviceKey);
    const body = await req.json().catch(() => ({}));
    const { page = 0, limit = 20, filter = 'All' } = body;

    const { data: profile } = await admin
      .from('users')
      .select('lat, lng, radius_pref')
      .eq('id', user.id)
      .single();

    if (!profile?.lat) {
      return new Response(
        JSON.stringify({
          error: 'Set your location first',
          offers: [],
          hasMore: false,
        }),
        { status: 400, headers: { ...CORS, 'Content-Type': 'application/json' } }
      );
    }

    const radiusM = (profile.radius_pref || 20) * 1000;

    const { data: scores } = await admin
      .from('user_category_scores')
      .select('category, score')
      .eq('user_id', user.id);

    const { data: rawOffers, error: rpcErr } = await admin.rpc(
      'get_offers_in_radius',
      {
        user_lat: profile.lat,
        user_lng: profile.lng,
        radius_meters: radiusM,
      }
    );

    if (rpcErr) throw rpcErr;
    if (!rawOffers?.length) {
      return new Response(
        JSON.stringify({ offers: [], hasMore: false }),
        {
          headers: { ...CORS, 'Content-Type': 'application/json' },
        }
      );
    }

    const scored = rawOffers.map((o: Record<string, unknown>) => {
      const catScore =
        scores?.find((s: { category: string }) => s.category === o.store_category)
          ?.score || 0;
      const userPref = Math.min(catScore / 10, 1);
      const collab = Math.min(
        (o.redemptions_count as number) /
          Math.max((o.max_redemptions as number) * 0.1, 1),
        1
      );
      const distance = Math.max(
        0,
        1 - ((o.distance_meters as number) / radiusM)
      );
      const trending = Math.min(
        ((o.claims_last_24h as number) || 0) /
          Math.max((o.max_redemptions as number) || 1, 1),
        1
      );
      const hoursLeft =
        (new Date(o.valid_until as string).getTime() - Date.now()) /
        3_600_000;
      const urgency =
        hoursLeft > 0 ? Math.exp(-hoursLeft / 48) : 0;
      const boost = (o.is_boosted as boolean)
        ? Math.min(
            Math.max(0, ((o.boost_budget as number) - (o.boost_spent as number)) * 0.1),
            1
          )
        : 0;

      const hybridScore =
        userPref * W.userPref +
        collab * W.collab +
        distance * W.distance +
        trending * W.trending +
        urgency * W.urgency +
        boost * W.boost;

      return {
        id: o.id,
        storeId: o.store_id,
        title: o.title,
        description: o.description,
        offerType: o.offer_type,
        discountValue: o.discount_value,
        minPurchase: o.min_purchase,
        maxRedemptions: o.max_redemptions,
        redemptionsCount: o.redemptions_count,
        maxPerUser: o.max_per_user,
        validFrom: o.valid_from,
        validUntil: o.valid_until,
        terms: o.terms,
        imageUrl: o.image_url,
        isActive: o.is_active,
        isBoosted: o.is_boosted,
        boostBudget: o.boost_budget,
        claimsLast24h: o.claims_last_24h,
        rewardPoints: o.reward_points,
        store: {
          id: o.store_id,
          name: o.store_name,
          logoUrl: o.store_logo_url,
          coverUrl: o.store_cover_url,
          category: o.store_category,
          ratingAvg: o.store_rating_avg,
          address: o.store_address,
          city: o.store_city,
        },
        distanceKm: parseFloat(
          ((o.distance_meters as number) / 1000).toFixed(1)
        ),
        hybridScore,
        feedType: (o.is_boosted as boolean) ? 'sponsored' : 'personalized',
      };
    });

    let filtered = scored;
    if (filter === 'Ending Soon 🔥') {
      filtered = scored.filter((o: { validUntil: string }) => {
        const h =
          (new Date(o.validUntil).getTime() - Date.now()) / 3_600_000;
        return h > 0 && h < 24;
      });
    } else if (filter === 'Top Rated ⭐') {
      filtered = scored.filter(
        (o: { store?: { ratingAvg?: number } }) =>
          (o.store?.ratingAvg ?? 0) >= 4.0
      );
    } else if (filter === 'Near Me 📍') {
      filtered = scored.filter((o: { distanceKm?: number }) => (o.distanceKm ?? 999) <= 5);
    } else if (filter === 'New ✨') {
      const oneDayAgo = Date.now() - 24 * 3_600_000;
      filtered = scored.filter(
        (o: { validFrom: string }) =>
          new Date(o.validFrom).getTime() > oneDayAgo
      );
    }

    filtered.sort(
      (a: { hybridScore: number }, b: { hybridScore: number }) =>
        b.hybridScore - a.hybridScore
    );

    const organic = filtered.filter((o: { isBoosted?: boolean }) => !o.isBoosted);
    const sponsored = filtered.filter((o: { isBoosted?: boolean }) => o.isBoosted);
    const feed: unknown[] = [];
    organic.forEach((o: unknown, i: number) => {
      feed.push(o);
      if ((i + 1) % 7 === 0 && sponsored.length) feed.push(sponsored.shift());
    });
    sponsored.forEach((s: unknown) => feed.push(s));

    const paginated = feed.slice(
      (page as number) * (limit as number),
      ((page as number) + 1) * (limit as number)
    );

    return new Response(
      JSON.stringify({
        offers: paginated,
        hasMore: (page as number) * (limit as number) < feed.length,
      }),
      { headers: { ...CORS, 'Content-Type': 'application/json' } }
    );
  } catch (err: unknown) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: CORS }
    );
  }
});

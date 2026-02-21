import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const authHeader = req.headers.get('Authorization')!;

    const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
    } = await userClient.auth.getUser();
    if (!user)
      return new Response(JSON.stringify({ allowed: false, reason: 'Unauthorized' }), {
        status: 401,
        headers: CORS,
      });

    const admin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { offer_id, ip_address } = await req.json();

    const { count: alreadyClaimed } = await admin
      .from('coupons')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('offer_id', offer_id);
    if ((alreadyClaimed ?? 0) > 0) {
      return new Response(
        JSON.stringify({ allowed: false, reason: 'Already claimed this offer' }),
        { status: 409, headers: { ...CORS, 'Content-Type': 'application/json' } }
      );
    }

    const { count: recentClaims } = await admin
      .from('coupons')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('claimed_at', new Date(Date.now() - 60_000).toISOString());
    if ((recentClaims ?? 0) >= 5) {
      return new Response(
        JSON.stringify({
          allowed: false,
          reason: 'Too many claims. Please slow down.',
        }),
        { status: 429, headers: { ...CORS, 'Content-Type': 'application/json' } }
      );
    }

    const { count: ipClaims } = await admin
      .from('coupons')
      .select('*', { count: 'exact', head: true })
      .eq('ip_address', ip_address)
      .gte('claimed_at', new Date(Date.now() - 3_600_000).toISOString());
    if ((ipClaims ?? 0) > 10) {
      await admin.from('audit_logs').insert({
        actor_id: user.id,
        actor_role: 'USER',
        action: 'SUSPICIOUS_CLAIM_ATTEMPT',
        resource_type: 'offer',
        resource_id: offer_id,
        ip_address,
        metadata: { ip_claims_last_hour: ipClaims },
      });
      return new Response(
        JSON.stringify({
          allowed: false,
          reason: 'Suspicious activity detected',
        }),
        { status: 429, headers: { ...CORS, 'Content-Type': 'application/json' } }
      );
    }

    const { data: offer } = await admin
      .from('offers')
      .select(
        'is_active, valid_until, max_redemptions, redemptions_count, max_per_user'
      )
      .eq('id', offer_id)
      .single();
    if (!offer?.is_active || new Date(offer.valid_until) < new Date()) {
      return new Response(
        JSON.stringify({
          allowed: false,
          reason: 'Offer is no longer available',
        }),
        { status: 410, headers: { ...CORS, 'Content-Type': 'application/json' } }
      );
    }
    if (offer.redemptions_count >= offer.max_redemptions) {
      return new Response(
        JSON.stringify({ allowed: false, reason: 'Offer fully claimed' }),
        { status: 410, headers: { ...CORS, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(JSON.stringify({ allowed: true }), {
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  } catch (err: unknown) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: CORS }
    );
  }
});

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
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: CORS,
      });

    const admin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { token } = await req.json();

    const { data: store } = await admin
      .from('stores')
      .select('id')
      .eq('owner_id', user.id)
      .single();
    if (!store)
      return new Response(
        JSON.stringify({ error: 'No store found for this account' }),
        { status: 403, headers: CORS }
      );

    const { data: coupon } = await admin
      .from('coupons')
      .select(
        '*, offer:offers(store_id, valid_until, title, discount_value, offer_type)'
      )
      .eq('token', token)
      .single();

    if (!coupon)
      return new Response(JSON.stringify({ error: 'Invalid QR code' }), {
        status: 404,
        headers: CORS,
      });

    const offerRow = coupon.offer as { store_id: string } | null;
    if (!offerRow || offerRow.store_id !== store.id)
      return new Response(
        JSON.stringify({ error: 'This coupon belongs to a different store' }),
        { status: 403, headers: CORS }
      );

    if (coupon.status === 'REDEEMED') {
      await admin.from('audit_logs').insert({
        actor_id: user.id,
        actor_role: 'STORE_ADMIN',
        action: 'DOUBLE_REDEMPTION_ATTEMPT',
        resource_type: 'coupon',
        resource_id: coupon.id,
      });
      return new Response(
        JSON.stringify({ error: 'Coupon already redeemed' }),
        { status: 409, headers: CORS }
      );
    }
    if (
      coupon.status !== 'ACTIVE' ||
      new Date(coupon.expires_at) < new Date()
    ) {
      return new Response(
        JSON.stringify({ error: 'Coupon is expired or invalid' }),
        { status: 410, headers: CORS }
      );
    }

    const { data: updated, error: updateErr } = await admin
      .from('coupons')
      .update({
        status: 'REDEEMED',
        redeemed_at: new Date().toISOString(),
      })
      .eq('id', coupon.id)
      .eq('status', 'ACTIVE')
      .select()
      .single();
    if (updateErr || !updated)
      throw new Error('Failed to redeem — coupon may have already been used');

    await admin.from('audit_logs').insert({
      actor_id: user.id,
      actor_role: 'STORE_ADMIN',
      action: 'COUPON_REDEEMED',
      resource_type: 'coupon',
      resource_id: coupon.id,
    });

    return new Response(
      JSON.stringify({ success: true, coupon: updated }),
      { headers: { ...CORS, 'Content-Type': 'application/json' } }
    );
  } catch (err: unknown) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: CORS }
    );
  }
});

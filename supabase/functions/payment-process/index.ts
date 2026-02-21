import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import Stripe from 'https://esm.sh/stripe@13.11.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
    apiVersion: '2023-10-16',
    httpClient: Stripe.createFetchHttpClient(),
  });
  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );
  const userClient = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    {
      global: { headers: { Authorization: req.headers.get('Authorization')! } },
    }
  );
  const {
    data: { user },
  } = await userClient.auth.getUser();
  if (!user)
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: CORS,
    });

  try {
    const { type, offer_id, store_id, amount, plan } = await req.json();
    const origin = req.headers.get('origin') || 'http://localhost:3000';

    const { data: profile } = await admin
      .from('users')
      .select('stripe_customer_id, email, name')
      .eq('id', user.id)
      .single();
    let customerId = profile?.stripe_customer_id as string | undefined;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: (profile?.email as string) ?? user.email,
        name: (profile?.name as string) ?? user.email,
        metadata: { user_id: user.id },
      });
      customerId = customer.id;
      await admin
        .from('users')
        .update({ stripe_customer_id: customerId })
        .eq('id', user.id);
    }

    if (type === 'boost') {
      const intent = await stripe.paymentIntents.create({
        amount: amount as number,
        currency: 'inr',
        customer: customerId,
        metadata: {
          type: 'boost',
          offer_id: offer_id as string,
          store_id: store_id as string,
          amount_rupees: String((amount as number) / 100),
        },
      });
      await admin.from('payment_transactions').insert({
        user_id: user.id,
        store_id: store_id,
        type: 'boost',
        amount: (amount as number) / 100,
        currency: 'inr',
        status: 'pending',
        stripe_payment_intent_id: intent.id,
        metadata: { offer_id },
      });
      return new Response(
        JSON.stringify({ client_secret: intent.client_secret }),
        { headers: { ...CORS, 'Content-Type': 'application/json' } }
      );
    }

    if (type === 'subscription') {
      const priceIds: Record<string, string> = {
        PRO: Deno.env.get('STRIPE_PRO_PRICE_ID')!,
        SPONSORED: Deno.env.get('STRIPE_SPONSORED_PRICE_ID')!,
      };
      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        mode: 'subscription',
        line_items: [{ price: priceIds[plan as string], quantity: 1 }],
        subscription_data: {
          metadata: {
            entity_type: 'store',
            entity_id: store_id as string,
            plan: plan as string,
          },
        },
        success_url: `${origin}/store/dashboard?payment=success&plan=${plan}`,
        cancel_url: `${origin}/store/dashboard?payment=canceled`,
      });
      return new Response(
        JSON.stringify({ checkout_url: session.url }),
        { headers: { ...CORS, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(JSON.stringify({ error: 'Unknown payment type' }), {
      status: 400,
      headers: CORS,
    });
  } catch (err: unknown) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: CORS }
    );
  }
});

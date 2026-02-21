import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import Stripe from 'https://esm.sh/stripe@13.11.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

serve(async (req) => {
  const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
    apiVersion: '2023-10-16',
    httpClient: Stripe.createFetchHttpClient(),
  });
  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );
  const sig = req.headers.get('stripe-signature')!;
  const body = await req.text();

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      sig,
      Deno.env.get('STRIPE_WEBHOOK_SECRET')!
    );
  } catch (err: unknown) {
    return new Response(`Webhook error: ${(err as Error).message}`, {
      status: 400,
    });
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const pi = event.data.object as Stripe.PaymentIntent;
        await admin
          .from('payment_transactions')
          .update({
            status: 'succeeded',
            stripe_charge_id: pi.latest_charge as string,
          })
          .eq('stripe_payment_intent_id', pi.id);
        if (pi.metadata?.type === 'boost') {
          await admin
            .from('offers')
            .update({
              is_boosted: true,
              boost_budget: parseFloat(pi.metadata.amount_rupees ?? '0'),
            })
            .eq('id', pi.metadata.offer_id);
        }
        break;
      }
      case 'payment_intent.payment_failed': {
        const pi = event.data.object as Stripe.PaymentIntent;
        await admin
          .from('payment_transactions')
          .update({ status: 'failed' })
          .eq('stripe_payment_intent_id', pi.id);
        break;
      }
      case 'customer.subscription.created':
      case 'invoice.paid': {
        const obj = event.data.object as { subscription?: string; id?: string };
        const subId =
          typeof obj.subscription === 'string' ? obj.subscription : obj.id;
        if (!subId) break;
        const sub = await stripe.subscriptions.retrieve(subId);
        await admin.from('subscriptions').upsert(
          {
            stripe_subscription_id: sub.id,
            stripe_customer_id: sub.customer as string,
            status: sub.status,
            plan: (sub.metadata?.plan as string) || 'PRO',
            entity_type: (sub.metadata?.entity_type as string) || 'store',
            entity_id: sub.metadata?.entity_id as string,
            current_period_start: new Date(
              sub.current_period_start * 1000
            ).toISOString(),
            current_period_end: new Date(
              sub.current_period_end * 1000
            ).toISOString(),
          },
          { onConflict: 'stripe_subscription_id' }
        );
        if (sub.metadata?.entity_type === 'store') {
          await admin
            .from('stores')
            .update({
              plan: sub.metadata.plan,
              stripe_subscription_id: sub.id,
            })
            .eq('id', sub.metadata.entity_id);
        }
        break;
      }
      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        await admin
          .from('subscriptions')
          .update({ status: 'canceled' })
          .eq('stripe_subscription_id', sub.id);
        await admin
          .from('stores')
          .update({ plan: 'FREE' })
          .eq('stripe_subscription_id', sub.id);
        break;
      }
    }
    return new Response(JSON.stringify({ received: true }), { status: 200 });
  } catch (err: unknown) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500 }
    );
  }
});

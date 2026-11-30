import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe, STRIPE_COUPON_REFERRAL_50 } from "@/lib/stripe";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";
import { sendRedditConversionEvent } from "@/lib/reddit/conversionsApi";
import { revalidateTenantPages } from "@/lib/tenant/revalidate";

export const runtime = "nodejs";

// current_period_end now lives per subscription item, not on the
// subscription itself (Stripe moved it there in a recent API version).
function periodEndFromSubscription(sub: Stripe.Subscription): string | null {
  const item = sub.items.data[0];
  return item ? new Date(item.current_period_end * 1000).toISOString() : null;
}

async function upsertSubscriptionRow(sub: Stripe.Subscription) {
  const ownerId = sub.metadata?.owner_id;
  const plan = sub.metadata?.plan ?? "standard";
  if (!ownerId) {
    logger.error("Stripe subscription missing owner_id metadata", { subscriptionId: sub.id });
    return;
  }

  const supabase = createServiceRoleClient();
  await supabase.from("subscriptions").upsert(
    {
      owner_id: ownerId,
      stripe_customer_id:
        typeof sub.customer === "string" ? sub.customer : sub.customer.id,
      stripe_subscription_id: sub.id,
      plan,
      status: sub.status,
      current_period_end: periodEndFromSubscription(sub),
      // The Billing Portal's "cancel at period end" flow sets `cancel_at`
      // (a specific timestamp) rather than the older cancel_at_period_end
      // boolean -- both mean the same thing for a self-serve customer
      // (the portal never offers an arbitrary custom cancel date), so
      // either one flags it here.
      cancel_at_period_end: sub.cancel_at_period_end || !!sub.cancel_at,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "stripe_subscription_id" }
  );
}

// Runs once, the moment a referred creator's own first payment succeeds --
// not at signup -- so nobody can farm referral credit with signups that
// never pay. Marks their discount as spent, logs the referral, and grants
// the referrer one stacked 50%-off-next-month credit.
async function handleReferralOnFirstPayment(referredOwnerId: string) {
  const supabase = createServiceRoleClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("referred_by, referral_discount_redeemed")
    .eq("id", referredOwnerId)
    .maybeSingle();

  if (!profile?.referred_by || profile.referral_discount_redeemed) return;

  await supabase
    .from("profiles")
    .update({ referral_discount_redeemed: true })
    .eq("id", referredOwnerId);

  await supabase.from("referral_events").insert({
    referrer_id: profile.referred_by,
    referred_id: referredOwnerId,
  });

  const { data: referrer } = await supabase
    .from("profiles")
    .select("pending_discount_months")
    .eq("id", profile.referred_by)
    .maybeSingle();

  await supabase
    .from("profiles")
    .update({ pending_discount_months: (referrer?.pending_discount_months ?? 0) + 1 })
    .eq("id", profile.referred_by);

  await tryApplyPendingDiscount(profile.referred_by);
}

// Keeps exactly one 50%-off-once coupon "in flight" on a creator's active
// subscription for as long as they have unspent referral credit -- Stripe
// auto-consumes a `duration: once` coupon on the next invoice it generates,
// so this only needs to top it back up, never track which invoice it hit.
async function tryApplyPendingDiscount(ownerId: string) {
  const supabase = createServiceRoleClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("pending_discount_months")
    .eq("id", ownerId)
    .maybeSingle();
  if (!profile || profile.pending_discount_months <= 0) return;

  const { data: subRows } = await supabase
    .from("subscriptions")
    .select("stripe_subscription_id, status")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false })
    .limit(1);
  const subRow = subRows?.[0];
  if (!subRow || (subRow.status !== "active" && subRow.status !== "trialing")) return;

  const sub = await stripe.subscriptions.retrieve(subRow.stripe_subscription_id);
  if ((sub.discounts?.length ?? 0) > 0) return; // one's already queued for the next invoice

  await stripe.subscriptions.update(subRow.stripe_subscription_id, {
    discounts: [{ coupon: STRIPE_COUPON_REFERRAL_50 }],
  });

  await supabase
    .from("profiles")
    .update({ pending_discount_months: profile.pending_discount_months - 1 })
    .eq("id", ownerId);
}

// Subscribing IS publishing for the common case (photo already added) --
// only skip if there's no photo yet, so a creator never ends up with a
// live page that's just blank text. They can still publish manually from
// the dashboard once they add one.
async function autoPublishIfReady(ownerId: string) {
  const supabase = createServiceRoleClient();
  const { data: page } = await supabase
    .from("pages")
    .select("id, status, photo_asset_id")
    .eq("owner_id", ownerId)
    .maybeSingle();

  if (!page || page.status === "published" || !page.photo_asset_id) return;

  await supabase
    .from("pages")
    .update({ status: "published", published_at: new Date().toISOString() })
    .eq("id", page.id);
}

export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) {
    return NextResponse.json({ error: "Webhook not configured." }, { status: 400 });
  }

  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, secret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid signature";
    // warn, not error -- a bad signature is often just a misdirected probe,
    // not necessarily this app's fault. Still worth having in the logs: if
    // every single webhook call starts failing, that's how you'd notice
    // the webhook secret itself is misconfigured.
    logger.warn("Stripe webhook signature verification failed", { message });
    return NextResponse.json({ error: message }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.subscription) {
        const subId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription.id;
        const sub = await stripe.subscriptions.retrieve(subId);
        await upsertSubscriptionRow(sub);

        const ownerId = sub.metadata?.owner_id;
        if (ownerId) {
          await handleReferralOnFirstPayment(ownerId);
          await autoPublishIfReady(ownerId);

          // session.id is a good conversion_id: unique per checkout, and
          // stable if Stripe ever retries this webhook delivery.
          await sendRedditConversionEvent({
            eventType: "Purchase",
            conversionId: session.id,
            email: session.customer_details?.email ?? undefined,
            externalId: ownerId,
            value:
              typeof session.amount_total === "number"
                ? session.amount_total / 100
                : undefined,
            currency: session.currency ?? undefined,
          });
        }
      }
      break;
    }
    case "customer.subscription.updated":
    case "customer.subscription.created": {
      await upsertSubscriptionRow(event.data.object as Stripe.Subscription);
      break;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const supabase = createServiceRoleClient();
      await supabase
        .from("subscriptions")
        .update({ status: "canceled", updated_at: new Date().toISOString() })
        .eq("stripe_subscription_id", sub.id);
      break;
    }
    case "invoice.paid": {
      const invoice = event.data.object as Stripe.Invoice;
      const ownerId = invoice.parent?.subscription_details?.metadata?.owner_id;
      if (ownerId) await tryApplyPendingDiscount(ownerId);
      break;
    }
    default:
      break;
  }

  revalidateTenantPages();
  return NextResponse.json({ received: true });
}

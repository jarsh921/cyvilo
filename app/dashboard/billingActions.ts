"use server";

import { createClient } from "@/lib/supabase/serverClient";
import { stripe, STRIPE_PRICE_STANDARD, STRIPE_COUPON_REFERRAL_50 } from "@/lib/stripe";
import { validateCustomDomain } from "@/lib/validation";
import { recordReferral } from "@/lib/referrals";

export async function createCheckoutUrl(
  customDomain?: string,
  referralCode?: string
): Promise<{ url: string | null; error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { url: null, error: "Not signed in." };

  const domain = customDomain?.trim().toLowerCase();
  if (domain) {
    const domainError = validateCustomDomain(domain);
    if (domainError) return { url: null, error: domainError };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("referred_by, referral_discount_redeemed")
    .eq("id", user.id)
    .maybeSingle();

  // A pasted code at checkout only matters if they aren't already linked
  // to a referrer (e.g. from a ?ref= signup link) -- first one sticks,
  // so a later paste can't reassign credit to a different referrer.
  let referredBy = profile?.referred_by ?? null;
  if (!referredBy && referralCode) {
    await recordReferral(user.id, referralCode);
    const { data: updated } = await supabase
      .from("profiles")
      .select("referred_by")
      .eq("id", user.id)
      .maybeSingle();
    referredBy = updated?.referred_by ?? null;
  }

  const appliesReferralDiscount = !!referredBy && !profile?.referral_discount_redeemed;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL!;
  const successUrl = new URL(`${appUrl}/dashboard`);
  successUrl.searchParams.set("billing", "success");
  if (domain) successUrl.searchParams.set("domain", domain);

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: STRIPE_PRICE_STANDARD, quantity: 1 }],
    client_reference_id: user.id,
    customer_email: user.email,
    metadata: { owner_id: user.id, plan: "standard" },
    subscription_data: { metadata: { owner_id: user.id, plan: "standard" } },
    ...(appliesReferralDiscount
      ? { discounts: [{ coupon: STRIPE_COUPON_REFERRAL_50 }] }
      // Stripe rejects mixing `discounts` with `allow_promotion_codes` on
      // the same session -- only offer the manual-entry field when the
      // automatic referral discount isn't already being applied.
      : { allow_promotion_codes: true }),
    success_url: successUrl.toString(),
    cancel_url: `${appUrl}/dashboard?billing=cancelled`,
  });

  return { url: session.url, error: null };
}

export async function createPortalUrl(): Promise<{
  url: string | null;
  error: string | null;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { url: null, error: "Not signed in." };

  const { data: sub } = await supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1);

  const customerId = sub?.[0]?.stripe_customer_id;
  if (!customerId) return { url: null, error: "No billing account found." };

  const portalSession = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`,
  });

  return { url: portalSession.url, error: null };
}

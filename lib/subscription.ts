// Client-safe types/helpers for subscription status -- kept separate from
// lib/dashboard/getMySubscription.ts, which imports the server-only
// Supabase client (next/headers) and must never end up in a client bundle.
export interface MySubscription {
  plan: "subdomain" | "custom_domain" | "standard";
  status: string;
  cancel_at_period_end: boolean;
  current_period_end: string | null;
}

const ACTIVE_STATUSES = new Set(["active", "trialing"]);

export function isSubscriptionActive(sub: MySubscription | null): boolean {
  return !!sub && ACTIVE_STATUSES.has(sub.status);
}

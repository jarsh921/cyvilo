import { createClient } from "@/lib/supabase/serverClient";
import type { MySubscription } from "@/lib/subscription";

export type { MySubscription } from "@/lib/subscription";
export { isSubscriptionActive } from "@/lib/subscription";

export async function getMySubscription(): Promise<MySubscription | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  // A user can accumulate more than one subscriptions row over time (e.g.
  // cancel then resubscribe creates a new Stripe subscription id), so take
  // the most recent rather than assuming exactly one row.
  const { data } = await supabase
    .from("subscriptions")
    .select("plan, status, cancel_at_period_end, current_period_end")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1);

  return data?.[0] ?? null;
}

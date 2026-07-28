import type { SupabaseClient } from "@supabase/supabase-js";

const WINDOW_MINUTES = 60;
const MAX_SUBMISSIONS_PER_WINDOW = 5;

/**
 * Public, unauthenticated form -- rate limit by IP against
 * contact_messages itself rather than a separate table, same pattern as
 * checkModerationRateLimit against moderation_events.
 */
export async function checkContactRateLimit(
  supabase: SupabaseClient,
  ip: string
): Promise<{ allowed: boolean; reason: string | null }> {
  const since = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000).toISOString();

  const { count, error } = await supabase
    .from("contact_messages")
    .select("id", { count: "exact", head: true })
    .eq("ip", ip)
    .gte("created_at", since);

  if (error) {
    // Fail open -- a broken count query shouldn't block a real bug report.
    return { allowed: true, reason: null };
  }

  if ((count ?? 0) >= MAX_SUBMISSIONS_PER_WINDOW) {
    return {
      allowed: false,
      reason: "Too many messages sent recently. Please try again in a bit.",
    };
  }

  return { allowed: true, reason: null };
}

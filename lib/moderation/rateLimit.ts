import type { SupabaseClient } from "@supabase/supabase-js";

const WINDOW_MINUTES = 10;
const MAX_EVENTS_PER_WINDOW = 30;

/**
 * Reuses moderation_events (already logs every text/photo check, approved
 * or rejected) as the rate-limit signal, rather than standing up a separate
 * table -- generous enough for normal editing, tight enough to block a
 * script hammering the moderation APIs (which cost money once Sightengine/
 * OpenAI keys are configured).
 */
export async function checkModerationRateLimit(
  supabase: SupabaseClient,
  pageId: string
): Promise<{ allowed: boolean; reason: string | null }> {
  const since = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000).toISOString();

  const { count, error } = await supabase
    .from("moderation_events")
    .select("id", { count: "exact", head: true })
    .eq("page_id", pageId)
    .gte("created_at", since);

  if (error) {
    // Fail open -- a broken count query shouldn't block legitimate edits.
    return { allowed: true, reason: null };
  }

  if ((count ?? 0) >= MAX_EVENTS_PER_WINDOW) {
    return {
      allowed: false,
      reason: "Too many changes in a short time. Please wait a few minutes and try again.",
    };
  }

  return { allowed: true, reason: null };
}

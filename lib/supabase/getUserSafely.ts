import type { SupabaseClient, User } from "@supabase/supabase-js";
import { logger } from "@/lib/logger";

// Was 4000 -- bumped after reports of getting bounced to /login right after
// a successful Stripe checkout redirect, which is the worst possible
// moment for a false "not signed in": the session is fine, this call just
// hit one of the multi-second Supabase Auth latency spikes described
// below. A longer budget trades a bit of worst-case wait for meaningfully
// fewer false bounces; it still doesn't fully cover the ~10-13s spikes
// observed in testing, which remains a Supabase-side characteristic, not
// something app code can fully absorb.
const GET_USER_TIMEOUT_MS = 7000;

/**
 * supabase.auth.getUser() re-validates the session against Supabase's auth
 * server on every call -- normally under 150ms here, but observed spiking
 * to 10+ seconds with no way to pass an AbortSignal directly into the SDK
 * method. Races it against a timeout so a slow auth check can't stall an
 * action indefinitely. Fails closed (treats a timeout as "not signed in")
 * rather than open, since this is the auth check itself -- unlike the
 * OpenAI moderation timeout, there's no safe fallback here.
 */
export async function getUserSafely(
  supabase: SupabaseClient
): Promise<{ data: { user: User | null } }> {
  // Tracked separately from the race's result so we can tell "genuinely
  // signed out" apart from "getUser() was just slow" -- this is the one
  // thing that was completely invisible before: how often this fail-closed
  // path actually fires for a real user, versus being a rare edge case.
  let timedOut = false;
  const result = await Promise.race([
    supabase.auth.getUser(),
    new Promise<{ data: { user: null } }>((resolve) =>
      setTimeout(() => {
        timedOut = true;
        resolve({ data: { user: null } });
      }, GET_USER_TIMEOUT_MS)
    ),
  ]);
  if (timedOut) {
    logger.warn("getUser() timed out -- treating as signed out", {
      timeoutMs: GET_USER_TIMEOUT_MS,
    });
  }
  return result;
}

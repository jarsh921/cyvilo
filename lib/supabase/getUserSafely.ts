import type { SupabaseClient, User } from "@supabase/supabase-js";
import * as Sentry from "@sentry/nextjs";
import { logger } from "@/lib/logger";

// Was 4000, then 7000 -- bumped again after a real report of getting
// bounced to /login right after returning from the Stripe billing portal,
// the worst possible moment for a false "not signed in": the session was
// fine, this call just hit one of the multi-second Supabase Auth latency
// spikes described below, and 7000 still isn't enough to reliably cover
// the ~10-13s spikes observed in testing. Now that the dashboard route has
// its own loading.tsx, a longer worst-case wait shows a loading state
// instead of a blank/frozen-looking page, so there's less reason to keep
// this tight -- trading a bit more worst-case latency for meaningfully
// fewer false bounces is the right tradeoff here.
const GET_USER_TIMEOUT_MS = 15000;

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
    // logger.warn alone only reaches Vercel's own (short-retention) function
    // logs -- this specific fail-closed path is the one that bounces a
    // genuinely-signed-in person to /login (e.g. right after returning from
    // the Stripe billing portal), so it's worth its own durable, queryable
    // record of how often that's actually happening in production, not
    // just a console line that rotates out within hours.
    Sentry.captureMessage("getUser() timed out -- treating as signed out", {
      level: "warning",
      extra: { timeoutMs: GET_USER_TIMEOUT_MS },
    });
  }
  return result;
}

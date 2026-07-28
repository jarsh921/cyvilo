import type { SupabaseClient, User } from "@supabase/supabase-js";

const GET_USER_TIMEOUT_MS = 4000;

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
  return Promise.race([
    supabase.auth.getUser(),
    new Promise<{ data: { user: null } }>((resolve) =>
      setTimeout(() => resolve({ data: { user: null } }), GET_USER_TIMEOUT_MS)
    ),
  ]);
}

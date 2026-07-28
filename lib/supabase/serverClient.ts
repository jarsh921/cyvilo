import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Session-scoped client for Server Components / Server Actions / Route
 * Handlers on the dashboard side. Uses the signed-in user's cookies, so
 * every query goes through RLS as that user — never use this for the
 * public tenant-render path (see lib/supabase/server.ts for that).
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component that can't set cookies;
            // middleware refreshes the session on the next request instead.
          }
        },
      },
    }
  );
}

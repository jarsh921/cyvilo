import { createClient } from "@supabase/supabase-js";

/**
 * Service-role client for the public tenant-render path.
 * Anonymous visitors have no session, so tenant pages read with this
 * client and filter status/subscription explicitly in each query —
 * never expose this client or its key to the browser.
 */
export function createServiceRoleClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

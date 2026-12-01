import type { SupabaseClient } from "@supabase/supabase-js";

// Dashboard writes go through the service-role client (the database only lets
// signed-in users READ their own rows), so every write must first prove the
// row belongs to the signed-in user. These helpers read with the user's own
// client -- row level security hides other people's rows -- and also compare
// owner ids explicitly, so the check does not depend on a database policy.

export async function ownsPage(
  supabase: SupabaseClient,
  userId: string,
  pageId: string
): Promise<boolean> {
  if (!pageId) return false;
  const { data } = await supabase
    .from("pages")
    .select("id, owner_id")
    .eq("id", pageId)
    .maybeSingle();
  return !!data && data.owner_id === userId;
}

/** The page a link belongs to, but only if the user owns that page. */
export async function ownedLinkPageId(
  supabase: SupabaseClient,
  userId: string,
  linkId: string
): Promise<string | null> {
  if (!linkId) return null;
  const { data } = await supabase
    .from("links")
    .select("page_id")
    .eq("id", linkId)
    .maybeSingle();
  if (!data) return null;
  return (await ownsPage(supabase, userId, data.page_id)) ? data.page_id : null;
}

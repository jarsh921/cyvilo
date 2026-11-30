import { createServiceRoleClient } from "@/lib/supabase/server";
import type { TenantPage } from "./types";

/**
 * Fetches a published tenant page by slug for the public render path.
 * Requires both `status = 'published'` AND the owner having an active
 * (or trialing) subscription -- a lapsed subscription takes the page down
 * immediately on the next request, no cron sweep needed.
 */
export async function getPublishedPageBySlug(
  slug: string
): Promise<TenantPage | null> {
  const supabase = createServiceRoleClient();

  const { data: page, error } = await supabase
    .from("pages")
    .select(
      `
      id, slug, display_name, tagline, theme, owner_id,
      accent_color, scrim_opacity_max, scrim_reach_pct,
      assets:photo_asset_id ( blob_url, width, height ),
      links ( id, label, url, sort_order, is_exclusive, platform, status )
    `
    )
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  // Throw on a failed query rather than returning null: these pages are
  // cached, so a null would cache a 404 over a live page, while an error
  // keeps the last good copy being served.
  if (error) throw new Error(`Could not load page "${slug}": ${error.message}`);
  if (!page) return null;

  const { data: subRows, error: subError } = await supabase
    .from("subscriptions")
    .select("status")
    .eq("owner_id", page.owner_id)
    .order("created_at", { ascending: false })
    .limit(1);
  if (subError) {
    throw new Error(`Could not load subscription for "${slug}": ${subError.message}`);
  }
  const subStatus = subRows?.[0]?.status;
  if (subStatus !== "active" && subStatus !== "trialing") return null;

  const asset = Array.isArray(page.assets) ? page.assets[0] : page.assets;
  const links = (page.links ?? [])
    .filter((l: { status: string }) => l.status === "approved")
    .sort(
      // id tiebreak matches moveLink's query ordering -- see the comment
      // there for why two links can share a sort_order.
      (a: { sort_order: number; id: string }, b: { sort_order: number; id: string }) =>
        a.sort_order - b.sort_order || a.id.localeCompare(b.id)
    );

  return {
    id: page.id,
    slug: page.slug,
    display_name: page.display_name,
    tagline: page.tagline,
    theme: page.theme,
    accent_color: page.accent_color,
    scrim_opacity_max: page.scrim_opacity_max,
    scrim_reach_pct: page.scrim_reach_pct,
    asset: asset ?? null,
    links,
  };
}

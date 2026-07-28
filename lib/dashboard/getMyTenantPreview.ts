import { createClient } from "@/lib/supabase/serverClient";
import type { TenantPage } from "@/lib/tenant/types";

/**
 * Same shape as the public tenant render (lib/tenant/getPage.ts), but scoped
 * to the signed-in owner's own page via session RLS, with no publish-status
 * or subscription gate -- lets a creator preview their draft before paying.
 */
export async function getMyTenantPreview(): Promise<TenantPage | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: page, error } = await supabase
    .from("pages")
    .select(
      `
      id, slug, display_name, tagline, theme,
      accent_color, scrim_opacity_max, scrim_reach_pct,
      assets:photo_asset_id ( blob_url, width, height ),
      links ( id, label, url, sort_order, is_exclusive, platform, status )
    `
    )
    .eq("owner_id", user.id)
    .maybeSingle();

  if (error || !page) return null;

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

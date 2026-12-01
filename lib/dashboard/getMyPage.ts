import { createClient } from "@/lib/supabase/serverClient";
import { logger } from "@/lib/logger";

export interface MyLink {
  id: string;
  label: string;
  url: string;
  sort_order: number;
  is_exclusive: boolean;
  platform: string | null;
  status: string;
  click_count: number;
}

export interface MyDomain {
  id: string;
  domain: string;
  verification_status: string;
  dns_instructions: {
    verification?: { type: string; domain: string; value: string }[];
    www?: { verified: boolean } | null;
  } | null;
  /** Set on dashboard load for pending domains that don't exist in DNS. */
  unregistered?: boolean;
}

export interface MyPage {
  id: string;
  slug: string;
  display_name: string;
  tagline: string | null;
  theme: string;
  status: string;
  accent_color: string;
  photo_url: string | null;
  links: MyLink[];
  domains: MyDomain[];
}

export async function getMyPage(): Promise<MyPage | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: page, error } = await supabase
    .from("pages")
    .select(
      `
      id, slug, display_name, tagline, theme, status, accent_color,
      assets:photo_asset_id ( blob_url ),
      links ( id, label, url, sort_order, is_exclusive, platform, status ),
      domains!domains_page_id_fkey ( id, domain, verification_status, dns_instructions )
    `
    )
    .eq("owner_id", user.id)
    .maybeSingle();

  if (error) {
    logger.error("getMyPage query failed", { err: error });
    return null;
  }
  if (!page) return null;

  const asset = Array.isArray(page.assets) ? page.assets[0] : page.assets;

  const { data: clicks } = await supabase
    .from("link_clicks")
    .select("link_id")
    .eq("page_id", page.id);

  const clickCounts = new Map<string, number>();
  for (const row of clicks ?? []) {
    clickCounts.set(row.link_id, (clickCounts.get(row.link_id) ?? 0) + 1);
  }

  const links = (page.links ?? [])
    .map((l: Omit<MyLink, "click_count">) => ({
      ...l,
      click_count: clickCounts.get(l.id) ?? 0,
    }))
    .sort(
      // id as a tiebreaker matches moveLink's query ordering (see the
      // comment there) -- two links can share a sort_order, and without a
      // matching tiebreak here, this list's order could disagree with
      // what moveLink acts on.
      (a: { sort_order: number; id: string }, b: { sort_order: number; id: string }) =>
        a.sort_order - b.sort_order || a.id.localeCompare(b.id)
    );

  return {
    id: page.id,
    slug: page.slug,
    display_name: page.display_name,
    tagline: page.tagline,
    theme: page.theme,
    status: page.status,
    accent_color: page.accent_color,
    photo_url: asset?.blob_url ?? null,
    links,
    domains: page.domains ?? [],
  };
}

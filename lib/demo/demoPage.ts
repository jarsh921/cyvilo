import type { TenantPage } from "@/lib/tenant/types";
import { DEFAULT_THEME_ID, getTheme } from "@/lib/themes/registry";

// Pre-resized/compressed to 600px-wide JPEGs (source PNGs were ~1800x2700,
// several MB each) -- see public/demo/.
export const DEMO_PHOTOS = ["/demo/guy.jpg", "/demo/girl.jpg"];

const DEMO_LINKS = [
  { id: "demo-instagram", label: "Instagram", url: "#", sort_order: 0, is_exclusive: false, platform: null },
  { id: "demo-tiktok", label: "TikTok", url: "#", sort_order: 1, is_exclusive: false, platform: null },
  { id: "demo-x", label: "X", url: "#", sort_order: 2, is_exclusive: false, platform: null },
];

export function getDemoPage(themeId: string = DEFAULT_THEME_ID): TenantPage {
  const theme = getTheme(themeId);
  return {
    id: "demo",
    slug: "demo",
    display_name: "Jordan Rivers",
    tagline: "Creator",
    theme: theme.id,
    accent_color: theme.palette.accent,
    scrim_opacity_max: 0.95,
    scrim_reach_pct: 70,
    asset: { blob_url: DEMO_PHOTOS[0], width: 600, height: 900 },
    links: DEMO_LINKS,
  };
}

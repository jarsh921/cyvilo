export interface TenantAsset {
  blob_url: string;
  width: number;
  height: number;
}

export interface TenantLink {
  id: string;
  label: string;
  url: string;
  sort_order: number;
  is_exclusive: boolean;
  platform: string | null;
}

export interface TenantPage {
  id: string;
  slug: string;
  display_name: string;
  tagline: string | null;
  theme: string;
  accent_color: string;
  scrim_opacity_max: number;
  scrim_reach_pct: number;
  asset: TenantAsset | null;
  links: TenantLink[];
}

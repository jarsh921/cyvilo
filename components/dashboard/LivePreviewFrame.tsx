"use client";

import { useEffect, useState } from "react";
import type { TenantLink, TenantPage } from "@/lib/tenant/types";
import { Hero } from "@/components/tenant/Hero";
import { LinkList } from "@/components/tenant/LinkList";

export interface PreviewUpdateMessage {
  type: "cyvilo-preview-update";
  theme?: string;
  accentColor?: string;
  displayName?: string;
  tagline?: string;
  photoUrl?: string;
  links?: TenantLink[];
}

/**
 * Renders inside /dashboard/preview/frame (an iframe embedded by
 * AppearanceSettings and the mobile/desktop preview page). Starts from the
 * server-fetched page, then applies theme/accent changes instantly via
 * postMessage from the parent dashboard -- no navigation, no DB round trip
 * -- so the preview updates the moment you pick a theme instead of waiting
 * on a save + full iframe reload. The actual save still happens
 * server-side in the background; this is purely the visual fast path.
 */
export function LivePreviewFrame({
  initialPage,
  view,
  basePath,
}: {
  initialPage: TenantPage;
  view: "hero" | "links";
  basePath: string;
}) {
  const [theme, setTheme] = useState(initialPage.theme);
  const [accentColor, setAccentColor] = useState(initialPage.accent_color);
  const [displayName, setDisplayName] = useState(initialPage.display_name);
  const [tagline, setTagline] = useState(initialPage.tagline);
  const [photoUrl, setPhotoUrl] = useState(initialPage.asset?.blob_url ?? null);
  const [links, setLinks] = useState(initialPage.links);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      const data = event.data as PreviewUpdateMessage | undefined;
      if (data?.type !== "cyvilo-preview-update") return;
      if (typeof data.theme === "string") setTheme(data.theme);
      if (typeof data.accentColor === "string") setAccentColor(data.accentColor);
      if (typeof data.displayName === "string") setDisplayName(data.displayName);
      if (typeof data.tagline === "string") setTagline(data.tagline);
      if (typeof data.photoUrl === "string") setPhotoUrl(data.photoUrl);
      if (Array.isArray(data.links)) setLinks(data.links);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const page: TenantPage = {
    ...initialPage,
    theme,
    accent_color: accentColor,
    display_name: displayName,
    tagline,
    asset: photoUrl
      ? { blob_url: photoUrl, width: initialPage.asset?.width ?? 0, height: initialPage.asset?.height ?? 0 }
      : null,
    links,
  };

  return view === "hero" ? (
    <Hero page={page} basePath={basePath} interactive={false} />
  ) : (
    <LinkList page={page} basePath={basePath} trackClicks={false} interactive={false} />
  );
}

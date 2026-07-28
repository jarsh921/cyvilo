"use client";

import { useEffect, useRef } from "react";
import { THEMES } from "@/lib/themes/registry";
import { DEMO_PHOTOS } from "@/lib/demo/demoPage";
import type { PreviewUpdateMessage } from "@/components/dashboard/LivePreviewFrame";

const CYCLE_MS = 1000;
// Photo swaps slower than the theme -- a photo change reads as a bigger,
// more deliberate shift than a color/font swap, so cycling it every tick
// would feel frantic. Every third theme tick keeps it calm.
const PHOTO_EVERY_N_TICKS = 3;

// Drives both the hero and links demo iframes through every theme, one per
// second, via the same postMessage protocol the dashboard's live preview
// uses -- no iframe reload between themes, just an instant in-place swap.
// Two phones (not one) so the demo shows both halves of a real page: the
// photo lives on the hero view, the link labels live on the links view.
export function ThemeCyclingPreview() {
  const heroRef = useRef<HTMLIFrameElement>(null);
  const linksRef = useRef<HTMLIFrameElement>(null);
  const tickRef = useRef(0);

  useEffect(() => {
    const id = setInterval(() => {
      tickRef.current += 1;
      const theme = THEMES[tickRef.current % THEMES.length];
      const photoUrl = DEMO_PHOTOS[Math.floor(tickRef.current / PHOTO_EVERY_N_TICKS) % DEMO_PHOTOS.length];
      const message: PreviewUpdateMessage = {
        type: "cyvilo-preview-update",
        theme: theme.id,
        accentColor: theme.palette.accent,
        photoUrl,
      };
      heroRef.current?.contentWindow?.postMessage(message, window.location.origin);
      linksRef.current?.contentWindow?.postMessage(message, window.location.origin);
    }, CYCLE_MS);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="mkt__phones">
      <div className="mkt__phoneframe">
        <iframe ref={heroRef} src="/demo/frame" title="Example creator page" tabIndex={-1} />
      </div>
      <div className="mkt__phoneframe">
        <iframe ref={linksRef} src="/demo/frame/links" title="Example creator links page" tabIndex={-1} />
      </div>
    </div>
  );
}

// Client-side only -- fires events against the Reddit Pixel base script
// loaded in app/layout.tsx. Never import this from server code.

declare global {
  interface Window {
    rdt?: (...args: unknown[]) => void;
  }
}

export type RedditTrackedEvent = "SignUp" | "Purchase";

// conversionId must match the conversion_id sent server-side via
// lib/reddit/conversionsApi.ts for the same logical event, so Reddit can
// deduplicate the pixel and Conversions API copies of it.
export function trackRedditEvent(
  event: RedditTrackedEvent,
  opts?: { conversionId?: string }
) {
  if (typeof window === "undefined" || typeof window.rdt !== "function") return;
  if (opts?.conversionId) {
    window.rdt("track", event, { conversionId: opts.conversionId });
  } else {
    window.rdt("track", event);
  }
}

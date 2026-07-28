"use client";

import type { PreviewUpdateMessage } from "@/components/dashboard/LivePreviewFrame";

const EVENT_NAME = "cyvilo-preview-broadcast";

type PreviewUpdate = Omit<PreviewUpdateMessage, "type">;

// Editor forms (page details, appearance) live in separate components with
// no shared parent state, and the actual preview renders inside iframes --
// a different document entirely, so React context can't reach it either
// way. A window-level event lets any form announce a change and lets
// whichever component owns the preview iframes forward it on, without
// wiring every form through the iframe owner's props.
export function broadcastPreviewUpdate(update: PreviewUpdate) {
  window.dispatchEvent(new CustomEvent<PreviewUpdate>(EVENT_NAME, { detail: update }));
}

export function onPreviewBroadcast(handler: (update: PreviewUpdate) => void) {
  function listener(event: Event) {
    handler((event as CustomEvent<PreviewUpdate>).detail);
  }
  window.addEventListener(EVENT_NAME, listener);
  return () => window.removeEventListener(EVENT_NAME, listener);
}

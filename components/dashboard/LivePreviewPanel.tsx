"use client";

import { useEffect, useRef } from "react";
import { onPreviewBroadcast } from "@/lib/dashboard/previewBroadcast";
import type { PreviewUpdateMessage } from "./LivePreviewFrame";

export function LivePreviewPanel() {
  const heroRef = useRef<HTMLIFrameElement>(null);
  const linksRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    return onPreviewBroadcast((update) => {
      const message: PreviewUpdateMessage = { type: "cyvilo-preview-update", ...update };
      heroRef.current?.contentWindow?.postMessage(message, window.location.origin);
      linksRef.current?.contentWindow?.postMessage(message, window.location.origin);
    });
  }, []);

  return (
    <section>
      <h2 className="dash__section-title">Preview</h2>
      <div className="livepreview">
        <div className="livepreview__frame">
          <p className="livepreview__label">Home</p>
          <div className="livepreview__phone">
            <iframe ref={heroRef} src="/dashboard/preview/frame" title="Home page preview" />
          </div>
        </div>
        <div className="livepreview__frame">
          <p className="livepreview__label">Links</p>
          <div className="livepreview__phone">
            <iframe ref={linksRef} src="/dashboard/preview/frame/links" title="Links page preview" />
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";

export default function DashboardPreview() {
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");

  return (
    <div className="previewpage">
      <div className="previewpage__bar">
        <Link href="/dashboard" className="previewpage__back">
          &larr; Back to dashboard
        </Link>
        <div className="previewpage__tabs" role="tablist" aria-label="Preview device">
          <button
            type="button"
            role="tab"
            aria-selected={device === "mobile"}
            className={`previewpage__tab ${device === "mobile" ? "previewpage__tab--active" : ""}`}
            onClick={() => setDevice("mobile")}
          >
            Mobile
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={device === "desktop"}
            className={`previewpage__tab ${device === "desktop" ? "previewpage__tab--active" : ""}`}
            onClick={() => setDevice("desktop")}
          >
            Desktop
          </button>
        </div>
      </div>

      <div className="previewpage__stage">
        <div className={`previewpage__frame previewpage__frame--${device}`}>
          <iframe src="/dashboard/preview/frame" title="Page preview" />
        </div>
      </div>
    </div>
  );
}

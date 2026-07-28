"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { TenantPage } from "@/lib/tenant/types";
import { getTheme } from "@/lib/themes/registry";
import { themeStyleVars } from "@/lib/themes/toCssVars";
import { CornerFrame } from "./CornerFrame";
import { CyviloBadge } from "./CyviloBadge";
import { AutoFitText } from "./AutoFitText";
import { trackLinkClick } from "@/lib/trackClick";

export function LinkList({
  page,
  basePath = "",
  trackClicks = true,
  interactive = true,
}: {
  page: TenantPage;
  basePath?: string;
  trackClicks?: boolean;
  interactive?: boolean;
}) {
  const [pendingUrl, setPendingUrl] = useState<string | null>(null);
  const lastFocused = useRef<HTMLElement | null>(null);
  const confirmRef = useRef<HTMLButtonElement | null>(null);

  const theme = getTheme(page.theme);
  const style = themeStyleVars(theme, page.accent_color);
  const taglineClass = theme.taglineStyle === "script" ? "specialty specialty--script" : "specialty";

  useEffect(() => {
    if (pendingUrl) confirmRef.current?.focus();
  }, [pendingUrl]);

  function openGate(url: string, trigger: HTMLElement) {
    lastFocused.current = trigger;
    setPendingUrl(url);
  }

  function closeGate() {
    setPendingUrl(null);
    lastFocused.current?.focus();
  }

  function confirmGate() {
    if (pendingUrl) window.open(pendingUrl, "_blank", "noopener");
    closeGate();
  }

  return (
    <div style={style}>
      <CornerFrame variant={theme.cornerStyle} />
      <CyviloBadge interactive={interactive} />
      <main className="page">
        <div className="page__header">
          <AutoFitText as="h1" className="name" remeasureKey={page.theme}>
            {page.display_name}
          </AutoFitText>
          {page.tagline ? (
            <AutoFitText as="p" className={taglineClass} remeasureKey={page.theme}>
              {page.tagline}
            </AutoFitText>
          ) : null}
        </div>

        <nav className="linklist" aria-label={`${page.display_name} links`}>
          {page.links.map((link) => {
            const tileClass = link.is_exclusive ? "linktile linktile--primary" : "linktile";
            const label = (
              <span className="linktile__label">
                <AutoFitText as="span" className="linktile__title" remeasureKey={page.theme}>
                  {link.label}
                </AutoFitText>
                {link.is_exclusive ? <span className="linktile__sub">18+</span> : null}
              </span>
            );
            const arrow = (
              <span className="linktile__arrow" aria-hidden="true">
                &rarr;
              </span>
            );

            if (!interactive) {
              // A preview is something you look at, not something you can
              // click through -- rendered as a div (no href at all) rather
              // than just stripping the click handlers, so there's no
              // browser-default navigation path left to accidentally hit.
              return (
                <div key={link.id} className={tileClass} aria-hidden="true">
                  {label}
                  {arrow}
                </div>
              );
            }

            return (
              <a
                key={link.id}
                className={tileClass}
                href={link.url}
                target="_blank"
                rel="noopener"
                onClick={(e) => {
                  if (link.is_exclusive) {
                    e.preventDefault();
                    if (trackClicks) trackLinkClick(link.id, page.id);
                    openGate(link.url, e.currentTarget);
                  } else if (trackClicks) {
                    trackLinkClick(link.id, page.id);
                  }
                }}
              >
                {label}
                {arrow}
              </a>
            );
          })}
        </nav>

        {interactive ? (
          <Link className="back" href={basePath || "/"}>
            &larr; Back
          </Link>
        ) : (
          <span className="back" aria-hidden="true">
            &larr; Back
          </span>
        )}
      </main>

      {pendingUrl ? (
        <div
          className="agegate"
          role="dialog"
          aria-modal="true"
          aria-labelledby="agegate-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeGate();
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") closeGate();
          }}
        >
          <div className="agegate__panel">
            <p className="agegate__eyebrow">Age restricted</p>
            <h2 id="agegate-title" className="agegate__title">
              18+ only
            </h2>
            <p className="agegate__body">
              This link leads to age-restricted content. You must be 18 or
              older to continue.
            </p>
            <div className="agegate__actions">
              <button
                ref={confirmRef}
                type="button"
                className="agegate__btn agegate__btn--confirm"
                onClick={confirmGate}
              >
                I&apos;m 18+ &mdash; Continue
              </button>
              <button
                type="button"
                className="agegate__btn agegate__btn--leave"
                onClick={closeGate}
              >
                Leave
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

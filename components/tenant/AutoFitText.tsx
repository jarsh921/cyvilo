"use client";

import { useLayoutEffect, useRef, type ReactNode, type Ref } from "react";
import { isAutoFitDebugEnabled, log as debugLog } from "@/lib/debug/autoFitDebug";

const MIN_SCALE = 0.4;

/**
 * Display fonts across the 22 themes vary hugely in rendered width per
 * character (Orbitron and friends run much wider than the CSS clamp() on
 * .name/.specialty assumes), so a short name in a wide font can still
 * overflow at the "right" font-size for a narrower one. Measures actual
 * rendered width against the available space and shrinks font-size (not a
 * transform, so layout height follows) just enough to fit on one line;
 * if even MIN_SCALE isn't enough, falls back to letting it wrap instead
 * of continuing to shrink into illegibility.
 */
export function AutoFitText({
  as,
  className,
  children,
  remeasureKey,
}: {
  as: "h1" | "p" | "span";
  className?: string;
  children: ReactNode;
  // Text content isn't the only thing that changes rendered width -- the
  // theme also swaps the font-family via a CSS custom property, with no
  // guarantee that alone reliably fires the ResizeObserver below in every
  // browser/timing scenario. Pass something that changes with the theme
  // (e.g. page.theme) so a font swap always forces a fresh measurement,
  // not just a text-content change.
  remeasureKey?: string | number;
}) {
  const ref = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const debug = isAutoFitDebugEnabled();
    const label = typeof children === "string" ? children.slice(0, 24) : `<${as}>`;

    function fit(trigger: string) {
      if (!el) return;
      try {
        const parent = el.parentElement;
        if (!parent) {
          if (debug) debugLog(`[${label}] ${trigger}: no parentElement`);
          return;
        }
        el.style.whiteSpace = "nowrap";
        el.style.fontSize = "";
        const baseSize = parseFloat(window.getComputedStyle(el).fontSize);
        // clientWidth is the parent's padding-box width -- .hero__content has
        // real left/right padding, so this element's actual available width
        // is that minus the padding, not the full padded box.
        const parentStyle = window.getComputedStyle(parent);
        const available =
          parent.clientWidth -
          parseFloat(parentStyle.paddingLeft) -
          parseFloat(parentStyle.paddingRight);
        const natural = el.scrollWidth;

        if (debug) {
          debugLog(
            `[${label}] ${trigger}: fonts=${document.fonts?.status} base=${baseSize.toFixed(2)}px avail=${available.toFixed(1)} natural=${natural}`
          );
        }

        // scrollWidth/clientWidth are both integer-rounded, but the actual
        // rendered text layout (and whether text-overflow:ellipsis decides
        // to kick in) is sub-pixel precise. A scale computed to exactly
        // fill `available` with zero margin can render a fraction of a
        // pixel over after the browser snaps the computed font-size to its
        // own hinting/kerning grid -- scrollWidth and clientWidth can both
        // round to the same integer and look like a perfect fit while the
        // real layout is still overflowing by (e.g.) 0.1px, which is
        // enough to trigger the ellipsis. A 1px margin is comfortably
        // larger than that kind of rounding error.
        const target = available - 1;
        if (target <= 0 || natural <= target) return;

        const scale = Math.max(MIN_SCALE, target / natural);
        el.style.fontSize = `${baseSize * scale}px`;
        const stillOverflows = el.scrollWidth > target;
        if (scale <= MIN_SCALE && stillOverflows) {
          el.style.whiteSpace = "normal";
        }

        if (debug) {
          debugLog(
            `[${label}] ${trigger}: SHRUNK scale=${scale.toFixed(3)} finalPx=${(baseSize * scale).toFixed(2)} stillOverflows=${stillOverflows}`
          );
        }
      } catch (err) {
        if (debug) debugLog(`[${label}] ${trigger}: THREW ${String(err)}`);
        throw err;
      }
    }

    fit("initial");
    const ro = new ResizeObserver(() => fit("resize-observer"));
    ro.observe(el);
    if (el.parentElement) ro.observe(el.parentElement);

    // The first fit() can run before the custom web font has actually
    // finished loading (measuring against a fallback font's narrower
    // metrics instead) -- much more likely on a real phone's own network
    // than on a warm desktop dev setup. A pure font swap doesn't change
    // either element's box size, so ResizeObserver alone never catches it.
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) fit("fonts-ready");
    });

    // Belt-and-suspenders on top of the above: real-device testing (iOS
    // Safari and iOS Chrome, which is WebKit under the hood too) has shown
    // this still isn't reliably caught even with the document.fonts.ready
    // hook -- Turbopack's -s.p. hashed font URLs, `font-display: swap`
    // timing, and/or WebKit-specific flexbox width reporting on
    // .linktile__label (min-width:0 in a nested flex column) are all
    // plausible contributors that couldn't be pinned down or reproduced in
    // desktop Chromium automation. Rather than keep guessing at the exact
    // mechanism, a couple of cheap staggered re-checks shortly after mount
    // catch it regardless of which of those (or something else) is at play.
    const retryTimers = [120, 400, 1000, 2000].map((delay) =>
      setTimeout(() => {
        if (!cancelled) fit(`retry-${delay}`);
      }, delay)
    );

    return () => {
      cancelled = true;
      ro.disconnect();
      retryTimers.forEach(clearTimeout);
    };
  }, [children, remeasureKey, as]);

  if (as === "h1") return <h1 ref={ref as Ref<HTMLHeadingElement>} className={className}>{children}</h1>;
  if (as === "p") return <p ref={ref as Ref<HTMLParagraphElement>} className={className}>{children}</p>;
  return <span ref={ref as Ref<HTMLSpanElement>} className={className}>{children}</span>;
}

"use client";

import { useLayoutEffect, useRef, type ReactNode, type Ref } from "react";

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

    function fit() {
      if (!el) return;
      const parent = el.parentElement;
      if (!parent) return;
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
      if (available <= 0 || natural <= available) return;

      const scale = Math.max(MIN_SCALE, available / natural);
      el.style.fontSize = `${baseSize * scale}px`;
      if (scale <= MIN_SCALE && el.scrollWidth > available) {
        el.style.whiteSpace = "normal";
      }
    }

    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    if (el.parentElement) ro.observe(el.parentElement);

    // The first fit() can run before the custom web font has actually
    // finished loading (measuring against a fallback font's narrower
    // metrics instead) -- much more likely on a real phone's own network
    // than on a warm desktop dev setup. A pure font swap doesn't change
    // either element's box size, so ResizeObserver alone never catches it.
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) fit();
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
        if (!cancelled) fit();
      }, delay)
    );

    return () => {
      cancelled = true;
      ro.disconnect();
      retryTimers.forEach(clearTimeout);
    };
  }, [children, remeasureKey]);

  if (as === "h1") return <h1 ref={ref as Ref<HTMLHeadingElement>} className={className}>{children}</h1>;
  if (as === "p") return <p ref={ref as Ref<HTMLParagraphElement>} className={className}>{children}</p>;
  return <span ref={ref as Ref<HTMLSpanElement>} className={className}>{children}</span>;
}

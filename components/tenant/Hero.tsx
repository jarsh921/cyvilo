import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { TenantPage } from "@/lib/tenant/types";
import { getTheme } from "@/lib/themes/registry";
import { themeStyleVars } from "@/lib/themes/toCssVars";
import { CyviloBadge } from "./CyviloBadge";
import { AutoFitText } from "./AutoFitText";

export function Hero({
  page,
  basePath = "",
  interactive = true,
}: {
  page: TenantPage;
  basePath?: string;
  interactive?: boolean;
}) {
  const theme = getTheme(page.theme);
  const style = {
    ...themeStyleVars(theme, page.accent_color),
    "--scrim-max": page.scrim_opacity_max,
    "--scrim-reach": `${page.scrim_reach_pct}%`,
  } as CSSProperties;
  const taglineClass = theme.taglineStyle === "script" ? "specialty specialty--script" : "specialty";

  return (
    <div style={style}>
      <CyviloBadge interactive={interactive} />
      <main className="hero">
        {page.asset ? (
          // Through next/image so Vercel's image cache serves repeat views
          // instead of every one downloading from Blob.
          <Image
            className="hero__photo"
            src={page.asset.blob_url}
            alt={page.display_name}
            fill
            priority
            sizes="100vw"
            unoptimized={!page.asset.blob_url.startsWith("https://") && !page.asset.blob_url.startsWith("/")}
          />
        ) : null}
        <div className="hero__scrim" aria-hidden="true" />
        <div className="hero__content">
          <AutoFitText as="h1" className="name" remeasureKey={page.theme}>
            {page.display_name}
          </AutoFitText>
          {page.tagline ? (
            <AutoFitText as="p" className={taglineClass} remeasureKey={page.theme}>
              {page.tagline}
            </AutoFitText>
          ) : null}
          {interactive ? (
            <Link className="btn" href={`${basePath}/links`}>
              Links <span className="btn__arrow" aria-hidden="true">&rarr;</span>
            </Link>
          ) : (
            <span className="btn" aria-hidden="true">
              Links <span className="btn__arrow">&rarr;</span>
            </span>
          )}
        </div>
      </main>
    </div>
  );
}

import { getDemoPage } from "@/lib/demo/demoPage";
import { LivePreviewFrame } from "@/components/dashboard/LivePreviewFrame";

export default async function MarketingDemoFrameLinks({
  searchParams,
}: {
  // Lets ?theme=blush be tested directly (e.g. for the mobile AutoFitText
  // debugging above) without needing the homepage's auto-cycling preview.
  // getDemoPage -> getTheme already falls back safely on an unknown id.
  //
  // ?narrow=1 reproduces the real width of the homepage's decorative phone
  // mockup (.mkt__phoneframe clamps to a 200px minimum, minus 10px padding
  // each side = 180px, which is what it renders at on every phone -- 16vw
  // never exceeds 200px until the viewport is >1250px wide). That mockup's
  // own iframe is `pointer-events: none` in CSS, so testing there directly
  // is a dead end -- this route is also the live src for that iframe, so
  // this only changes anything when explicitly opted into.
  searchParams: Promise<{ theme?: string; narrow?: string }>;
}) {
  const { theme, narrow } = await searchParams;
  const content = <LivePreviewFrame initialPage={getDemoPage(theme)} view="links" basePath="/demo/frame" />;

  if (!narrow) return content;

  return (
    <div style={{ width: 180, marginInline: "auto", outline: "1px dashed #888" }}>
      {content}
    </div>
  );
}

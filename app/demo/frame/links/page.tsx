import { getDemoPage } from "@/lib/demo/demoPage";
import { LivePreviewFrame } from "@/components/dashboard/LivePreviewFrame";

export default async function MarketingDemoFrameLinks({
  searchParams,
}: {
  // Lets ?theme=blush be tested directly (e.g. for the mobile AutoFitText
  // debugging above) without needing the homepage's auto-cycling preview.
  // getDemoPage -> getTheme already falls back safely on an unknown id.
  searchParams: Promise<{ theme?: string }>;
}) {
  const { theme } = await searchParams;
  return <LivePreviewFrame initialPage={getDemoPage(theme)} view="links" basePath="/demo/frame" />;
}

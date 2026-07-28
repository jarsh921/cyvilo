import { getDemoPage } from "@/lib/demo/demoPage";
import { LivePreviewFrame } from "@/components/dashboard/LivePreviewFrame";

export default function MarketingDemoFrameLinks() {
  return <LivePreviewFrame initialPage={getDemoPage()} view="links" basePath="/demo/frame" />;
}

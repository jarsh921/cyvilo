import { getDemoPage } from "@/lib/demo/demoPage";
import { LivePreviewFrame } from "@/components/dashboard/LivePreviewFrame";

export default function MarketingDemoFrame() {
  return <LivePreviewFrame initialPage={getDemoPage()} view="hero" basePath="/demo/frame" />;
}

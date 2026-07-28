import { notFound } from "next/navigation";
import { getMyTenantPreview } from "@/lib/dashboard/getMyTenantPreview";
import { LivePreviewFrame } from "@/components/dashboard/LivePreviewFrame";

export default async function DashboardPreviewFrameHero() {
  const page = await getMyTenantPreview();
  if (!page) notFound();

  return <LivePreviewFrame initialPage={page} view="hero" basePath="/dashboard/preview/frame" />;
}

import { notFound } from "next/navigation";
import { getMyTenantPreview } from "@/lib/dashboard/getMyTenantPreview";
import { LivePreviewFrame } from "@/components/dashboard/LivePreviewFrame";

export default async function DashboardPreviewFrameLinks() {
  const page = await getMyTenantPreview();
  if (!page) notFound();

  return <LivePreviewFrame initialPage={page} view="links" basePath="/dashboard/preview/frame" />;
}

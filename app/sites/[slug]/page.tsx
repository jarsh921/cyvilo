import { notFound } from "next/navigation";
import { getPublishedPageBySlug } from "@/lib/tenant/getPage";
import { Hero } from "@/components/tenant/Hero";

export const runtime = "nodejs";

export default async function TenantHeroPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await getPublishedPageBySlug(slug);
  if (!page) notFound();

  return <Hero page={page} />;
}

import { notFound } from "next/navigation";
import { getPublishedPageBySlug } from "@/lib/tenant/getPage";
import { Hero } from "@/components/tenant/Hero";

export const runtime = "nodejs";
// Public tenant pages read nothing request-specific (service-role fetch by
// slug), so cache the render and let a 60s window absorb bot/crawler traffic.
export const revalidate = 60;

// Returning no paths still matters: without this export Next renders a
// dynamic segment on every request and `revalidate` has no effect.
export function generateStaticParams() {
  return [];
}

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

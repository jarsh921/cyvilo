import { notFound } from "next/navigation";
import { getPublishedPageBySlug } from "@/lib/tenant/getPage";
import { LinkList } from "@/components/tenant/LinkList";

export const runtime = "nodejs";
export const revalidate = 60;

// Required for `revalidate` to apply -- see ../page.tsx.
export function generateStaticParams() {
  return [];
}

export default async function TenantLinksPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await getPublishedPageBySlug(slug);
  if (!page) notFound();

  return <LinkList page={page} />;
}

import { revalidatePath } from "next/cache";

/**
 * Drops the cached public creator pages so a change shows on the next visit
 * instead of after the `revalidate` window. Call it after any write that
 * affects what those pages render, including publish state and subscription
 * status. It clears every creator's pages, which is cheap at this scale and
 * avoids looking up the slug (middleware rewrites each host to /sites/[slug]).
 */
export function revalidateTenantPages() {
  revalidatePath("/sites/[slug]", "page");
  revalidatePath("/sites/[slug]/links", "page");
}

"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/serverClient";
import { validateSlug } from "@/lib/slug";
import {
  validateDisplayName,
  validateTagline,
  validateLinkLabel,
  validateLinkUrl,
  validateHexColor,
  MAX_LINKS_PER_PAGE,
} from "@/lib/validation";
import { checkBlocklist } from "@/lib/moderation/blocklist";
import { moderateAndLogText } from "@/lib/moderation/moderateText";
import { checkModerationRateLimit } from "@/lib/moderation/rateLimit";
import { isAdultPlatformUrl } from "@/lib/moderation/adultPlatforms";
import { isValidThemeId } from "@/lib/themes/registry";
import { getUserSafely } from "@/lib/supabase/getUserSafely";
import { computeReorder } from "@/lib/links/reorder";
import { revalidateTenantPages } from "@/lib/tenant/revalidate";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { ownsPage, ownedLinkPageId } from "@/lib/dashboard/ownership";

export type FormState = { error: string | null };

// The database lets signed-in users READ their own rows but not write them:
// every write below goes through the service-role client, after an explicit
// ownership check (ownsPage / ownedLinkPageId). `supabase` is only for reads.
const NOT_FOUND = "Page not found.";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await getUserSafely(supabase);
  if (!user) throw new Error("Not signed in");
  return { supabase, user };
}

export async function createPage(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();
  const displayName = String(formData.get("display_name") ?? "").trim();

  const slugError = validateSlug(slug);
  if (slugError) return { error: slugError };
  if (!displayName) return { error: "Display name is required." };
  const nameLengthError = validateDisplayName(displayName);
  if (nameLengthError) return { error: nameLengthError };

  // No page_id exists yet to attach a moderation_events row to, so this one
  // check runs unlogged; every subsequent edit re-moderates and logs.
  const nameCheck = checkBlocklist(displayName);
  if (nameCheck.decision === "rejected") return { error: nameCheck.reason };

  const { user } = await requireUser();

  const { error } = await createServiceRoleClient().from("pages").insert({
    owner_id: user.id,
    slug,
    display_name: displayName,
    status: "draft",
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "That name is already taken. Please choose another." };
    }
    return { error: error.message };
  }

  revalidatePath("/dashboard");
  return { error: null };
}

export async function changeSlug(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const pageId = String(formData.get("page_id") ?? "");
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();

  const slugError = validateSlug(slug);
  if (slugError) return { error: slugError };

  const { supabase, user } = await requireUser();
  if (!(await ownsPage(supabase, user.id, pageId))) return { error: NOT_FOUND };

  const { error } = await createServiceRoleClient()
    .from("pages")
    .update({ slug, updated_at: new Date().toISOString() })
    .eq("id", pageId)
    .eq("owner_id", user.id);

  if (error) {
    if (error.code === "23505") {
      return { error: "That name is already taken. Please choose another." };
    }
    return { error: error.message };
  }

  revalidatePath("/dashboard");
  revalidateTenantPages();
  return { error: null };
}

export async function updatePageDetails(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const pageId = String(formData.get("page_id") ?? "");
  const displayName = String(formData.get("display_name") ?? "").trim();
  const tagline = String(formData.get("tagline") ?? "").trim();

  if (!displayName) return { error: "Display name is required." };
  const nameLengthError = validateDisplayName(displayName);
  if (nameLengthError) return { error: nameLengthError };
  const taglineLengthError = validateTagline(tagline);
  if (taglineLengthError) return { error: taglineLengthError };

  const { supabase, user } = await requireUser();
  if (!(await ownsPage(supabase, user.id, pageId))) return { error: NOT_FOUND };

  const rateLimit = await checkModerationRateLimit(supabase, pageId);
  if (!rateLimit.allowed) return { error: rateLimit.reason };

  const nameCheck = await moderateAndLogText(supabase, displayName, {
    pageId,
    subjectType: "display_name",
  });
  if (!nameCheck.approved) return { error: nameCheck.reason };

  if (tagline) {
    const taglineCheck = await moderateAndLogText(supabase, tagline, {
      pageId,
      subjectType: "tagline",
    });
    if (!taglineCheck.approved) return { error: taglineCheck.reason };
  }

  const { error } = await createServiceRoleClient()
    .from("pages")
    .update({
      display_name: displayName,
      tagline: tagline || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", pageId)
    .eq("owner_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  revalidateTenantPages();
  return { error: null };
}

export async function updateAppearance(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const pageId = String(formData.get("page_id") ?? "");
  const theme = String(formData.get("theme") ?? "");
  const accentColor = String(formData.get("accent_color") ?? "").trim();

  if (!isValidThemeId(theme)) return { error: "Unknown theme." };
  if (accentColor) {
    const colorError = validateHexColor(accentColor);
    if (colorError) return { error: colorError };
  }

  const { supabase, user } = await requireUser();
  if (!(await ownsPage(supabase, user.id, pageId))) return { error: NOT_FOUND };

  const { error } = await createServiceRoleClient()
    .from("pages")
    .update({
      theme,
      ...(accentColor ? { accent_color: accentColor } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq("id", pageId)
    .eq("owner_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  revalidateTenantPages();
  return { error: null };
}

export async function togglePublish(pageId: string, publish: boolean) {
  const { supabase, user } = await requireUser();

  // Only draft <-> published moves are the owner's to make. A suspended,
  // rejected or in-review page stays as the platform set it.
  const { data: current } = await supabase
    .from("pages")
    .select("status")
    .eq("id", pageId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!current || (current.status !== "draft" && current.status !== "published")) {
    return;
  }

  if (publish) {
    const { data: subRows } = await supabase
      .from("subscriptions")
      .select("status")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1);
    const status = subRows?.[0]?.status;
    if (status !== "active" && status !== "trialing") {
      // No server action error channel here (called via useTransition, not
      // useActionState) -- the UI already disables Publish without an
      // active subscription, so reaching here means a direct/bypassed
      // call. Silently refuse rather than trust the client-sent `publish`.
      return;
    }
  }

  await createServiceRoleClient()
    .from("pages")
    .update({
      status: publish ? "published" : "draft",
      published_at: publish ? new Date().toISOString() : null,
    })
    .eq("id", pageId)
    .eq("owner_id", user.id);

  revalidatePath("/dashboard");
  revalidateTenantPages();
}

export async function addLink(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const pageId = String(formData.get("page_id") ?? "");
  const label = String(formData.get("label") ?? "").trim();
  const url = String(formData.get("url") ?? "").trim();
  const isExclusive = formData.get("is_exclusive") === "on";

  if (!label || !url) return { error: "Label and URL are required." };
  const labelLengthError = validateLinkLabel(label);
  if (labelLengthError) return { error: labelLengthError };

  const { error: urlError, parsed: parsedUrl } = validateLinkUrl(url);
  if (urlError || !parsedUrl) return { error: urlError ?? "That doesn't look like a valid URL." };

  if (!isExclusive && isAdultPlatformUrl(parsedUrl)) {
    return {
      error:
        "That link points to an age-restricted platform, so it must be marked 18+ / exclusive.",
    };
  }

  // getUser() and the rate-limit count don't depend on each other -- run
  // them together instead of back-to-back. Both need the client, but
  // neither needs the other's result, so this is a free round trip saved.
  const supabase = await createClient();
  const [
    {
      data: { user },
    },
    rateLimit,
  ] = await Promise.all([
    getUserSafely(supabase),
    checkModerationRateLimit(supabase, pageId),
  ]);
  if (!user) throw new Error("Not signed in");
  if (!rateLimit.allowed) return { error: rateLimit.reason };

  // Likewise, the existing-links read (count for the cap, max sort_order
  // for the new row's slot) doesn't depend on the moderation outcome --
  // overlap it with the moderation call (the slow part, since it hits
  // OpenAI) instead of waiting for moderation to finish first. If
  // moderation rejects, the read is just discarded -- one wasted cheap
  // read beats a guaranteed extra round trip.
  const [owned, labelCheck, linksResult] = await Promise.all([
    ownsPage(supabase, user.id, pageId),
    moderateAndLogText(supabase, label, { pageId, subjectType: "link_label" }),
    supabase
      .from("links")
      .select("sort_order", { count: "exact" })
      .eq("page_id", pageId)
      .order("sort_order", { ascending: false })
      .limit(1),
  ]);

  // Checked before anything is written; the reads above are only discarded.
  if (!owned) return { error: NOT_FOUND };
  if ((linksResult.count ?? 0) >= MAX_LINKS_PER_PAGE) {
    return { error: `You can have up to ${MAX_LINKS_PER_PAGE} links. Remove one before adding another.` };
  }
  if (!labelCheck.approved) return { error: labelCheck.reason };

  // MAX(sort_order) + 1, not COUNT(*) -- count-of-remaining-links stops
  // being a safe "next slot" the moment any link has ever been deleted:
  // delete one, add one back, and COUNT(*) hands out a sort_order that
  // collides with a link that was never touched. Two links sharing a
  // sort_order breaks reordering, since which one is "first" then depends
  // on unspecified tie-break behavior that can differ between queries.
  const nextSortOrder = (linksResult.data?.[0]?.sort_order ?? -1) + 1;

  const { error } = await createServiceRoleClient().from("links").insert({
    page_id: pageId,
    label,
    url: parsedUrl.href,
    is_exclusive: isExclusive,
    sort_order: nextSortOrder,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  revalidateTenantPages();
  return { error: null };
}

export async function deleteLink(linkId: string) {
  const { supabase, user } = await requireUser();
  const pageId = await ownedLinkPageId(supabase, user.id, linkId);
  if (!pageId) return;
  await createServiceRoleClient()
    .from("links")
    .delete()
    .eq("id", linkId)
    .eq("page_id", pageId);
  revalidatePath("/dashboard");
  revalidateTenantPages();
}

export async function moveLink(
  pageId: string,
  linkId: string,
  direction: "up" | "down"
) {
  const { supabase, user } = await requireUser();
  if (!(await ownsPage(supabase, user.id, pageId))) return;
  // id as a secondary sort key isn't just tidiness -- two links can share
  // a sort_order (see the addLink comment above), and Postgres doesn't
  // guarantee a stable tie-break on a plain ORDER BY sort_order. Without
  // this, this query's relative order of tied rows can disagree with what
  // getMyPage() displayed, so "move up" ends up swapping a different pair
  // than the one the user clicked -- looks like nothing happened, or like
  // it reverted, once the page re-syncs to the real DB order.
  const { data: links } = await supabase
    .from("links")
    .select("id, sort_order")
    .eq("page_id", pageId)
    .order("sort_order", { ascending: true })
    .order("id", { ascending: true });

  if (!links) return;
  // Renumbers ALL of the page's links (0..n-1), not just the two target
  // rows -- see lib/links/reorder.ts for why (self-healing against
  // duplicate sort_order values from old data). At most
  // MAX_LINKS_PER_PAGE (10) rows, so the extra writes are negligible.
  const updates = computeReorder(links, linkId, direction);
  if (!updates) return;

  const admin = createServiceRoleClient();
  await Promise.all(
    updates.map((u) =>
      admin
        .from("links")
        .update({ sort_order: u.sort_order })
        .eq("id", u.id)
        .eq("page_id", pageId)
    )
  );

  revalidatePath("/dashboard");
  revalidateTenantPages();
}

"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/serverClient";
import { addDomainToProject, verifyDomain, removeDomainFromProject } from "@/lib/vercelDomains";
import { validateCustomDomain } from "@/lib/validation";
import { isPlatformDomain, normalizeCustomDomain } from "@/lib/domainNames";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { ownsPage } from "@/lib/dashboard/ownership";

export type FormState = { error: string | null };

// The database lets signed-in users READ their own rows but not write them:
// writes below use the service-role client after an explicit ownership check.

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in");
  return { supabase, user };
}

export async function addCustomDomain(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const pageId = String(formData.get("page_id") ?? "");
  const domain = normalizeCustomDomain(String(formData.get("domain") ?? ""));

  const domainError = validateCustomDomain(domain);
  if (domainError) return { error: domainError };
  if (isPlatformDomain(domain, process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "")) {
    return { error: "That address belongs to the platform. Enter a domain you own." };
  }

  const { supabase, user } = await requireUser();

  const { data: subRows } = await supabase
    .from("subscriptions")
    .select("status")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1);
  const sub = subRows?.[0];
  const hasActiveSubscription =
    sub?.status === "active" || sub?.status === "trialing";
  if (!hasActiveSubscription) {
    return { error: "A subscription is required to connect a custom domain. Subscribe below first." };
  }

  // Before anything is added at Vercel: the page must be the caller's own.
  if (!(await ownsPage(supabase, user.id, pageId))) {
    return { error: "Page not found." };
  }

  const result = await addDomainToProject(domain);
  if (!result.ok) {
    return { error: result.error ?? "Could not add that domain." };
  }

  const dnsInstructions = {
    verification: result.verificationRecords,
    verified: result.verified,
    www: result.www,
  };

  const admin = createServiceRoleClient();
  const { data: domainRow, error } = await admin
    .from("domains")
    .insert({
      page_id: pageId,
      domain,
      type: "byo",
      verification_status: result.verified ? "verified" : "pending",
      dns_instructions: dnsInstructions,
    })
    .select("id")
    .single();

  if (error || !domainRow) {
    await removeDomainFromProject(domain);
    if (error?.code === "23505") {
      return { error: "That domain is already connected to a page." };
    }
    return { error: error?.message ?? "Could not save domain." };
  }

  if (result.verified) {
    await admin
      .from("pages")
      .update({ custom_domain_id: domainRow.id })
      .eq("id", pageId)
      .eq("owner_id", user.id);
  }

  revalidatePath("/dashboard");
  return { error: null };
}

// Server actions can be called with any arguments, so the domain name is
// always read back from a row on the caller's own page -- never taken from
// the browser. Returns null unless the page really is theirs.
async function getOwnDomain(domainId: string) {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("domains")
    .select("domain, page_id, verification_status")
    .eq("id", domainId)
    .maybeSingle();
  const row =
    data && (await ownsPage(supabase, user.id, data.page_id)) ? data : null;
  return { admin: createServiceRoleClient(), user, row };
}

export async function checkDomainVerification(domainId: string) {
  const { admin, user, row } = await getOwnDomain(domainId);
  if (!row) return false;

  const result = await verifyDomain(row.domain);
  // A live domain stays live: this is also how its www address gets checked,
  // and one failed lookup there shouldn't take the working page offline.
  const verified = row.verification_status === "verified" || result.verified;

  await admin
    .from("domains")
    .update({
      verification_status: verified ? "verified" : "pending",
      dns_instructions: { verification: result.verificationRecords, verified, www: result.www },
      updated_at: new Date().toISOString(),
    })
    .eq("id", domainId)
    .eq("page_id", row.page_id);

  if (verified) {
    await admin
      .from("pages")
      .update({ custom_domain_id: domainId })
      .eq("id", row.page_id)
      .eq("owner_id", user.id);
  }

  revalidatePath("/dashboard");
  return verified;
}

export async function removeCustomDomain(domainId: string) {
  const { admin, user, row } = await getOwnDomain(domainId);
  if (!row) return;

  if (!isPlatformDomain(row.domain, process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "")) {
    await removeDomainFromProject(row.domain);
  }
  await admin
    .from("pages")
    .update({ custom_domain_id: null })
    .eq("id", row.page_id)
    .eq("owner_id", user.id);
  await admin.from("domains").delete().eq("id", domainId).eq("page_id", row.page_id);

  revalidatePath("/dashboard");
}

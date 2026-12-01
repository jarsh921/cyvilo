"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/serverClient";
import { addDomainToProject, verifyDomain, removeDomainFromProject } from "@/lib/vercelDomains";
import { validateCustomDomain } from "@/lib/validation";
import { isPlatformDomain, normalizeCustomDomain } from "@/lib/domainNames";

export type FormState = { error: string | null };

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

  const result = await addDomainToProject(domain);
  if (!result.ok) {
    return { error: result.error ?? "Could not add that domain." };
  }

  const dnsInstructions = {
    verification: result.verificationRecords,
    verified: result.verified,
    www: result.www,
  };

  const { data: domainRow, error } = await supabase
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
    await supabase
      .from("pages")
      .update({ custom_domain_id: domainRow.id })
      .eq("id", pageId);
  }

  revalidatePath("/dashboard");
  return { error: null };
}

// Server actions can be called with any arguments, so the domain name is
// always read back from the caller's own row (row level security hides
// everyone else's) -- never taken from the browser.
async function getOwnDomain(domainId: string) {
  const { supabase } = await requireUser();
  const { data } = await supabase
    .from("domains")
    .select("domain, page_id, verification_status")
    .eq("id", domainId)
    .maybeSingle();
  return { supabase, row: data };
}

export async function checkDomainVerification(domainId: string) {
  const { supabase, row } = await getOwnDomain(domainId);
  if (!row) return false;

  const result = await verifyDomain(row.domain);
  // A live domain stays live: this is also how its www address gets checked,
  // and one failed lookup there shouldn't take the working page offline.
  const verified = row.verification_status === "verified" || result.verified;

  await supabase
    .from("domains")
    .update({
      verification_status: verified ? "verified" : "pending",
      dns_instructions: { verification: result.verificationRecords, verified, www: result.www },
      updated_at: new Date().toISOString(),
    })
    .eq("id", domainId);

  if (verified) {
    await supabase
      .from("pages")
      .update({ custom_domain_id: domainId })
      .eq("id", row.page_id);
  }

  revalidatePath("/dashboard");
  return verified;
}

export async function removeCustomDomain(domainId: string) {
  const { supabase, row } = await getOwnDomain(domainId);
  if (!row) return;

  if (!isPlatformDomain(row.domain, process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "")) {
    await removeDomainFromProject(row.domain);
  }
  await supabase.from("pages").update({ custom_domain_id: null }).eq("id", row.page_id);
  await supabase.from("domains").delete().eq("id", domainId);

  revalidatePath("/dashboard");
}

"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/serverClient";
import { addDomainToProject, verifyDomain, removeDomainFromProject } from "@/lib/vercelDomains";
import { validateCustomDomain } from "@/lib/validation";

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
  const domain = String(formData.get("domain") ?? "").trim().toLowerCase();

  const domainError = validateCustomDomain(domain);
  if (domainError) return { error: domainError };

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

export async function checkDomainVerification(domainId: string, domain: string) {
  const { supabase } = await requireUser();

  const result = await verifyDomain(domain);

  await supabase
    .from("domains")
    .update({
      verification_status: result.verified ? "verified" : "pending",
      dns_instructions: { verification: result.verificationRecords, verified: result.verified },
      updated_at: new Date().toISOString(),
    })
    .eq("id", domainId);

  if (result.verified) {
    const { data: domainRow } = await supabase
      .from("domains")
      .select("page_id")
      .eq("id", domainId)
      .single();
    if (domainRow) {
      await supabase
        .from("pages")
        .update({ custom_domain_id: domainId })
        .eq("id", domainRow.page_id);
    }
  }

  revalidatePath("/dashboard");
  return result.verified;
}

export async function removeCustomDomain(domainId: string, domain: string, pageId: string) {
  const { supabase } = await requireUser();

  await removeDomainFromProject(domain);
  await supabase.from("pages").update({ custom_domain_id: null }).eq("id", pageId);
  await supabase.from("domains").delete().eq("id", domainId);

  revalidatePath("/dashboard");
}

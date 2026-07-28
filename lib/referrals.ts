import { createServiceRoleClient } from "@/lib/supabase/server";

/**
 * Resolves a referral code to its owning profile and stamps the new
 * signup's profiles.referred_by -- uses the service-role client because
 * this necessarily reads/writes across two different users' rows, which
 * profiles' own "owner reads/writes own row" RLS policy can't allow.
 * Silently no-ops on an unknown/self-referral code rather than blocking
 * signup -- a bad ref param should never be a hard error for the user.
 */
export async function recordReferral(
  newUserId: string,
  referralCode: string | null | undefined
): Promise<void> {
  const code = referralCode?.trim().toUpperCase();
  if (!code) return;

  const supabase = createServiceRoleClient();
  const { data: referrer } = await supabase
    .from("profiles")
    .select("id")
    .eq("referral_code", code)
    .maybeSingle();

  if (!referrer || referrer.id === newUserId) return;

  await supabase
    .from("profiles")
    .update({ referred_by: referrer.id })
    .eq("id", newUserId);
}

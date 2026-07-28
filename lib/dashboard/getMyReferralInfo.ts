import { createClient } from "@/lib/supabase/serverClient";

export interface MyReferralInfo {
  referralCode: string | null;
  pendingDiscountMonths: number;
  referredCount: number;
}

export async function getMyReferralInfo(): Promise<MyReferralInfo | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("referral_code, pending_discount_months")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) return null;

  const { count } = await supabase
    .from("referral_events")
    .select("id", { count: "exact", head: true })
    .eq("referrer_id", user.id);

  return {
    referralCode: profile.referral_code,
    pendingDiscountMonths: profile.pending_discount_months,
    referredCount: count ?? 0,
  };
}

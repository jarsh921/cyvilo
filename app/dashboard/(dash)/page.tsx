import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/serverClient";
import { getUserSafely } from "@/lib/supabase/getUserSafely";
import { getMyPage } from "@/lib/dashboard/getMyPage";
import { getMySubscription } from "@/lib/dashboard/getMySubscription";
import { getMyReferralInfo } from "@/lib/dashboard/getMyReferralInfo";
import { markUnregisteredDomains } from "@/lib/domainRegistration";
import { CreatePageForm } from "../CreatePageForm";
import { PageEditor } from "../PageEditor";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await getUserSafely(supabase);
  // A timed-out auth check bounces to /login same as "not signed in" --
  // if the session is actually still valid, signing back in resolves
  // instantly (this call is a fresh, un-hung one), which beats leaving
  // the dashboard hanging silently for 10+ seconds with no feedback.
  if (!user) redirect("/login");

  const [page, subscription, referralInfo] = await Promise.all([
    getMyPage(),
    getMySubscription(),
    getMyReferralInfo(),
  ]);

  if (!page) {
    return (
      <main
        style={{
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
        }}
      >
        <div style={{ width: "100%", maxWidth: "360px" }}>
          <p
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "0.7rem",
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: "var(--muted)",
              textAlign: "center",
            }}
          >
            Welcome
          </p>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              textTransform: "uppercase",
              fontSize: "2rem",
              textAlign: "center",
              marginTop: "0.4rem",
              marginBottom: "1.8rem",
            }}
          >
            Create your page
          </h1>
          <CreatePageForm />
        </div>
      </main>
    );
  }

  const domains = await markUnregisteredDomains(page.domains);

  return (
    <main style={{ minHeight: "100dvh", padding: "24px" }}>
      <PageEditor page={{ ...page, domains }} subscription={subscription} referralInfo={referralInfo} />
    </main>
  );
}

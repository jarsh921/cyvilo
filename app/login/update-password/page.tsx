import { redirect } from "next/navigation";
import { Header } from "@/components/marketing/Header";
import { createClient } from "@/lib/supabase/serverClient";
import { getUserSafely } from "@/lib/supabase/getUserSafely";
import { UpdatePasswordForm } from "./UpdatePasswordForm";

export default async function UpdatePasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await getUserSafely(supabase);
  // Only reachable with the temporary session /auth/callback establishes
  // from a real reset-link click -- no session here means someone landed
  // on this URL directly, not mid-reset.
  if (!user) redirect("/login");

  return (
    <div>
      <Header />
      <main
        style={{
          minHeight: "calc(100dvh - 73px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
        }}
      >
        <div style={{ width: "100%", maxWidth: "360px" }}>
          <UpdatePasswordForm />
        </div>
      </main>
    </div>
  );
}

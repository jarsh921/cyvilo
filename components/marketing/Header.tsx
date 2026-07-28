import Link from "next/link";
import { createClient } from "@/lib/supabase/serverClient";
import { getUserSafely } from "@/lib/supabase/getUserSafely";
import { SignOutButton } from "@/components/dashboard/SignOutButton";

export async function Header() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await getUserSafely(supabase);

  return (
    <header className="sitehead">
      <Link href="/" className="sitehead__logo">
        Cyvilo
      </Link>
      <nav className="sitehead__nav">
        {user ? (
          <>
            <Link href="/dashboard" className="sitehead__cta">
              Go to Dashboard
            </Link>
            <SignOutButton />
          </>
        ) : (
          <>
            <Link href="/login" className="sitehead__link">
              Sign in
            </Link>
            <Link href="/login?mode=signup" className="sitehead__cta">
              Create your page
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}

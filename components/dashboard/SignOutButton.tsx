"use client";

import { useRouter } from "next/navigation";
import { signOut } from "@/app/login/actions";

export function SignOutButton() {
  const router = useRouter();

  return (
    <button
      type="button"
      className="authform__switch"
      onClick={async () => {
        await signOut();
        router.push("/login");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}

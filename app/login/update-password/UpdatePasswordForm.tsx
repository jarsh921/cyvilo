"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { updatePassword, type AuthActionState } from "../actions";
import { PASSWORD_REQUIREMENTS_MESSAGE } from "@/lib/validation";

const initialState: AuthActionState = { error: null };

export function UpdatePasswordForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState(updatePassword, initialState);

  useEffect(() => {
    if (state.success) {
      router.push("/dashboard");
      router.refresh();
    }
  }, [state.success, router]);

  // router.push/refresh don't resolve to a visible change until the
  // dashboard's own server data is ready -- without this, the form just
  // sits there looking untouched for however long that takes (worse under
  // the known Supabase Auth latency spikes elsewhere in this app), which
  // reads as "did that even work?" rather than "hang on".
  if (state.success) {
    return (
      <div className="authform">
        <h1 className="authform__heading">Set a new password</h1>
        <p className="authform__hint" style={{ textAlign: "center" }}>
          Password updated — taking you to your dashboard…
        </p>
      </div>
    );
  }

  return (
    <form className="authform" action={action}>
      <h1 className="authform__heading">Set a new password</h1>
      <label className="authform__label" htmlFor="password">
        New password
      </label>
      <input
        className="authform__input"
        id="password"
        name="password"
        type="password"
        required
        minLength={8}
        autoComplete="new-password"
        pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}"
        title={PASSWORD_REQUIREMENTS_MESSAGE}
      />
      <p className="authform__hint" style={{ marginTop: 4 }}>
        {PASSWORD_REQUIREMENTS_MESSAGE}
      </p>
      {state.error ? <p className="authform__error">{state.error}</p> : null}
      <button className="authform__submit" type="submit" disabled={pending}>
        {pending ? "…" : "Update password"}
      </button>
    </form>
  );
}

"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  signIn,
  signUp,
  sendMagicLink,
  requestPasswordReset,
  type AuthActionState,
} from "./actions";
import { PASSWORD_REQUIREMENTS_MESSAGE } from "@/lib/validation";

const initialState: AuthActionState = { error: null };

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"password" | "magic" | "reset">("password");
  const [resetState, resetAction, resetPending] = useActionState(
    requestPasswordReset,
    initialState
  );
  const [isSignUp, setIsSignUp] = useState(
    () => searchParams.get("mode") === "signup"
  );
  const referralCode = searchParams.get("ref");
  const [signInState, signInAction, signInPending] = useActionState(
    signIn,
    initialState
  );
  const [signUpState, signUpAction, signUpPending] = useActionState(
    signUp,
    initialState
  );

  useEffect(() => {
    if (signInState.success || signUpState.success) {
      router.push("/dashboard");
      router.refresh();
    }
  }, [signInState.success, signUpState.success, router]);
  const [magicState, magicAction, magicPending] = useActionState(
    sendMagicLink,
    initialState
  );
  const [magicSent, setMagicSent] = useState(false);

  const heading =
    mode === "reset" ? "Reset password" : mode === "magic" ? "Sign in" : isSignUp ? "Sign up" : "Sign in";

  if (mode === "reset") {
    return (
      <form className="authform" action={resetAction}>
        <h1 className="authform__heading">{heading}</h1>
        <label className="authform__label" htmlFor="email">
          Email
        </label>
        <input
          className="authform__input"
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
        />
        {resetState.error ? (
          <p className="authform__error">{resetState.error}</p>
        ) : null}
        {resetState.success ? (
          <p className="authform__hint">
            If an account exists for that email, we&apos;ve sent a link to
            reset your password.
          </p>
        ) : null}
        <button className="authform__submit" type="submit" disabled={resetPending}>
          {resetPending ? "Sending…" : "Send reset link"}
        </button>
        <button
          className="authform__switch"
          type="button"
          onClick={() => setMode("password")}
        >
          Back to sign in
        </button>
      </form>
    );
  }

  if (mode === "magic") {
    return (
      <form
        className="authform"
        action={async (formData: FormData) => {
          await magicAction(formData);
          setMagicSent(true);
        }}
      >
        <h1 className="authform__heading">{heading}</h1>
        <label className="authform__label" htmlFor="email">
          Email
        </label>
        <input
          className="authform__input"
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
        />
        {magicState.error ? (
          <p className="authform__error">{magicState.error}</p>
        ) : null}
        {magicSent && !magicState.error ? (
          <p className="authform__hint">
            Check your email for a sign-in link.
          </p>
        ) : null}
        <button className="authform__submit" type="submit" disabled={magicPending}>
          {magicPending ? "Sending…" : "Send magic link"}
        </button>
        <button
          className="authform__switch"
          type="button"
          onClick={() => setMode("password")}
        >
          Use a password instead
        </button>
      </form>
    );
  }

  const action = isSignUp ? signUpAction : signInAction;
  const state = isSignUp ? signUpState : signInState;
  const pending = isSignUp ? signUpPending : signInPending;

  return (
    <form className="authform" action={action}>
      <h1 className="authform__heading">{heading}</h1>
      {isSignUp && referralCode ? (
        <input type="hidden" name="ref" value={referralCode} />
      ) : null}
      {isSignUp && referralCode ? (
        <p className="authform__hint" style={{ textAlign: "center", marginTop: -6, marginBottom: 6 }}>
          Referral code applied — 50% off your first month.
        </p>
      ) : null}
      <label className="authform__label" htmlFor="email">
        Email
      </label>
      <input
        className="authform__input"
        id="email"
        name="email"
        type="email"
        required
        autoComplete="email"
      />
      <label className="authform__label" htmlFor="password">
        Password
      </label>
      <input
        className="authform__input"
        id="password"
        name="password"
        type="password"
        required
        minLength={8}
        autoComplete={isSignUp ? "new-password" : "current-password"}
        pattern={
          isSignUp ? "(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}" : undefined
        }
        title={isSignUp ? PASSWORD_REQUIREMENTS_MESSAGE : undefined}
      />
      {isSignUp ? (
        <p className="authform__hint" style={{ marginTop: 4 }}>
          {PASSWORD_REQUIREMENTS_MESSAGE}
        </p>
      ) : (
        <button
          className="authform__switch"
          type="button"
          style={{ marginTop: 4, textAlign: "left", marginLeft: 0 }}
          onClick={() => setMode("reset")}
        >
          Forgot password?
        </button>
      )}
      {state.error ? <p className="authform__error">{state.error}</p> : null}
      <button className="authform__submit" type="submit" disabled={pending}>
        {pending ? "…" : isSignUp ? "Create account" : "Sign in"}
      </button>
      <button
        className="authform__switch"
        type="button"
        onClick={() => setIsSignUp((v) => !v)}
      >
        {isSignUp ? "Have an account? Sign in" : "New here? Create an account"}
      </button>
      <button
        className="authform__switch"
        type="button"
        onClick={() => setMode("magic")}
      >
        Email me a magic link instead
      </button>
      {isSignUp ? (
        <p className="authform__hint" style={{ textAlign: "center", marginTop: 18 }}>
          By creating an account you agree to Cyvilo&apos;s{" "}
          <Link href="/terms">Terms</Link> and{" "}
          <Link href="/privacy">Privacy Policy</Link>.
        </p>
      ) : null}
    </form>
  );
}

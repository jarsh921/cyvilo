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
import { trackRedditEvent } from "@/lib/reddit/pixel";

const initialState: AuthActionState = { error: null };

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3 3l18 18M10.6 10.7a3 3 0 0 0 4.2 4.2M6.9 6.9C3.9 8.6 2 12 2 12s4 7 11 7c1.9 0 3.6-.5 5.1-1.2M17.3 17.3C19.7 15.7 21 13 21 13s-4-7-11-7c-.6 0-1.2.05-1.8.15"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PasswordField({
  id,
  name,
  value,
  onChange,
  autoComplete,
  pattern,
  title,
}: {
  id: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  pattern?: string;
  title?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="authform__passwordwrap">
      <input
        className="authform__input"
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        required
        minLength={8}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        pattern={pattern}
        title={title}
      />
      <button
        type="button"
        className="authform__eyetoggle"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
      >
        <EyeIcon open={visible} />
      </button>
    </div>
  );
}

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
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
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
    if (signUpState.success) {
      trackRedditEvent("SignUp", { conversionId: signUpState.redditConversionId });
    }
    if (signInState.success || signUpState.success) {
      router.push("/dashboard");
      router.refresh();
    }
  }, [signInState.success, signUpState.success, signUpState.redditConversionId, router]);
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
  const passwordsMismatch =
    isSignUp && confirmPassword.length > 0 && password !== confirmPassword;

  return (
    <form
      className="authform"
      action={async (formData: FormData) => {
        if (passwordsMismatch) return;
        await action(formData);
      }}
    >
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
      <PasswordField
        id="password"
        name="password"
        value={password}
        onChange={setPassword}
        autoComplete={isSignUp ? "new-password" : "current-password"}
        pattern={
          isSignUp ? "(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}" : undefined
        }
        title={isSignUp ? PASSWORD_REQUIREMENTS_MESSAGE : undefined}
      />
      {isSignUp ? (
        <>
          <label className="authform__label" htmlFor="confirm_password">
            Confirm password
          </label>
          <PasswordField
            id="confirm_password"
            name="confirm_password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
          />
          {passwordsMismatch ? (
            <p className="authform__error">Passwords do not match.</p>
          ) : null}
        </>
      ) : null}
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
      <button
        className="authform__submit"
        type="submit"
        disabled={pending || passwordsMismatch}
      >
        {pending ? "…" : isSignUp ? "Create account" : "Sign in"}
      </button>
      <button
        className="authform__switch"
        type="button"
        onClick={() => {
          setIsSignUp((v) => !v);
          setPassword("");
          setConfirmPassword("");
        }}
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

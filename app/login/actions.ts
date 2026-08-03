"use server";

import { after } from "next/server";
import { createClient } from "@/lib/supabase/serverClient";
import { isValidEmail, validatePassword } from "@/lib/validation";
import { recordReferral } from "@/lib/referrals";
import { sendRedditConversionEvent } from "@/lib/reddit/conversionsApi";

export type AuthActionState = {
  error: string | null;
  success?: boolean;
  // Only set on a successful signUp -- the client fires the matching
  // Reddit Pixel SignUp event with this same id so it dedupes against the
  // server-side Conversions API event sent below.
  redditConversionId?: string;
};

// signIn/signUp deliberately return a success flag instead of calling
// redirect() here: a server-side redirect() from inside a Server Action
// invoked via a JS-hydrated form goes through Next's action-redirect
// protocol, which on this project was resolving against "localhost"
// instead of the actual request host (lvh.me), breaking the tenant/root
// middleware split. Client-side router.push() after a successful result
// avoids that path entirely.

export async function signIn(
  _prev: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!isValidEmail(email)) return { error: "Enter a valid email address." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };

  return { error: null, success: true };
}

export async function signUp(
  _prev: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");
  const referralCode = String(formData.get("ref") ?? "");

  if (!isValidEmail(email)) return { error: "Enter a valid email address." };
  const passwordError = validatePassword(password);
  if (passwordError) return { error: passwordError };
  // Client already blocks a mismatched submit -- this is only a backstop
  // against a submission that bypassed that check (JS disabled, direct
  // POST, etc.).
  if (password !== confirmPassword) return { error: "Passwords do not match." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
    },
  });
  if (error) {
    // A prior magic-link sign-in already creates the account, just with no
    // password set -- Supabase's own error text here doesn't say that, and
    // "already registered" reads like a dead end rather than "sign in
    // instead, or use Forgot password to add one."
    if (error.code === "email_exists" || error.code === "user_already_exists" || /already registered/i.test(error.message)) {
      return {
        error:
          "An account already exists for this email. Sign in instead -- if you've only used a magic link before, use “Forgot password?” to set one.",
      };
    }
    return { error: error.message };
  }

  if (data.user) {
    await recordReferral(data.user.id, referralCode);
  }

  // Not awaited: after() schedules this to run once the response has been
  // sent, so a slow/unreachable Reddit API never adds latency to signup --
  // and unlike a bare fire-and-forget call, Vercel keeps the function alive
  // long enough for it to actually finish instead of freezing mid-request.
  const redditConversionId = globalThis.crypto.randomUUID();
  if (data.user) {
    const userId = data.user.id;
    const userEmail = data.user.email ?? email;
    after(() =>
      sendRedditConversionEvent({
        eventType: "SignUp",
        conversionId: redditConversionId,
        email: userEmail,
        externalId: userId,
      })
    );
  }

  return { error: null, success: true, redditConversionId };
}

export async function sendMagicLink(
  _prev: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "");

  if (!isValidEmail(email)) return { error: "Enter a valid email address." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
    },
  });
  if (error) return { error: error.message };

  return { error: null };
}

// resetPasswordForEmail doesn't reveal whether the address has an account
// (Supabase returns success either way) -- always report the same
// "check your email" outcome so this can't be used to enumerate accounts.
export async function requestPasswordReset(
  _prev: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "");
  if (!isValidEmail(email)) return { error: "Enter a valid email address." };

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback?next=/login/update-password`,
  });

  return { error: null, success: true };
}

// Only works with the temporary session /auth/callback establishes after
// the recovery link's code is exchanged -- updateUser() fails on its own
// if there's no active session, which is exactly the right behavior for
// someone hitting this page without a valid reset link.
export async function updatePassword(
  _prev: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const password = String(formData.get("password") ?? "");
  const passwordError = validatePassword(password);
  if (passwordError) return { error: passwordError };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };

  return { error: null, success: true };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
}

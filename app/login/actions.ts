"use server";

import { createClient } from "@/lib/supabase/serverClient";
import { isValidEmail, validatePassword } from "@/lib/validation";
import { recordReferral } from "@/lib/referrals";

export type AuthActionState = { error: string | null; success?: boolean };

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
  const referralCode = String(formData.get("ref") ?? "");

  if (!isValidEmail(email)) return { error: "Enter a valid email address." };
  const passwordError = validatePassword(password);
  if (passwordError) return { error: passwordError };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
    },
  });
  if (error) return { error: error.message };

  if (data.user) {
    await recordReferral(data.user.id, referralCode);
  }

  return { error: null, success: true };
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

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
}

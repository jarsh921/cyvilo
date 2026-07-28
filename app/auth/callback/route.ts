import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/serverClient";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  // request.url's origin isn't trustworthy to redirect against -- same
  // issue noted on signIn/signUp in ../login/actions.ts, where it
  // resolves to "localhost" instead of the actual request host (e.g.
  // lvh.me) in this environment, sending the next redirect to a host the
  // tenant middleware doesn't recognize.
  const origin = process.env.NEXT_PUBLIC_APP_URL!;
  const code = searchParams.get("code");
  const next = searchParams.get("next");
  // Only ever follow a same-origin relative path -- next comes from a URL
  // query param, so treat it as untrusted input rather than a safe redirect
  // target.
  const destination = next && next.startsWith("/") ? next : "/dashboard";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${destination}`);
    }
  }

  return NextResponse.redirect(`${origin}/login`);
}

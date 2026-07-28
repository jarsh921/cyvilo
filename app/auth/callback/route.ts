import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/serverClient";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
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

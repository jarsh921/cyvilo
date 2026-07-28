import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { logger } from "@/lib/logger";

export const runtime = "edge";

// Public, unauthenticated endpoint -- RLS (see migration 0006) restricts
// inserts to real links on published pages, so the anon key is safe here.
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const linkId = body?.linkId;
  const pageId = body?.pageId;

  if (typeof linkId !== "string" || typeof pageId !== "string") {
    return NextResponse.json({ error: "Missing linkId/pageId." }, { status: 400 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const { error } = await supabase
    .from("link_clicks")
    .insert({ link_id: linkId, page_id: pageId });

  if (error) {
    logger.error("link_clicks insert failed", { err: error, linkId, pageId });
    return NextResponse.json({ ok: false }, { status: 200 });
  }

  return NextResponse.json({ ok: true });
}

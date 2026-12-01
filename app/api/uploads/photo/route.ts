import { after, NextRequest, NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { createClient } from "@/lib/supabase/serverClient";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { revalidateTenantPages } from "@/lib/tenant/revalidate";
import { getUserSafely } from "@/lib/supabase/getUserSafely";
import { moderateImage } from "@/lib/moderation/sightengine";
import { logModerationEvent } from "@/lib/moderation/logEvent";
import { checkModerationRateLimit } from "@/lib/moderation/rateLimit";
import { analyzePhoto } from "@/lib/photo/analysis";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  // getUser() and parsing the (already-fully-received) form body don't
  // depend on each other -- overlap them instead of waiting on auth first.
  const [
    {
      data: { user },
    },
    form,
  ] = await Promise.all([getUserSafely(supabase), request.formData()]);
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const pageId = String(form.get("page_id") ?? "");
  const width = Number(form.get("width"));
  const height = Number(form.get("height"));
  const file = form.get("file");

  if (!pageId || !(file instanceof Blob) || !width || !height) {
    return NextResponse.json({ error: "Missing upload data." }, { status: 400 });
  }

  // Ownership and rate-limit are independent reads keyed off pageId --
  // run them together rather than back-to-back.
  const [{ data: page, error: pageError }, rateLimit] = await Promise.all([
    supabase.from("pages").select("id, owner_id").eq("id", pageId).eq("owner_id", user.id).maybeSingle(),
    checkModerationRateLimit(supabase, pageId),
  ]);

  if (pageError || !page) {
    return NextResponse.json({ error: "Page not found." }, { status: 404 });
  }
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: rateLimit.reason }, { status: 429 });
  }

  const fileBuffer = Buffer.from(await file.arrayBuffer());
  // The Sightengine round trip and the local sharp/vibrant analysis don't
  // depend on each other -- only on whether we end up USING the analysis,
  // which is gated below. Overlapping them is the single biggest win here:
  // moderation is a network call, analysis is CPU-bound.
  const [moderation, analysis] = await Promise.all([
    moderateImage(file),
    analyzePhoto(fileBuffer),
  ]);

  after(() =>
    logModerationEvent(supabase, {
      pageId,
      subjectType: "photo",
      provider: moderation.decision === "skipped" ? "sightengine (not configured)" : "sightengine",
      decision: moderation.decision === "rejected" ? "rejected" : "approved",
      reason: moderation.reason,
      confidence: moderation.confidence,
      raw: moderation.raw,
    })
  );

  if (moderation.decision === "rejected") {
    return NextResponse.json({ error: moderation.reason }, { status: 422 });
  }

  // Blob storage is only ever touched after approval -- a rejected photo
  // is never persisted, even temporarily. (analysis is already computed
  // above, in parallel with moderation, so no extra wait here.)
  let blob: Awaited<ReturnType<typeof put>>;
  try {
    blob = await put(`pages/${pageId}/photo-${Date.now()}.jpg`, file, {
      access: "public",
      contentType: "image/jpeg",
    });
  } catch (err) {
    // e.g. the Blob store is suspended or the token is invalid.
    logger.error("Could not upload photo to Blob storage", {
      err: err instanceof Error ? err : undefined,
      pageId,
    });
    return NextResponse.json(
      { error: "Photo storage is temporarily unavailable. Please try again later." },
      { status: 503 }
    );
  }

  // Ownership of pageId was verified above; the database only lets signed-in
  // users read their rows, so the writes use the service-role client.
  const admin = createServiceRoleClient();
  const { data: asset, error: assetError } = await admin
    .from("assets")
    .insert({
      page_id: pageId,
      blob_url: blob.url,
      width,
      height,
      avg_luminance_lower: analysis.avgLuminanceLower,
      dominant_color: analysis.accentColor,
      moderation_status: "approved",
    })
    .select("id")
    .single();

  if (assetError || !asset) {
    // The photo already passed moderation and is sitting in Blob storage at
    // this point -- a failure here is a real data-consistency gap (an
    // orphaned blob with no DB row pointing at it), not routine.
    logger.error("Could not save photo asset row after upload", {
      err: assetError ?? undefined,
      pageId,
      blobUrl: blob.url,
    });
    return NextResponse.json({ error: "Could not save photo." }, { status: 500 });
  }

  await admin
    .from("pages")
    .update({
      photo_asset_id: asset.id,
      accent_color: analysis.accentColor,
      scrim_opacity_max: analysis.scrimOpacityMax,
      scrim_reach_pct: analysis.scrimReachPct,
      updated_at: new Date().toISOString(),
    })
    .eq("id", pageId)
    .eq("owner_id", user.id);

  revalidateTenantPages();
  return NextResponse.json({ ok: true, url: blob.url });
}

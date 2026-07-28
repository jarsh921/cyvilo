import { logger } from "@/lib/logger";

export interface ImageModerationResult {
  decision: "approved" | "rejected" | "skipped";
  reason: string | null;
  confidence: number | null;
  raw: unknown;
}

const REJECT_THRESHOLD = 0.5;

/**
 * Checks an image against Sightengine's nudity-2.1 model before it's ever
 * written to Blob storage -- nothing gets persisted, even temporarily, until
 * this returns "approved". If SIGHTENGINE_API_USER/SECRET aren't set, this
 * "skips" rather than blocking (dev-mode fallback; do not ship to
 * production without real credentials configured).
 */
export async function moderateImage(
  file: Blob
): Promise<ImageModerationResult> {
  const apiUser = process.env.SIGHTENGINE_API_USER;
  const apiSecret = process.env.SIGHTENGINE_API_SECRET;
  if (!apiUser || !apiSecret) {
    // Loud even though this is the expected dev-mode fallback -- the one
    // place this must never fire silently is production, where it'd mean
    // photos are going up completely unmoderated.
    logger.warn("Sightengine not configured -- photo moderation skipped");
    return { decision: "skipped", reason: null, confidence: null, raw: null };
  }

  const form = new FormData();
  form.append("media", file, "upload.jpg");
  form.append("models", "nudity-2.1");
  form.append("api_user", apiUser);
  form.append("api_secret", apiSecret);

  let res: Response;
  try {
    res = await fetch("https://api.sightengine.com/1.0/check.json", {
      method: "POST",
      body: form,
      // Bounds worst-case latency, same as the OpenAI text-moderation call --
      // an unusually slow provider response shouldn't be able to stall an
      // upload indefinitely. Falls back to "skipped" the same as a non-OK
      // response; there's no local blocklist equivalent for images, so this
      // accepts the same already-established risk as the "not configured"
      // dev fallback above rather than introducing a new one.
      signal: AbortSignal.timeout(8000),
    });
  } catch (err) {
    logger.warn("Sightengine request timed out or failed -- photo moderation skipped", {
      err: err instanceof Error ? err : undefined,
    });
    return { decision: "skipped", reason: null, confidence: null, raw: { status: "timeout_or_network_error" } };
  }

  if (!res.ok) {
    logger.warn("Sightengine returned a non-OK response -- photo moderation skipped", {
      status: res.status,
    });
    return {
      decision: "skipped",
      reason: null,
      confidence: null,
      raw: { status: res.status },
    };
  }

  const body = await res.json();
  const nudity = body.nudity ?? {};
  const scores: Record<string, number> = {
    "sexual activity": nudity.sexual_activity ?? 0,
    "sexual display": nudity.sexual_display ?? 0,
    erotica: nudity.erotica ?? 0,
  };

  const [worstLabel, worstScore] = Object.entries(scores).reduce((a, b) =>
    b[1] > a[1] ? b : a
  );

  if (worstScore > REJECT_THRESHOLD) {
    return {
      decision: "rejected",
      reason: `Photo appears to contain explicit content (${worstLabel}) and can't be used -- your public page photo must stay SFW.`,
      confidence: worstScore,
      raw: body,
    };
  }

  return { decision: "approved", reason: null, confidence: worstScore, raw: body };
}

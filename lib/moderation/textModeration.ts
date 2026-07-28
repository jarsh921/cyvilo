import { logger } from "@/lib/logger";

export interface TextModerationResult {
  decision: "approved" | "rejected" | "skipped";
  reason: string | null;
  raw: unknown;
}

/**
 * Nuance layer on top of the blocklist (lib/moderation/blocklist.ts), which
 * already catches exact-term hits for free. This calls OpenAI's moderation
 * endpoint for things a keyword list can't catch (harassment, coded language,
 * etc). If OPENAI_API_KEY isn't set, this is a no-op that "skips" rather than
 * blocking -- the blocklist still runs regardless.
 */
export async function moderateTextNuance(
  text: string
): Promise<TextModerationResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    // Lower urgency than the equivalent Sightengine case -- the blocklist
    // still runs regardless -- but still worth knowing if this fires in
    // production, since it means only the blocklist's nuance-free coverage
    // is active.
    logger.warn("OpenAI moderation not configured -- nuance text check skipped");
    return { decision: "skipped", reason: null, raw: null };
  }

  let res: Response;
  try {
    res = await fetch("https://api.openai.com/v1/moderations", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model: "omni-moderation-latest", input: text }),
      // Bounds worst-case latency -- an unusually slow provider response
      // shouldn't be able to stall a save indefinitely. Same fail-open
      // behavior as a non-OK response: the blocklist already ran.
      signal: AbortSignal.timeout(4000),
    });
  } catch (err) {
    logger.warn("OpenAI moderation request timed out or failed -- nuance text check skipped", {
      err: err instanceof Error ? err : undefined,
    });
    return { decision: "skipped", reason: null, raw: { status: "timeout_or_network_error" } };
  }

  if (!res.ok) {
    // Fail open on provider errors -- the blocklist already ran, and a down
    // moderation API shouldn't block a creator from saving a text edit.
    logger.warn("OpenAI moderation returned a non-OK response -- nuance text check skipped", {
      status: res.status,
    });
    return { decision: "skipped", reason: null, raw: { status: res.status } };
  }

  const body = await res.json();
  const result = body.results?.[0];
  if (!result?.flagged) {
    return { decision: "approved", reason: null, raw: body };
  }

  const categories = Object.entries(result.categories ?? {})
    .filter(([, flagged]) => flagged)
    .map(([name]) => name)
    .join(", ");

  return {
    decision: "rejected",
    reason: `Flagged for: ${categories || "policy violation"}.`,
    raw: body,
  };
}

// Server-only -- sends conversion events to Reddit's Conversions API
// (server-to-server, ad-blocker resistant, works even if the client pixel
// never fires). Never import this from client components.
import { createHash } from "crypto";
import { logger } from "@/lib/logger";

const PIXEL_ID = process.env.NEXT_PUBLIC_REDDIT_PIXEL_ID;
const CAPI_TOKEN = process.env.REDDIT_CONVERSIONS_API_TOKEN;

// Reddit accepts pre-hashed identifiers; hashing ourselves (rather than
// relying on the API to hash raw values) avoids ambiguity about whether a
// given field is expected in cleartext or hashed form.
function sha256Hex(value: string): string {
  return createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}

type SendRedditConversionEventInput = {
  eventType: "SignUp" | "Purchase";
  // Must match the conversionId passed to trackRedditEvent() client-side
  // for the same logical event -- this is what lets Reddit deduplicate the
  // pixel and CAPI copies of one event instead of double-counting it.
  conversionId: string;
  email?: string;
  // A stable per-user identifier (e.g. the Supabase user id), hashed
  // before sending -- improves match quality without exposing raw IDs.
  externalId?: string;
  value?: number;
  currency?: string;
};

export async function sendRedditConversionEvent(input: SendRedditConversionEventInput) {
  if (!PIXEL_ID || !CAPI_TOKEN) {
    logger.warn("Reddit Conversions API not configured, skipping event", {
      eventType: input.eventType,
    });
    return;
  }

  const user: Record<string, string> = {};
  if (input.email) user.email = sha256Hex(input.email);
  if (input.externalId) user.external_id = sha256Hex(input.externalId);

  const metadata: Record<string, unknown> = { conversion_id: input.conversionId };
  if (input.currency) metadata.currency = input.currency.toUpperCase();
  if (typeof input.value === "number") metadata.value = input.value;

  try {
    const res = await fetch(
      `https://ads-api.reddit.com/api/v3/pixels/${PIXEL_ID}/conversion_events`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${CAPI_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          data: {
            events: [
              {
                event_at: Date.now(),
                action_source: "WEBSITE",
                type: { tracking_type: input.eventType },
                user,
                metadata,
              },
            ],
          },
        }),
      }
    );

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      logger.error("Reddit Conversions API request failed", {
        status: res.status,
        body,
        eventType: input.eventType,
      });
    }
  } catch (err) {
    logger.error("Reddit Conversions API request threw", {
      err: err instanceof Error ? err : undefined,
      eventType: input.eventType,
    });
  }
}

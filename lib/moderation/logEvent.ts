import type { SupabaseClient } from "@supabase/supabase-js";
import { logger } from "@/lib/logger";

export interface ModerationEventInput {
  pageId: string;
  subjectType: "photo" | "display_name" | "tagline" | "specialty" | "link_label";
  subjectId?: string | null;
  provider: string;
  decision: "approved" | "rejected";
  reason?: string | null;
  confidence?: number | null;
  raw?: unknown;
}

export async function logModerationEvent(
  supabase: SupabaseClient,
  event: ModerationEventInput
) {
  const { error } = await supabase.from("moderation_events").insert({
    page_id: event.pageId,
    subject_type: event.subjectType,
    subject_id: event.subjectId ?? null,
    provider: event.provider,
    decision: event.decision,
    reason: event.reason ?? null,
    confidence: event.confidence ?? null,
    raw_response: event.raw ?? null,
  });

  if (error) {
    logger.error("Failed to log moderation event", { err: error, event });
  }
}

import type { SupabaseClient } from "@supabase/supabase-js";
import { after } from "next/server";
import { checkBlocklist } from "./blocklist";
import { moderateTextNuance } from "./textModeration";
import { logModerationEvent, type ModerationEventInput } from "./logEvent";

export interface TextModerationOutcome {
  approved: boolean;
  reason: string | null;
}

/**
 * Runs the blocklist first (instant, free), then the nuance API on top.
 * Logs exactly one moderation_events row per call, regardless of outcome,
 * so there's a full audit trail even for approvals. The log write itself
 * runs via after() -- after the decision is returned to the caller, not
 * before -- since the caller only needs pass/fail, not confirmation the
 * audit row landed; after() still guarantees it completes rather than
 * racing the serverless function tearing down.
 */
export async function moderateAndLogText(
  supabase: SupabaseClient,
  text: string,
  subject: Pick<ModerationEventInput, "pageId" | "subjectType" | "subjectId">
): Promise<TextModerationOutcome> {
  const blocklistResult = checkBlocklist(text);
  if (blocklistResult.decision === "rejected") {
    after(() =>
      logModerationEvent(supabase, {
        ...subject,
        provider: "keyword_blocklist",
        decision: "rejected",
        reason: blocklistResult.reason,
      })
    );
    return { approved: false, reason: blocklistResult.reason };
  }

  const nuance = await moderateTextNuance(text);
  if (nuance.decision === "rejected") {
    after(() =>
      logModerationEvent(supabase, {
        ...subject,
        provider: "openai_moderation",
        decision: "rejected",
        reason: nuance.reason,
        raw: nuance.raw,
      })
    );
    return { approved: false, reason: nuance.reason };
  }

  after(() =>
    logModerationEvent(supabase, {
      ...subject,
      provider: nuance.decision === "skipped" ? "keyword_blocklist" : "openai_moderation",
      decision: "approved",
      raw: nuance.raw,
    })
  );
  return { approved: true, reason: null };
}

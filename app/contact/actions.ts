"use server";

import { headers } from "next/headers";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { sendContactMessage, type EmailAttachment } from "@/lib/email/resend";
import { checkContactRateLimit } from "@/lib/contact/rateLimit";
import { isValidEmail, CONTACT_SUBJECT_MAX_LENGTH, CONTACT_MESSAGE_MAX_LENGTH } from "@/lib/validation";
import { logger } from "@/lib/logger";

export type ContactActionState = { error: string | null; success?: boolean };

const MAX_ATTACHMENTS = 3;
const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5MB per file
const MAX_TOTAL_ATTACHMENT_BYTES = 12 * 1024 * 1024; // 12MB total

// Blocks obviously executable/script attachments rather than narrowly
// allowlisting -- bug reports come in all kinds of legitimate shapes
// (screenshots, screen recordings, .har files, logs, zips), so this is a
// safety floor, not a content filter.
const BLOCKED_EXTENSIONS = new Set([
  "exe", "dll", "bat", "cmd", "com", "scr", "msi", "msp", "js", "jse",
  "vbs", "vbe", "wsf", "wsh", "ps1", "sh", "app", "jar", "apk",
]);

function extensionOf(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot === -1 ? "" : filename.slice(dot + 1).toLowerCase();
}

export async function submitContactMessage(
  _prev: ContactActionState,
  formData: FormData
): Promise<ContactActionState> {
  const fromEmail = String(formData.get("email") ?? "").trim();
  const subject = String(formData.get("subject") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const files = formData.getAll("attachments").filter((f): f is File => f instanceof File && f.size > 0);

  if (!isValidEmail(fromEmail)) return { error: "Enter a valid email address." };
  if (!subject) return { error: "Enter a subject." };
  if (subject.length > CONTACT_SUBJECT_MAX_LENGTH) {
    return { error: `Subject must be ${CONTACT_SUBJECT_MAX_LENGTH} characters or fewer.` };
  }
  if (!message) return { error: "Enter a message." };
  if (message.length > CONTACT_MESSAGE_MAX_LENGTH) {
    return { error: `Message must be ${CONTACT_MESSAGE_MAX_LENGTH} characters or fewer.` };
  }
  if (files.length > MAX_ATTACHMENTS) {
    return { error: `Attach at most ${MAX_ATTACHMENTS} files.` };
  }

  let totalBytes = 0;
  for (const file of files) {
    if (file.size > MAX_ATTACHMENT_BYTES) {
      return { error: `"${file.name}" is too large (5MB max per file).` };
    }
    if (BLOCKED_EXTENSIONS.has(extensionOf(file.name))) {
      return { error: `"${file.name}" is not an allowed file type.` };
    }
    totalBytes += file.size;
  }
  if (totalBytes > MAX_TOTAL_ATTACHMENT_BYTES) {
    return { error: "Attachments are too large (12MB total max)." };
  }

  const headerList = await headers();
  const ip = headerList.get("x-forwarded-for")?.split(",")[0]?.trim() || headerList.get("x-real-ip") || "unknown";

  const supabase = createServiceRoleClient();

  const rateLimit = await checkContactRateLimit(supabase, ip);
  if (!rateLimit.allowed) {
    return { error: rateLimit.reason };
  }

  const attachments: EmailAttachment[] = await Promise.all(
    files.map(async (file) => ({
      filename: file.name,
      content: Buffer.from(await file.arrayBuffer()),
    }))
  );

  const result = await sendContactMessage({ fromEmail, subject, message, attachments });

  const { error: insertError } = await supabase.from("contact_messages").insert({
    ip,
    from_email: fromEmail,
    subject,
    message,
    attachment_count: attachments.length,
    email_status: result.status,
    email_error: result.status === "failed" ? result.error : null,
  });
  if (insertError) {
    logger.error("Failed to persist contact message", { err: insertError, subject });
  }

  if (result.status === "failed") {
    return { error: "Something went wrong sending your message. Please try again or email support@cyvilo.com directly." };
  }
  if (result.status === "not_configured") {
    return { error: "Contact form isn't accepting messages right now. Please email support@cyvilo.com directly." };
  }

  return { error: null, success: true };
}

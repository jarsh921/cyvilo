import { Resend } from "resend";
import { logger } from "@/lib/logger";

const SUPPORT_EMAIL = "support@cyvilo.com";
// Needs a domain verified in the Resend dashboard (DNS records added for
// cyvilo.com) before sends will actually succeed -- until then Resend
// rejects the send and sendContactMessage surfaces that as email_status
// "failed", not a crash.
const FROM_ADDRESS = "Cyvilo Contact Form <contact@cyvilo.com>";

let client: Resend | null = null;
function getClient(): Resend | null {
  if (!process.env.RESEND_API_KEY) return null;
  if (!client) client = new Resend(process.env.RESEND_API_KEY);
  return client;
}

export interface EmailAttachment {
  filename: string;
  content: Buffer;
}

export type SendResult =
  | { status: "sent" }
  | { status: "failed"; error: string }
  | { status: "not_configured" };

export async function sendContactMessage(params: {
  fromEmail: string;
  subject: string;
  message: string;
  attachments: EmailAttachment[];
}): Promise<SendResult> {
  const resend = getClient();
  if (!resend) {
    logger.warn("RESEND_API_KEY not set -- contact message not emailed", {
      subject: params.subject,
    });
    return { status: "not_configured" };
  }

  const { error } = await resend.emails.send({
    from: FROM_ADDRESS,
    to: SUPPORT_EMAIL,
    replyTo: params.fromEmail,
    subject: `[Contact] ${params.subject}`,
    text: `From: ${params.fromEmail}\n\n${params.message}`,
    attachments: params.attachments.map((a) => ({
      filename: a.filename,
      content: a.content,
    })),
  });

  if (error) {
    logger.error("Failed to send contact message via Resend", {
      err: new Error(error.message),
      subject: params.subject,
    });
    return { status: "failed", error: error.message };
  }
  return { status: "sent" };
}

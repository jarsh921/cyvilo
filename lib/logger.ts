// No Node-only APIs (fs, process.stdout, etc.) -- middleware.ts runs on
// the Edge runtime and needs to use this too. Structured JSON so Vercel's
// log viewer (and any log drain pointed at it later) can filter/search by
// field instead of grepping free-text strings.
import * as Sentry from "@sentry/nextjs";

type LogContext = Record<string, unknown>;

// Error's message/stack/name are non-enumerable own properties -- a bare
// JSON.stringify(someError) serializes to "{}", silently dropping the one
// thing worth logging it for. Only needs to touch `err` specifically
// (the one context field this module ever puts an Error into); anything
// else in context is already plain, JSON-serializable data.
function serializeContext(context: LogContext): LogContext {
  if (!(context.err instanceof Error)) return context;
  const { name, message, stack } = context.err;
  return { ...context, err: { name, message, stack } };
}

function write(level: "info" | "warn" | "error", message: string, context?: LogContext) {
  const entry = {
    level,
    message,
    time: new Date().toISOString(),
    ...(context ? { context: serializeContext(context) } : {}),
  };
  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  info: (message: string, context?: LogContext) => write("info", message, context),
  warn: (message: string, context?: LogContext) => write("warn", message, context),
  // Pass the actual Error object (as `err` in context) when there is one --
  // that's what gets forwarded to Sentry with a real stack trace. Without
  // one, this still shows up in Sentry as a message-level event, just with
  // less to debug from.
  error: (message: string, context?: LogContext) => {
    write("error", message, context);
    const err = context?.err;
    if (err instanceof Error) {
      Sentry.captureException(err, { extra: { message, ...context } });
    } else {
      Sentry.captureMessage(message, { level: "error", extra: context });
    }
  },
};

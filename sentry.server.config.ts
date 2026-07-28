import * as Sentry from "@sentry/nextjs";

// SENTRY_DSN unset is a valid, intentional state (no Sentry account
// configured yet) -- the SDK just no-ops rather than throwing.
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  tracesSampleRate: 0.1,
  // This app already does its own moderation/blocklist checks server-side --
  // no need to also send full request bodies to Sentry, which could include
  // an unmoderated draft of a creator's page text before a save is
  // rejected.
  sendDefaultPii: false,
});

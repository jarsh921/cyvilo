import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  // Lets the dev server accept requests (and HMR) from wildcard tenant
  // subdomains during local development, e.g. mackntease.lvh.me:3100.
  allowedDevOrigins: ["lvh.me", "*.lvh.me"],
};

export default withSentryConfig(nextConfig, {
  // Source map upload needs SENTRY_ORG/SENTRY_PROJECT/SENTRY_AUTH_TOKEN,
  // none of which exist yet -- silent:true keeps the build quiet about
  // that instead of warning on every build until they're set.
  silent: true,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
});

import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  // Lets the dev server accept requests (and HMR) from wildcard tenant
  // subdomains during local development, e.g. mackntease.lvh.me:3100.
  allowedDevOrigins: ["lvh.me", "*.lvh.me"],
  // Hero photos live in Vercel Blob; next/image only proxies hosts listed here.
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
};

export default withSentryConfig(nextConfig, {
  // SENTRY_ORG/SENTRY_PROJECT/SENTRY_AUTH_TOKEN are configured now --
  // verified locally (debug:true) that source map upload actually succeeds
  // against them ("Successfully uploaded source maps to Sentry", with real
  // chunk-upload/assemble round trips). silent:true just keeps normal
  // build output quiet; it doesn't affect whether the upload itself runs.
  silent: true,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
});

import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  // Lets the dev server accept requests (and HMR) from wildcard tenant
  // subdomains during local development, e.g. mackntease.lvh.me:3100.
  allowedDevOrigins: ["lvh.me", "*.lvh.me"],
  // sharp loads its libvips shared library via dlopen, which file tracing
  // can't see -- fresh Vercel builds shipped the binding without it
  // ("libvips-cpp.so.8.18.3: cannot open shared object file"). Pin the
  // linux-x64 runtime files into the upload route's bundle explicitly.
  outputFileTracingIncludes: {
    "/api/uploads/photo": [
      "node_modules/sharp/**/*",
      "node_modules/@img/sharp-linux-x64/**/*",
      "node_modules/@img/sharp-libvips-linux-x64/**/*",
    ],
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

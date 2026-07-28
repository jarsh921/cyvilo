import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets the dev server accept requests (and HMR) from wildcard tenant
  // subdomains during local development, e.g. mackntease.lvh.me:3100.
  allowedDevOrigins: ["lvh.me", "*.lvh.me"],
};

export default nextConfig;

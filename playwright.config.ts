import { defineConfig } from "@playwright/test";
import { readFileSync } from "fs";

// Playwright's test runner doesn't auto-load .env.local the way Next.js's
// own dev server does -- tests/e2e/helpers.ts needs
// NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY for its service-role
// client (seeding subscriptions/photos, cleanup, etc.).
try {
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match) process.env[match[1]] ??= match[2].replace(/^"(.*)"$/, "$1");
  }
} catch {
  // .env.local not present -- fine in CI, where these come from real
  // environment variables instead.
}

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  // These tests share one browser (see tests/e2e/fixtures.ts, connects
  // over CDP rather than launching its own) and hit a shared dev Supabase
  // project -- running fully parallel invites resource contention and
  // flaky cross-test interference, so keep it sequential.
  fullyParallel: false,
  workers: 1,
  // Tests hit real Supabase Auth and (when configured) real OpenAI
  // moderation -- both have documented multi-second latency spikes (see
  // lib/supabase/getUserSafely.ts's comment history). A single retry
  // absorbs a transient spike without masking a genuinely broken test,
  // which would fail the same way twice.
  retries: 2,
  reporter: "list",
  use: {
    baseURL: "http://lvh.me:3100",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run dev -- -p 3100",
    url: "http://lvh.me:3100",
    reuseExistingServer: true,
    timeout: 60_000,
  },
});

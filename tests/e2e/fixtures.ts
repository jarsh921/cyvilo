import { test as base, chromium } from "@playwright/test";

// Connects to an already-running Chrome instance over CDP instead of
// launching Playwright's own bundled browser -- matches how every manual
// verification this whole project has been done. Override
// PLAYWRIGHT_CDP_ENDPOINT if that instance isn't on the default port.
const CDP_ENDPOINT = process.env.PLAYWRIGHT_CDP_ENDPOINT ?? "http://localhost:9333";

export const test = base.extend({
  browser: [
    async ({}, use) => {
      const browser = await chromium.connectOverCDP(CDP_ENDPOINT);
      await use(browser);
      // Deliberately not closing -- this browser is owned by the dev
      // environment, not by this test run.
    },
    { scope: "worker" },
  ],
});

export { expect } from "@playwright/test";

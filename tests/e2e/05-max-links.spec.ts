import { test, expect } from "./fixtures";
import { testEmail, testSlug, signUp, createPage, addLink, cleanupUser } from "./helpers";

test.describe("max links per page", () => {
  test.describe.configure({ retries: 4 });

  const email = testEmail("maxlinks");
  const slug = testSlug("maxlinks");

  test.afterAll(async () => {
    await cleanupUser(email);
  });

  test("the add-link form hides behind a limit message once 10 links exist", async ({ browser }) => {
    // 10 sequential real round trips (auth check + moderation + DB write
    // each) -- the slowest test in the suite by design, not by accident.
    // Generous on purpose: this test is about correctness at the limit,
    // not speed.
    //
    // This is also the test most likely to catch an intermittent TCP
    // connect-timeout to Supabase's Cloudflare edge (confirmed via server
    // logs: "fetch failed" / ConnectTimeoutError to one of the project's
    // own resolved IPs, capped at undici's 10s connect timeout) -- a
    // network-path characteristic of the current environment, not an app
    // bug. It surfaces here first because this test bursts more real
    // round trips into a shorter window than any other spec (10 adds x 2
    // real calls each, auth check + moderation, well under 2 minutes).
    // `retries` is bumped higher than the suite default specifically for
    // this file, and the inter-add pause is wider, to spread that burst
    // out; a true regression still fails the same way every time.
    test.setTimeout(180_000);
    const page = await (await browser.newContext()).newPage();
    await signUp(page, email, "GoodPass1!");
    await createPage(page, slug, "Max Links Test");

    for (let i = 0; i < 10; i++) {
      await addLink(page, `Link${i}`, `https://example.com/${i}`);
      // A real person doesn't fire 10 adds back to back with zero pause --
      // this also avoids bursting Supabase/moderation-API rate limits that
      // a tight loop of real network calls can trip under sustained test
      // load, independent of anything actually being wrong.
      await page.waitForTimeout(1500);
    }

    expect(await page.locator(".linkseditor__row").count()).toBe(10);
    expect(await page.locator("form.linkseditor__form").count()).toBe(0);
    await expect(page.locator("text=/reached the 10-link limit/i")).toBeVisible();
  });
});

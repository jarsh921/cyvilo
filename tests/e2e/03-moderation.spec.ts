import { test, expect } from "./fixtures";
import { testEmail, testSlug, signUp, createPage, cleanupUser } from "./helpers";

test.describe("moderation blocklist", () => {
  const email = testEmail("moderation");
  const slug = testSlug("moderation");

  test.afterAll(async () => {
    await cleanupUser(email);
  });

  test("a display name containing a blocked term is rejected with a specific reason, and never saved", async ({
    browser,
  }) => {
    const page = await (await browser.newContext()).newPage();
    await signUp(page, email, "GoodPass1!");
    await createPage(page, slug, "Moderation Test");

    await page.fill("#display_name", "Follow me on OnlyFans");
    // Autosave debounces ~900ms then submits -- wait for the resulting
    // error to actually render.
    await page.waitForSelector(".authform__error", { timeout: 5_000 });
    const error = await page.locator(".authform__error").textContent();
    expect(error).toContain("onlyfans");

    // Confirm it was never persisted -- reload and check the real value.
    await page.reload({ waitUntil: "load" });
    const value = await page.locator("#display_name").inputValue();
    expect(value).toBe("Moderation Test");
  });

  test("a link label containing a blocked term is rejected", async ({ browser }) => {
    const page2Email = testEmail("moderation-link");
    const page2Slug = testSlug("modlink");
    const page = await (await browser.newContext()).newPage();
    await signUp(page, page2Email, "GoodPass1!");
    await createPage(page, page2Slug, "Moderation Link Test");

    await page.fill('input[name="label"]', "Check my OnlyFans");
    await page.fill('input[name="url"]', "https://example.com/x");
    await page.click('button[type="submit"]:has-text("Add link")');
    await page.waitForSelector(".authform__error", { timeout: 10_000 });
    const error = await page.locator(".authform__error").textContent();
    expect(error?.toLowerCase()).toContain("onlyfans");

    const rowCount = await page.locator(".linkseditor__row").count();
    expect(rowCount).toBe(0);

    await cleanupUser(page2Email);
  });
});

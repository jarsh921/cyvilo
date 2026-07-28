import { test, expect } from "./fixtures";
import { testEmail, testSlug, signUp, cleanupUser } from "./helpers";

test.describe("slug validation", () => {
  const email = testEmail("slugval");

  test.afterAll(async () => {
    await cleanupUser(email);
  });

  test("vulgar, reserved, and (eventually) valid slugs are handled correctly on the create-page form", async ({
    browser,
  }) => {
    test.setTimeout(90_000);
    const page = await (await browser.newContext()).newPage();
    await signUp(page, email, "GoodPass1!");
    await page.waitForSelector("#slug");

    // --- Vulgar term rejected ---
    await page.fill("#slug", "fuck-this-page");
    await page.fill("#display_name", "Slug Test");
    await page.click('button:has-text("Create my page")');
    await page.waitForSelector(".authform__error", { timeout: 5_000 });
    expect(await page.locator(".authform__error").textContent()).toMatch(/isn't allowed/i);

    // --- Reserved word rejected ---
    await page.fill("#slug", "admin");
    await page.fill("#display_name", "Slug Test");
    await page.click('button:has-text("Create my page")');
    await page.waitForSelector("text=/reserved/i", { timeout: 5_000 });

    // --- Valid slug succeeds ---
    const slug = testSlug("slugval");
    await page.fill("#slug", slug);
    await page.fill("#display_name", "Slug Test");
    await page.click('button:has-text("Create my page")');
    await page.waitForSelector(".dash__title", { timeout: 15_000 });
  });

  test("a slug that's already taken by another page is rejected with a friendly error", async ({
    browser,
  }) => {
    const firstEmail = testEmail("slugdupe-first");
    const secondEmail = testEmail("slugdupe-second");
    const takenSlug = testSlug("taken");

    const firstPage = await (await browser.newContext()).newPage();
    await signUp(firstPage, firstEmail, "GoodPass1!");
    await firstPage.waitForSelector("#slug");
    await firstPage.fill("#slug", takenSlug);
    await firstPage.fill("#display_name", "First Owner");
    await firstPage.click('button:has-text("Create my page")');
    await firstPage.waitForSelector(".dash__title", { timeout: 15_000 });

    const secondPage = await (await browser.newContext()).newPage();
    await signUp(secondPage, secondEmail, "GoodPass1!");
    await secondPage.waitForSelector("#slug");
    await secondPage.fill("#slug", takenSlug);
    await secondPage.fill("#display_name", "Second Owner");
    await secondPage.click('button:has-text("Create my page")');
    await secondPage.waitForSelector(".authform__error", { timeout: 10_000 });
    expect(await secondPage.locator(".authform__error").textContent()).toMatch(/already taken/i);

    await cleanupUser(firstEmail);
    await cleanupUser(secondEmail);
  });
});

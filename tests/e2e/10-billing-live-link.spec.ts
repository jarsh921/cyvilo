import { test, expect } from "./fixtures";
import {
  testEmail,
  testSlug,
  signUp,
  createPage,
  getUserIdByEmail,
  getPageIdByOwner,
  seedActiveSubscription,
  seedFakePhoto,
  cleanupUser,
  serviceRoleClient,
} from "./helpers";

test.describe("billing: Standard / Live box", () => {
  const email = testEmail("billinglive");
  const slug = testSlug("billinglive");
  const domain = `e2e-billing-${Date.now()}.com`;

  test.afterAll(async () => {
    await cleanupUser(email);
  });

  test("shows a copy-able live link before the unpublish button, subdomain by default and the verified custom domain once one exists", async ({
    browser,
  }) => {
    const page = await (await browser.newContext()).newPage();
    await signUp(page, email, "GoodPass1!");
    await createPage(page, slug, "Billing Live Test");

    const ownerId = await getUserIdByEmail(email);
    const pageId = await getPageIdByOwner(ownerId);
    await seedActiveSubscription(ownerId);
    await seedFakePhoto(pageId);
    await page.reload({ waitUntil: "load" });

    const publishBtn = page.locator('button:has-text("Publish")');
    await publishBtn.waitFor({ timeout: 15_000 });
    await publishBtn.click();
    await page.waitForFunction(() => document.querySelector(".domainrow__status--ok"), {
      timeout: 15_000,
    });

    const liveLinkInput = page.locator(".livelink__url");
    await expect(liveLinkInput).toBeVisible();
    const initialUrl = await liveLinkInput.inputValue();
    expect(initialUrl).toContain(slug);
    expect(initialUrl).toContain("lvh.me");

    // Positioned before the Unpublish button.
    const billingBox = page.locator(".domainrow", { hasText: "Standard" });
    const htmlOrder = await billingBox.evaluate((el) => el.innerHTML);
    expect(htmlOrder.indexOf("livelink")).toBeLessThan(htmlOrder.indexOf(">Unpublish<"));

    // Copy button works (falls back to execCommand on this non-HTTPS host).
    await page.locator(".livelink__copy").click();
    await expect(page.locator(".livelink__copy")).toHaveText("Copied");

    // Once a custom domain is verified, the live link prefers it.
    const admin = serviceRoleClient();
    await admin.from("domains").insert({ page_id: pageId, domain, verification_status: "verified" });
    await page.reload({ waitUntil: "load" });
    await expect(page.locator(".livelink__url")).toHaveValue(`https://${domain}`);
  });
});

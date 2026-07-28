import { test, expect } from "./fixtures";
import {
  testEmail,
  testSlug,
  signUp,
  createPage,
  addLink,
  getUserIdByEmail,
  getPageIdByOwner,
  seedActiveSubscription,
  seedFakePhoto,
  cleanupUser,
} from "./helpers";

test.describe("signup -> publish -> live page", () => {
  const email = testEmail("signup");
  const slug = testSlug("signup");

  test.afterAll(async () => {
    await cleanupUser(email);
  });

  test("a new creator can sign up, build a page, publish it, and see it live on their subdomain", async ({
    browser,
  }) => {
    const page = await (await browser.newContext()).newPage();

    await signUp(page, email, "GoodPass1!");
    await createPage(page, slug, "Signup Flow Test");
    await addLink(page, "Instagram", "https://instagram.com/example");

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

    const live = await (await browser.newContext()).newPage();
    await live.goto(`http://${slug}.lvh.me:3100/`, { waitUntil: "load" });
    await expect(live.locator(".name")).toContainText("Signup Flow Test");
    await expect(live.locator(".hero__photo")).toBeVisible();

    await live.goto(`http://${slug}.lvh.me:3100/links`, { waitUntil: "load" });
    await expect(live.locator(".linktile__title")).toContainText("Instagram");
  });
});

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

test.describe("custom domain", () => {
  const email = testEmail("customdomain");
  const slug = testSlug("customdomain");
  const domain = `e2e-test-${Date.now()}.com`;

  test.afterAll(async () => {
    await cleanupUser(email);
  });

  test("add -> DNS instructions shown -> verified -> instructions stay visible -> subdomain still resolves", async ({
    browser,
  }) => {
    const page = await (await browser.newContext()).newPage();
    await signUp(page, email, "GoodPass1!");
    await createPage(page, slug, "Custom Domain Test");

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

    await page.fill("#domain", domain);
    await page.click('button:has-text("Connect domain")');
    await page.waitForSelector(`.domainrow__name:has-text("${domain}")`, { timeout: 15_000 });

    // This goes through the real Vercel Domains API (addDomainToProject),
    // which now also checks the domain's actual DNS config (see
    // lib/vercelDomains.ts's isDnsConfigured) -- a synthetic domain with
    // no real DNS correctly comes back "pending", not the ownership-only
    // "verified" Vercel reports on its own. Still forced explicitly via
    // service-role rather than asserted as-returned, purely for
    // deterministic coverage of both the un-verified and verified copy
    // (the synthetic domain can never become genuinely verified without
    // real DNS to point at Vercel).
    const admin = serviceRoleClient();
    await admin.from("domains").update({ verification_status: "pending" }).eq("domain", domain);
    await page.reload({ waitUntil: "load" });
    await page.waitForSelector(`.domainrow__name:has-text("${domain}")`);

    await expect(page.locator(".domainrow__table")).toBeVisible();
    await expect(page.locator("text=/Not connected yet/i")).toBeVisible();

    // Now flip it to verified and confirm the dashboard reflects it
    // correctly, keeping instructions visible.
    await admin.from("domains").update({ verification_status: "verified" }).eq("domain", domain);
    await page.reload({ waitUntil: "load" });
    await page.waitForSelector(`.domainrow__name:has-text("${domain}")`);

    // Scoped to the domain's own row -- the billing section's "Live"
    // badge shares the same .domainrow__status--ok class.
    const domainRow = page.locator(".domainrow", { hasText: domain });
    await expect(domainRow.locator(".domainrow__status--ok")).toBeVisible();
    await expect(domainRow.locator(".domainrow__table")).toBeVisible(); // still shown after verified
    await expect(page.locator("text=/stays live too/i")).toBeVisible();

    // The subdomain must still resolve too -- custom domain is additive.
    const subdomainPage = await (await browser.newContext()).newPage();
    const response = await subdomainPage.goto(`http://${slug}.lvh.me:3100/`, { waitUntil: "load" });
    expect(response?.ok()).toBe(true);
  });
});

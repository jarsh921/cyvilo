import { test, expect } from "./fixtures";
import { testEmail, getUserIdByEmail, cleanupUser, serviceRoleClient } from "./helpers";

// Exercises lib/referrals.ts through its real entry points (signup ?ref=
// and the checkout-time referral code field) rather than calling the
// function directly -- that's covered by lib/referrals.test.ts already;
// this is the end-to-end version.
test.describe("referrals", () => {
  const referrerEmail = testEmail("referrer");
  const selfEmail = testEmail("self-referral");
  const referredEmail = testEmail("referred");

  test.afterAll(async () => {
    await cleanupUser(referrerEmail);
    await cleanupUser(selfEmail);
    await cleanupUser(referredEmail);
  });

  test("a user cannot set referred_by to themselves by using their own code", async ({ browser }) => {
    const page = await (await browser.newContext()).newPage();
    await page.goto("http://lvh.me:3100/login?mode=signup", { waitUntil: "load" });
    await page.fill("#email", selfEmail);
    await page.fill("#password", "GoodPass1!");
    await page.click('button[type="submit"]:has-text("Create account")');
    await page.waitForURL("**/dashboard", { timeout: 30_000 });

    const userId = await getUserIdByEmail(selfEmail);
    const admin = serviceRoleClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("referral_code")
      .eq("id", userId)
      .maybeSingle();
    expect(profile?.referral_code).toBeTruthy();

    // Sign back in via a fresh session and use the checkout-time referral
    // field with their own code.
    await page.goto("http://lvh.me:3100/login", { waitUntil: "load" });
    await page.fill("#email", selfEmail);
    await page.fill("#password", "GoodPass1!");
    await page.click('button[type="submit"]:has-text("Sign in")');
    await page.waitForURL("**/dashboard", { timeout: 15_000 });

    // Reaching checkout requires a page to exist first.
    const slugInput = page.locator("#slug");
    if (await slugInput.count()) {
      await slugInput.fill(`e2eself${Date.now().toString().slice(-8)}`);
      await page.fill("#display_name", "Self Referral Test");
      await page.click('button:has-text("Create my page")');
      await page.waitForSelector(".dash__title", { timeout: 15_000 });
    }
    await page.fill("#checkout-referral", profile!.referral_code);
    // Not actually completing Stripe checkout -- just confirming the
    // referral-recording side effect, which happens before the redirect
    // to Stripe.
    await page.click('button:has-text("Publish")').catch(() => {});
    await page.waitForTimeout(1_500);

    const { data: after } = await admin.from("profiles").select("referred_by").eq("id", userId).maybeSingle();
    expect(after?.referred_by).toBeNull();
  });

  test("a real referral from a different user is recorded via the signup ?ref= link", async ({ browser }) => {
    const referrerPage = await (await browser.newContext()).newPage();
    await referrerPage.goto("http://lvh.me:3100/login?mode=signup", { waitUntil: "load" });
    await referrerPage.fill("#email", referrerEmail);
    await referrerPage.fill("#password", "GoodPass1!");
    await referrerPage.click('button[type="submit"]:has-text("Create account")');
    await referrerPage.waitForURL("**/dashboard", { timeout: 30_000 });

    const referrerId = await getUserIdByEmail(referrerEmail);
    const admin = serviceRoleClient();
    const { data: referrerProfile } = await admin
      .from("profiles")
      .select("referral_code")
      .eq("id", referrerId)
      .maybeSingle();
    const code = referrerProfile!.referral_code;

    const referredPage = await (await browser.newContext()).newPage();
    await referredPage.goto(`http://lvh.me:3100/login?mode=signup&ref=${code}`, { waitUntil: "load" });
    await referredPage.fill("#email", referredEmail);
    await referredPage.fill("#password", "GoodPass1!");
    await referredPage.click('button[type="submit"]:has-text("Create account")');
    await referredPage.waitForURL("**/dashboard", { timeout: 30_000 });

    const referredId = await getUserIdByEmail(referredEmail);
    const { data: referredProfile } = await admin
      .from("profiles")
      .select("referred_by")
      .eq("id", referredId)
      .maybeSingle();
    expect(referredProfile?.referred_by).toBe(referrerId);
  });
});

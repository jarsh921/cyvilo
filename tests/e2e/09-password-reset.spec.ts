import { test, expect } from "./fixtures";
import { testEmail, signUp, cleanupUser } from "./helpers";

// The full chain (click emailed link -> Supabase's hosted verify endpoint
// -> /auth/callback -> session established) depends on Supabase's
// Redirect URLs allowlist being configured for this app's domains, which
// it currently isn't (see the note left for the user about this -- it's a
// dashboard setting, not app code). That part was verified manually via
// supabase.auth.admin.generateLink() when the feature was built. This
// test covers what the app's own code is actually responsible for: the
// request form, and the update-password page/action given a valid
// session (a normal sign-in stands in for the recovery session here,
// since both are just "an authenticated user hitting this page").
test.describe("password reset", () => {
  const email = testEmail("pwreset");
  const originalPassword = "OriginalPass1!";
  const newPassword = "BrandNewPass2@";

  test.afterAll(async () => {
    await cleanupUser(email);
  });

  test("requesting a reset shows a generic confirmation regardless of whether the address exists", async ({
    browser,
  }) => {
    const page = await (await browser.newContext()).newPage();
    await page.goto("http://lvh.me:3100/login", { waitUntil: "load" });
    await page.click('button:has-text("Forgot password?")');
    await page.waitForSelector('h1:has-text("Reset password")');

    await page.fill("#email", "definitely-not-a-real-account@example.com");
    await page.click('button:has-text("Send reset link")');
    await expect(page.locator("text=/we've sent a link/i")).toBeVisible({ timeout: 10_000 });
  });

  test("the update-password page changes the password, and only the new one works afterward", async ({
    browser,
  }) => {
    const page = await (await browser.newContext()).newPage();
    await signUp(page, email, originalPassword);

    await page.goto("http://lvh.me:3100/login/update-password", { waitUntil: "load" });
    await page.waitForSelector('h1:has-text("Set a new password")', { timeout: 10_000 });

    await page.fill("#password", newPassword);
    await page.click('button:has-text("Update password")');
    await page.waitForURL("**/dashboard", { timeout: 15_000 });

    await page.click('.dashnav__bar button:has-text("Sign out")');
    await page.waitForURL("**/login", { timeout: 15_000 });

    await page.fill("#email", email);
    await page.fill("#password", originalPassword);
    await page.click('button[type="submit"]:has-text("Sign in")');
    await page.waitForTimeout(1_500);
    await expect(page.locator(".authform__error")).toBeVisible();

    await page.fill("#email", email);
    await page.fill("#password", newPassword);
    await page.click('button[type="submit"]:has-text("Sign in")');
    await page.waitForURL("**/dashboard", { timeout: 15_000 });
  });
});

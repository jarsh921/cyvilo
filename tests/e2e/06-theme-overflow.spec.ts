import { test, expect } from "./fixtures";
import { testEmail, testSlug, signUp, createPage, cleanupUser } from "./helpers";

// A representative sample, not all 22 -- weighted toward the widest known
// display fonts (Orbitron/Neon Nights was the theme that originally
// exposed the AutoFitText overflow bug).
const SAMPLE_THEMES = ["Neon Nights", "Bold Type", "Blueprint", "Editorial"];

test.describe("AutoFitText: name never overflows its box, across themes", () => {
  const email = testEmail("themeoverflow");
  const slug = testSlug("themeoverflow");

  test.afterAll(async () => {
    await cleanupUser(email);
  });

  test("a short-but-wide name stays within bounds across a sample of themes", async ({ browser }) => {
    const page = await (await browser.newContext()).newPage();
    await signUp(page, email, "GoodPass1!");
    // Short (6 chars) but the exact class of name that overflowed in wide
    // fonts before the fix -- see AutoFitText.tsx's history.
    await createPage(page, slug, "Joshhh");

    await page.waitForSelector(".livepreview__frame");
    const heroFrame = page.frameLocator(".livepreview__frame:nth-child(1) iframe");
    await heroFrame.locator(".name").waitFor();

    for (const themeName of SAMPLE_THEMES) {
      await page.click("#theme-dropdown button.themedropdown__trigger");
      await page.click(`.themedropdown__option:has-text("${themeName}")`);
      await page.waitForTimeout(400); // theme swap + AutoFitText re-measure

      const overflowing = await heroFrame.locator(".name").evaluate((el) => {
        const parent = el.parentElement!;
        const style = getComputedStyle(parent);
        const contentRight =
          parent.getBoundingClientRect().left + parent.clientWidth - parseFloat(style.paddingRight);
        const rect = el.getBoundingClientRect();
        return rect.right > contentRight + 1;
      });
      expect(overflowing, `"${themeName}" should not overflow`).toBe(false);
    }
  });
});

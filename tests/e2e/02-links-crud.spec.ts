import { test, expect } from "./fixtures";
import {
  testEmail,
  testSlug,
  signUp,
  createPage,
  addLink,
  getUserIdByEmail,
  getPageIdByOwner,
  cleanupUser,
  serviceRoleClient,
} from "./helpers";

test.describe("links: add / delete / move, incl. the duplicate sort_order regression", () => {
  const email = testEmail("linkscrud");
  const slug = testSlug("linkscrud");

  test.afterAll(async () => {
    await cleanupUser(email);
  });

  test("add, delete, and reorder all work, including recovering from a corrupted duplicate sort_order", async ({
    browser,
  }) => {
    const page = await (await browser.newContext()).newPage();
    await signUp(page, email, "GoodPass1!");
    await createPage(page, slug, "Links CRUD Test");

    for (const label of ["L0", "L1", "L2", "L3"]) {
      await addLink(page, label, `https://example.com/${label}`);
    }

    const orderOf = async () =>
      (await page.locator(".linkseditor__label").allTextContents()).map((t) => t.trim());
    expect(await orderOf()).toEqual(["L0", "L1", "L2", "L3"]);

    // --- Delete ---
    await page.locator('.linkseditor__row:has-text("L1")').locator('button[aria-label="Remove"]').click();
    await page.waitForFunction(
      () => ![...document.querySelectorAll(".linkseditor__label")].some((el) => el.textContent?.includes("L1")),
      { timeout: 5_000 }
    );
    expect(await orderOf()).toEqual(["L0", "L2", "L3"]);

    // --- Add back (this is exactly the scenario that used to produce a
    // duplicate sort_order under the old count()-based logic) ---
    await addLink(page, "L4", "https://example.com/L4");
    expect(await orderOf()).toEqual(["L0", "L2", "L3", "L4"]);

    // --- Deliberately manufacture a duplicate sort_order anyway, to prove
    // moveLink's renumbering is self-healing regardless of what's already
    // in the DB, not just "happens not to break" in the normal flow. ---
    const ownerId = await getUserIdByEmail(email);
    const pageId = await getPageIdByOwner(ownerId);
    const admin = serviceRoleClient();
    const { data: links } = await admin
      .from("links")
      .select("id, label, sort_order")
      .eq("page_id", pageId)
      .order("sort_order");
    const last = links!.at(-1)!;
    const secondLast = links!.at(-2)!;
    await admin.from("links").update({ sort_order: secondLast.sort_order }).eq("id", last.id);

    await page.reload({ waitUntil: "load" });
    const beforeMove = await orderOf();

    await page.locator(".linkseditor__row").last().locator('button[aria-label="Move up"]').click();
    await page.waitForTimeout(1_000);
    await page.reload({ waitUntil: "load" });
    const afterMove = await orderOf();

    expect(afterMove).not.toEqual(beforeMove);

    const { data: healed } = await admin
      .from("links")
      .select("sort_order")
      .eq("page_id", pageId);
    const sortOrders = healed!.map((l) => l.sort_order);
    expect(new Set(sortOrders).size).toBe(sortOrders.length); // no duplicates left
  });
});

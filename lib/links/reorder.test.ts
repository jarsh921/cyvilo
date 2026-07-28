import { describe, expect, it } from "vitest";
import { computeReorder } from "./reorder";

describe("computeReorder", () => {
  const links = [
    { id: "a", sort_order: 0 },
    { id: "b", sort_order: 1 },
    { id: "c", sort_order: 2 },
    { id: "d", sort_order: 3 },
  ];

  it("moves a middle link up", () => {
    const updates = computeReorder(links, "c", "up");
    expect(updates).not.toBeNull();
    const order = updates!.sort((x, y) => x.sort_order - y.sort_order).map((u) => u.id);
    expect(order).toEqual(["a", "c", "b", "d"]);
  });

  it("moves a middle link down", () => {
    const updates = computeReorder(links, "b", "down");
    const order = updates!.sort((x, y) => x.sort_order - y.sort_order).map((u) => u.id);
    expect(order).toEqual(["a", "c", "b", "d"]);
  });

  it("returns null when trying to move the first link up", () => {
    expect(computeReorder(links, "a", "up")).toBeNull();
  });

  it("returns null when trying to move the last link down", () => {
    expect(computeReorder(links, "d", "down")).toBeNull();
  });

  it("returns null for an id that isn't in the list", () => {
    expect(computeReorder(links, "does-not-exist", "up")).toBeNull();
  });

  it("renumbers every link sequentially 0..n-1, not just the two swapped", () => {
    const updates = computeReorder(links, "b", "up")!;
    const sortOrders = updates.map((u) => u.sort_order).sort((a, b) => a - b);
    expect(sortOrders).toEqual([0, 1, 2, 3]);
    expect(updates).toHaveLength(links.length);
  });

  // Regression test for the real bug: a delete-then-add cycle used to be
  // able to leave two links sharing the same sort_order (see the comment
  // history in app/dashboard/actions.ts). Swapping two EQUAL values is a
  // no-op, which made "move up" look like it silently reverted. Renumbering
  // from the current (id-tiebroken) order must never be a no-op, even when
  // the input already has duplicate sort_order values.
  it("still produces a real, distinct move when the input has a duplicate sort_order", () => {
    const corrupted = [
      { id: "a", sort_order: 0 },
      { id: "b", sort_order: 1 },
      { id: "c", sort_order: 2 },
      { id: "d", sort_order: 2 }, // duplicate of "c" -- the exact bug scenario
    ];

    const updates = computeReorder(corrupted, "d", "up")!;
    expect(updates).not.toBeNull();

    // The move must actually change the relative order (c and d swap
    // places), and the result must have no duplicate sort_order values
    // left over.
    const order = updates.sort((x, y) => x.sort_order - y.sort_order).map((u) => u.id);
    expect(order).toEqual(["a", "b", "d", "c"]);

    const sortOrders = updates.map((u) => u.sort_order);
    expect(new Set(sortOrders).size).toBe(sortOrders.length);
  });
});

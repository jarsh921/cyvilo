import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ownedLinkPageId, ownsPage } from "./ownership";

// Fake client: tables map to row lists; .select().eq("id", x).maybeSingle()
// returns the matching row, like the real query would.
function fakeClient(tables: Record<string, Record<string, unknown>[]>) {
  return {
    from(table: string) {
      return {
        select() {
          return {
            eq(_col: string, value: string) {
              return {
                maybeSingle: async () => ({
                  data: (tables[table] ?? []).find((r) => r.id === value) ?? null,
                }),
              };
            },
          };
        },
      };
    },
  } as unknown as SupabaseClient;
}

const db = fakeClient({
  pages: [
    { id: "p1", owner_id: "me" },
    { id: "p2", owner_id: "someone-else" },
  ],
  links: [
    { id: "l1", page_id: "p1" },
    { id: "l2", page_id: "p2" },
  ],
});

describe("ownsPage", () => {
  it("accepts the owner's page", async () => {
    expect(await ownsPage(db, "me", "p1")).toBe(true);
  });
  it("rejects another user's page", async () => {
    expect(await ownsPage(db, "me", "p2")).toBe(false);
  });
  it("rejects a missing or empty id", async () => {
    expect(await ownsPage(db, "me", "nope")).toBe(false);
    expect(await ownsPage(db, "me", "")).toBe(false);
  });
});

describe("ownedLinkPageId", () => {
  it("returns the page for the owner's link", async () => {
    expect(await ownedLinkPageId(db, "me", "l1")).toBe("p1");
  });
  it("rejects a link on someone else's page", async () => {
    expect(await ownedLinkPageId(db, "me", "l2")).toBeNull();
  });
  it("rejects an unknown link", async () => {
    expect(await ownedLinkPageId(db, "me", "zzz")).toBeNull();
  });
});

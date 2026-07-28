import { describe, expect, it, vi, beforeEach } from "vitest";
import { recordReferral } from "./referrals";

// recordReferral calls createServiceRoleClient() internally rather than
// taking a client as a param, so the module itself is mocked -- the fake
// client below implements just the chain shapes recordReferral actually
// calls (.from().select().eq().maybeSingle() and .from().update().eq()).
const state: {
  profilesByCode: Record<string, { id: string } | undefined>;
  updates: { id: string; patch: Record<string, unknown> }[];
} = { profilesByCode: {}, updates: [] };

function makeFakeClient() {
  return {
    from() {
      return {
        select: () => ({
          eq: (_col: string, value: string) => ({
            maybeSingle: async () => ({ data: state.profilesByCode[value] ?? null }),
          }),
        }),
        update: (patch: Record<string, unknown>) => ({
          eq: async (_col: string, value: string) => {
            state.updates.push({ id: value, patch });
            return { data: null, error: null };
          },
        }),
      };
    },
  };
}

vi.mock("@/lib/supabase/server", () => ({
  createServiceRoleClient: () => makeFakeClient(),
}));

beforeEach(() => {
  state.profilesByCode = {};
  state.updates = [];
});

describe("recordReferral", () => {
  it("does nothing when no code is provided", async () => {
    await recordReferral("new-user-id", null);
    expect(state.updates).toHaveLength(0);
  });

  it("does nothing when the code doesn't match any profile", async () => {
    await recordReferral("new-user-id", "NOPE");
    expect(state.updates).toHaveLength(0);
  });

  it("sets referred_by when a different user's code is used", async () => {
    state.profilesByCode["REAL"] = { id: "referrer-id" };
    await recordReferral("new-user-id", "real"); // lowercase input, code is uppercased internally
    expect(state.updates).toEqual([{ id: "new-user-id", patch: { referred_by: "referrer-id" } }]);
  });

  it("never sets referred_by to yourself, even if your own code is entered", async () => {
    // The exact self-referral scenario: the code being redeemed resolves
    // back to the same user id that's redeeming it.
    state.profilesByCode["OWNCODE"] = { id: "same-user-id" };
    await recordReferral("same-user-id", "OWNCODE");
    expect(state.updates).toHaveLength(0);
  });
});

import { describe, expect, it } from "vitest";
import { checkBlocklist } from "./blocklist";

describe("checkBlocklist", () => {
  it("approves clean, unrelated text", () => {
    const result = checkBlocklist("Fitness coach and content creator");
    expect(result.decision).toBe("approved");
  });

  it("rejects a named adult platform", () => {
    const result = checkBlocklist("Follow me on OnlyFans for more!");
    expect(result.decision).toBe("rejected");
    expect(result.matchedTerm).toBe("onlyfans");
  });

  it("rejects an explicit term regardless of case", () => {
    const result = checkBlocklist("100% NSFW content here");
    expect(result.decision).toBe("rejected");
    expect(result.matchedTerm).toBe("nsfw");
  });

  it("is a substring match, not a whole-word match", () => {
    // documents actual behavior: "porn" inside a longer word still hits --
    // this is intentional (a permissive false-negative here is worse than
    // an occasional over-block), not a bug to "fix" by adding word
    // boundaries.
    const result = checkBlocklist("mypornsite");
    expect(result.decision).toBe("rejected");
  });

  it("returns a reason that names the matched term", () => {
    const result = checkBlocklist("nude photos available");
    expect(result.reason).toContain("nude");
  });
});

import { describe, expect, it } from "vitest";
import { validateSlug, RESERVED_SLUGS } from "./slug";

describe("validateSlug", () => {
  it("accepts a normal slug", () => {
    expect(validateSlug("jjd921")).toBeNull();
  });
  it("accepts hyphens in the middle", () => {
    expect(validateSlug("my-page-name")).toBeNull();
  });

  it("rejects a slug under 3 characters", () => {
    expect(validateSlug("ab")).not.toBeNull();
  });
  it("rejects a slug starting with a hyphen", () => {
    expect(validateSlug("-abc")).not.toBeNull();
  });
  it("rejects a slug ending with a hyphen", () => {
    expect(validateSlug("abc-")).not.toBeNull();
  });
  it("normalizes uppercase input rather than rejecting it", () => {
    // validateSlug lowercases before checking the pattern -- "ABC" becomes
    // "abc", a perfectly valid slug, not a rejected one.
    expect(validateSlug("ABC")).toBeNull();
  });

  it("rejects every reserved word", () => {
    for (const reserved of RESERVED_SLUGS) {
      expect(validateSlug(reserved), `expected "${reserved}" to be rejected`).not.toBeNull();
    }
  });

  it("rejects a vulgar term used directly as the slug", () => {
    expect(validateSlug("fuckthis")).not.toBeNull();
  });
  it("rejects a vulgar term hidden behind hyphens", () => {
    expect(validateSlug("fuck-this-page")).not.toBeNull();
  });
  it("does not false-positive on an innocuous slug", () => {
    // regression guard for the exact false-positive class this filter
    // could introduce -- a name that merely contains letters from a
    // blocked term without spelling it out shouldn't be blocked
    expect(validateSlug("batch115796")).toBeNull();
  });

  it("lowercases before checking reserved/vulgar", () => {
    expect(validateSlug("ADMIN")).not.toBeNull();
  });
});

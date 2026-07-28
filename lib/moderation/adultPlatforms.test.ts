import { describe, expect, it } from "vitest";
import { isAdultPlatformUrl } from "./adultPlatforms";

describe("isAdultPlatformUrl", () => {
  it("matches a known adult platform's bare domain", () => {
    expect(isAdultPlatformUrl(new URL("https://onlyfans.com/someone"))).toBe(true);
  });

  it("matches with a www. prefix", () => {
    expect(isAdultPlatformUrl(new URL("https://www.onlyfans.com/someone"))).toBe(true);
  });

  it("matches a subdomain of a known platform", () => {
    expect(isAdultPlatformUrl(new URL("https://cdn.onlyfans.com/x"))).toBe(true);
  });

  it("does not match an unrelated domain", () => {
    expect(isAdultPlatformUrl(new URL("https://x.com/someone"))).toBe(false);
  });

  it("does not match a domain that merely contains a platform name as a substring", () => {
    // e.g. "notonlyfans.com" should NOT match "onlyfans.com" -- the check
    // is host-equality or a real subdomain, not substring matching (unlike
    // the text blocklist, which deliberately IS substring-based).
    expect(isAdultPlatformUrl(new URL("https://notonlyfans.com/x"))).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import {
  isValidEmail,
  validatePassword,
  validateDisplayName,
  validateTagline,
  validateLinkLabel,
  normalizeLinkUrl,
  validateLinkUrl,
  validateHexColor,
  validateCustomDomain,
  LINK_LABEL_MAX_LENGTH,
} from "./validation";

describe("isValidEmail", () => {
  it("accepts a normal address", () => {
    expect(isValidEmail("jarsh921@gmail.com")).toBe(true);
  });
  it("rejects missing @", () => {
    expect(isValidEmail("not-an-email")).toBe(false);
  });
  it("rejects missing domain", () => {
    expect(isValidEmail("foo@")).toBe(false);
  });
  it("trims whitespace before checking", () => {
    expect(isValidEmail("  foo@bar.com  ")).toBe(true);
  });
});

describe("validatePassword", () => {
  it("accepts a password with upper/lower/digit/special and 8+ chars", () => {
    expect(validatePassword("GoodPass1!")).toBeNull();
  });
  it("rejects a password missing a special character", () => {
    expect(validatePassword("GoodPass1")).not.toBeNull();
  });
  it("rejects a password under 8 characters", () => {
    expect(validatePassword("Go1!")).not.toBeNull();
  });
});

describe("validateDisplayName / validateTagline / validateLinkLabel", () => {
  it("accepts values at the exact max length", () => {
    expect(validateDisplayName("x".repeat(30))).toBeNull();
    expect(validateTagline("x".repeat(100))).toBeNull();
    expect(validateLinkLabel("x".repeat(LINK_LABEL_MAX_LENGTH))).toBeNull();
  });
  it("rejects values one character over the max", () => {
    expect(validateDisplayName("x".repeat(31))).not.toBeNull();
    expect(validateTagline("x".repeat(101))).not.toBeNull();
    expect(validateLinkLabel("x".repeat(LINK_LABEL_MAX_LENGTH + 1))).not.toBeNull();
  });
});

describe("normalizeLinkUrl", () => {
  it("leaves a URL with a scheme untouched", () => {
    expect(normalizeLinkUrl("https://x.com/someone")).toBe("https://x.com/someone");
    expect(normalizeLinkUrl("http://x.com")).toBe("http://x.com");
  });
  it("prepends https:// to a bare domain", () => {
    expect(normalizeLinkUrl("x.com/someone")).toBe("https://x.com/someone");
  });
  it("does not double-prepend when a non-http scheme is present", () => {
    expect(normalizeLinkUrl("mailto:foo@bar.com")).toBe("mailto:foo@bar.com");
  });
});

describe("validateLinkUrl", () => {
  it("accepts a bare domain by normalizing it first", () => {
    const { error, parsed } = validateLinkUrl("x.com/someone");
    expect(error).toBeNull();
    expect(parsed?.href).toBe("https://x.com/someone");
  });
  it("rejects a non-http(s) scheme", () => {
    const { error } = validateLinkUrl("ftp://x.com");
    expect(error).not.toBeNull();
  });
  it("rejects garbage input that can't be parsed as a URL even after normalizing", () => {
    const { error } = validateLinkUrl("not a url at all");
    expect(error).not.toBeNull();
  });
  it("rejects a URL over the max length", () => {
    const { error } = validateLinkUrl(`https://x.com/${"a".repeat(500)}`);
    expect(error).not.toBeNull();
  });
});

describe("validateHexColor", () => {
  it("accepts 6-digit and 3-digit hex colors", () => {
    expect(validateHexColor("#c9622b")).toBeNull();
    expect(validateHexColor("#fff")).toBeNull();
  });
  it("rejects a value without a leading #", () => {
    expect(validateHexColor("c9622b")).not.toBeNull();
  });
  it("rejects a non-hex value", () => {
    expect(validateHexColor("#zzzzzz")).not.toBeNull();
  });
});

describe("validateCustomDomain", () => {
  it("accepts a normal domain", () => {
    expect(validateCustomDomain("cyvilo.com")).toBeNull();
  });
  it("rejects a domain missing a TLD", () => {
    expect(validateCustomDomain("cyvilo")).not.toBeNull();
  });
  it("rejects a domain starting with a hyphen", () => {
    expect(validateCustomDomain("-cyvilo.com")).not.toBeNull();
  });
});

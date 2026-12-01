import { describe, expect, it } from "vitest";
import {
  getRegistrableDomain,
  isApexDomain,
  isPlatformDomain,
  normalizeCustomDomain,
  wwwCompanion,
} from "./domainNames";

describe("getRegistrableDomain / isApexDomain", () => {
  it("handles ordinary and two-label suffixes", () => {
    expect(getRegistrableDomain("vip.yourname.com")).toBe("yourname.com");
    expect(getRegistrableDomain("vip.yourname.co.uk")).toBe("yourname.co.uk");
    expect(isApexDomain("yourname.com")).toBe(true);
    expect(isApexDomain("yourname.co.uk")).toBe(true);
    expect(isApexDomain("vip.yourname.com")).toBe(false);
    expect(isApexDomain("co.uk")).toBe(false);
  });
});

describe("wwwCompanion", () => {
  it("only gives root domains a www address", () => {
    expect(wwwCompanion("yourname.com")).toBe("www.yourname.com");
    expect(wwwCompanion("vip.yourname.com")).toBeNull();
  });
});

describe("normalizeCustomDomain", () => {
  it("stores a www address as its root domain", () => {
    expect(normalizeCustomDomain("  WWW.YourName.com ")).toBe("yourname.com");
    expect(normalizeCustomDomain("www.yourname.co.uk")).toBe("yourname.co.uk");
  });
  it("leaves other names alone", () => {
    expect(normalizeCustomDomain("vip.yourname.com")).toBe("vip.yourname.com");
    expect(normalizeCustomDomain("www.com")).toBe("www.com");
    expect(normalizeCustomDomain("www.co.uk")).toBe("www.co.uk");
    expect(normalizeCustomDomain("wwwyourname.com")).toBe("wwwyourname.com");
  });
});

describe("isPlatformDomain", () => {
  it("matches the root domain and its subdomains only", () => {
    expect(isPlatformDomain("cyvilo.com", "cyvilo.com")).toBe(true);
    expect(isPlatformDomain("bunni.cyvilo.com", "cyvilo.com")).toBe(true);
    expect(isPlatformDomain("notcyvilo.com", "cyvilo.com")).toBe(false);
    expect(isPlatformDomain("yourname.com", "")).toBe(false);
  });
});

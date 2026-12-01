import { describe, expect, it, vi } from "vitest";
import { isDomainRegistered, markUnregisteredDomains } from "./domainRegistration";

const failWith = (code: string) => () => Promise.reject(Object.assign(new Error(code), { code }));
const found = () => Promise.resolve(["ns1.example.com"]);

describe("isDomainRegistered", () => {
  it("is true when the domain has nameservers", async () => {
    expect(await isDomainRegistered("yourname.com", found)).toBe(true);
  });
  it("is false only when the name does not exist", async () => {
    expect(await isDomainRegistered("yourname.com", failWith("ENOTFOUND"))).toBe(false);
    expect(await isDomainRegistered("yourname.com", failWith("ENODATA"))).toBe(true);
  });
  it("is unknown when the lookup itself fails", async () => {
    expect(await isDomainRegistered("yourname.com", failWith("ETIMEOUT"))).toBeNull();
    expect(await isDomainRegistered("yourname.com", failWith("ESERVFAIL"))).toBeNull();
  });
  it("looks up the registrable domain, not the subdomain", async () => {
    const resolveNs = vi.fn(found);
    await isDomainRegistered("vip.yourname.co.uk", resolveNs);
    expect(resolveNs).toHaveBeenCalledWith("yourname.co.uk");
  });
});

describe("markUnregisteredDomains", () => {
  it("warns only for pending domains that do not exist", async () => {
    const rows = [
      { domain: "missing.com", verification_status: "pending" },
      { domain: "missing-but-live.com", verification_status: "verified" },
    ];
    const marked = await markUnregisteredDomains(rows, failWith("ENOTFOUND"));
    expect(marked.map((d) => d.unregistered)).toEqual([true, false]);
  });
  it("stays quiet when the lookup fails", async () => {
    const [row] = await markUnregisteredDomains(
      [{ domain: "yourname.com", verification_status: "pending" }],
      failWith("ETIMEOUT")
    );
    expect(row.unregistered).toBe(false);
  });
});

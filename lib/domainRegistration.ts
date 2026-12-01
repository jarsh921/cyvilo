import { Resolver } from "node:dns/promises";
import { getRegistrableDomain } from "@/lib/domainNames";

type ResolveNs = (domain: string) => Promise<string[]>;

const resolver = new Resolver({ timeout: 1500, tries: 2 });

/**
 * Whether the domain exists in public DNS. A registered domain has
 * nameservers; one nobody has bought doesn't resolve at all. Returns null when
 * the lookup itself fails (timeout, broken nameservers), so that a flaky
 * resolver never tells a creator their real domain doesn't exist.
 */
export async function isDomainRegistered(
  domain: string,
  resolveNs: ResolveNs = (name) => resolver.resolveNs(name)
): Promise<boolean | null> {
  try {
    await resolveNs(getRegistrableDomain(domain));
    return true;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOTFOUND") return false;
    // The name exists, it just has no NS records of its own.
    if (code === "ENODATA") return true;
    return null;
  }
}

/**
 * Marks domains still waiting on DNS that don't appear to be registered.
 * Checked on each dashboard load rather than stored, so the warning clears by
 * itself once the creator buys the domain.
 */
export async function markUnregisteredDomains<
  T extends { domain: string; verification_status: string },
>(domains: T[], resolveNs?: ResolveNs): Promise<(T & { unregistered: boolean })[]> {
  return Promise.all(
    domains.map(async (d) => ({
      ...d,
      unregistered:
        d.verification_status !== "verified" &&
        (await isDomainRegistered(d.domain, resolveNs)) === false,
    }))
  );
}

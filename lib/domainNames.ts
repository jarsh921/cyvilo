// Pure helpers for creator-supplied domain names -- safe to import from both
// server and client code.

// Suffixes made of two labels that people register names under
// ("yourname.co.uk"). Deliberately just the common ones rather than the full
// public suffix list.
const TWO_LABEL_SUFFIXES = new Set([
  "co.uk", "org.uk", "me.uk",
  "com.au", "net.au", "org.au",
  "co.nz", "net.nz", "org.nz",
  "co.za", "co.in", "co.jp", "co.kr", "co.il",
  "com.br", "com.mx", "com.ar", "com.co", "com.tr", "com.sg", "com.ph",
]);

/** The part someone buys from a registrar: "vip.yourname.com" -> "yourname.com". */
export function getRegistrableDomain(domain: string): string {
  const labels = domain.split(".");
  const suffixLength = TWO_LABEL_SUFFIXES.has(labels.slice(-2).join(".")) ? 2 : 1;
  return labels.slice(-(suffixLength + 1)).join(".");
}

export function isApexDomain(domain: string): boolean {
  return (
    domain.includes(".") &&
    !TWO_LABEL_SUFFIXES.has(domain) &&
    getRegistrableDomain(domain) === domain
  );
}

/** The "www." address that goes with a root domain, or null for subdomains. */
export function wwwCompanion(domain: string): string | null {
  return isApexDomain(domain) ? `www.${domain}` : null;
}

/**
 * "www.yourname.com" is stored as "yourname.com": the root domain serves the
 * page and the www address redirects to it, so either spelling ends up
 * connecting both.
 */
export function normalizeCustomDomain(input: string): string {
  const domain = input.trim().toLowerCase();
  const withoutWww = domain.replace(/^www\./, "");
  return withoutWww !== domain && isApexDomain(withoutWww) ? withoutWww : domain;
}

/** True for the platform's own root domain and anything under it. */
export function isPlatformDomain(domain: string, rootDomain: string): boolean {
  const root = rootDomain.split(":")[0].toLowerCase();
  return !!root && (domain === root || domain.endsWith(`.${root}`));
}

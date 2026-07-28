// First-pass, zero-latency filter for text that's publicly visible/scrapable
// on a tenant page (display name, tagline, specialties, link labels).
// Deliberately does NOT check link URLs themselves -- an exclusive link is
// allowed to point anywhere, gated behind the age-gate; what has to stay
// clean is the text a platform's scraper can read on the page itself.
const BLOCKED_TERMS = [
  // named adult platforms -- naming them in visible text is exactly the
  // pattern that gets a bio link flagged, even if the destination is fine
  "onlyfans",
  "fansly",
  "fanvue",
  "manyvids",
  "chaturbate",
  "pornhub",
  "brazzers",
  // explicit terms
  "nsfw",
  "porn",
  "xxx",
  "nude",
  "nudes",
  "naked",
  "sex tape",
  "sextape",
  "escort",
  "camgirl",
  "cam girl",
];

export interface BlocklistResult {
  decision: "approved" | "rejected";
  reason: string | null;
  matchedTerm?: string;
}

export function checkBlocklist(text: string): BlocklistResult {
  const normalized = text.toLowerCase();
  for (const term of BLOCKED_TERMS) {
    if (normalized.includes(term)) {
      return {
        decision: "rejected",
        reason: `Contains "${term}", which isn't allowed in public page text. Try a compliant phrase instead (e.g. "VIP Community" or "Exclusive Content").`,
        matchedTerm: term,
      };
    }
  }
  return { decision: "approved", reason: null };
}

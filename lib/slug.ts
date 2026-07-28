export const RESERVED_SLUGS = new Set([
  // platform routing/infra
  "www",
  "app",
  "api",
  "admin",
  "dashboard",
  "login",
  "logout",
  "signin",
  "signup",
  "register",
  "auth",
  "sites",
  "static",
  "assets",
  "cdn",
  "media",
  "images",
  "domain-not-configured",
  // common infra/service subdomains, in case anyone tries to squat them
  "mail",
  "email",
  "ftp",
  "webhook",
  "webhooks",
  "status",
  "docs",
  "blog",
  "about",
  "terms",
  "privacy",
  "legal",
  "pricing",
  "billing",
  "stripe",
  "support",
  "help",
  "contact",
  "security",
  "test",
  "staging",
  "dev",
  "null",
  "undefined",
]);

export const SLUG_MAX_LENGTH = 30;

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;

// A page's address is public and permanent-feeling (shared everywhere, in
// bios, in QR codes) in a way in-page text isn't -- this is a separate,
// dedicated list from lib/moderation/blocklist.ts, which is about adult-
// platform-brand compliance, not general profanity. Matches substrings so
// hyphen-free concatenations ("fuckthis") are caught the same as
// hyphenated ones ("fuck-this").
const VULGAR_TERMS = [
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "cunt",
  "dick",
  "pussy",
  "cock",
  "whore",
  "slut",
  "faggot",
  "nigger",
  "retard",
  "rape",
  "molest",
  "pedo",
];

export function validateSlug(slug: string): string | null {
  const s = slug.trim().toLowerCase();
  if (!SLUG_PATTERN.test(s)) {
    return "Use 3–30 lowercase letters, numbers, or hyphens, starting and ending with a letter or number.";
  }
  if (RESERVED_SLUGS.has(s)) {
    return "That name is reserved. Please choose another.";
  }
  const compact = s.replace(/-/g, "");
  if (VULGAR_TERMS.some((term) => compact.includes(term))) {
    return "That address isn't allowed. Please choose another.";
  }
  return null;
}

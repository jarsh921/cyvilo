const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
const DOMAIN_PATTERN = /^(?!-)[a-z0-9-]{1,63}(?<!-)(\.[a-z0-9-]{1,63})+$/i;
const HEX_COLOR_PATTERN = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i;

export const DISPLAY_NAME_MAX_LENGTH = 30;
export const TAGLINE_MAX_LENGTH = 100;
export const LINK_LABEL_MAX_LENGTH = 24;
export const LINK_URL_MAX_LENGTH = 500;
export const CUSTOM_DOMAIN_MAX_LENGTH = 253;
export const MAX_LINKS_PER_PAGE = 10;
export const CONTACT_SUBJECT_MAX_LENGTH = 120;
export const CONTACT_MESSAGE_MAX_LENGTH = 5000;

export const PASSWORD_REQUIREMENTS_MESSAGE =
  "Password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number, and a special character.";

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

export function validatePassword(password: string): string | null {
  if (!PASSWORD_PATTERN.test(password)) {
    return PASSWORD_REQUIREMENTS_MESSAGE;
  }
  return null;
}

export function validateDisplayName(name: string): string | null {
  if (name.length > DISPLAY_NAME_MAX_LENGTH) {
    return `Display name must be ${DISPLAY_NAME_MAX_LENGTH} characters or fewer.`;
  }
  return null;
}

export function validateTagline(tagline: string): string | null {
  if (tagline.length > TAGLINE_MAX_LENGTH) {
    return `Tagline must be ${TAGLINE_MAX_LENGTH} characters or fewer.`;
  }
  return null;
}

export function validateLinkLabel(label: string): string | null {
  if (label.length > LINK_LABEL_MAX_LENGTH) {
    return `Link label must be ${LINK_LABEL_MAX_LENGTH} characters or fewer.`;
  }
  return null;
}

const URL_SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:/i;

// People type bare domains ("x.com") far more often than full URLs with a
// scheme -- assume https:// rather than rejecting those outright.
export function normalizeLinkUrl(url: string): string {
  return URL_SCHEME_PATTERN.test(url) ? url : `https://${url}`;
}

export function validateLinkUrl(url: string): { error: string | null; parsed: URL | null } {
  if (url.length > LINK_URL_MAX_LENGTH) {
    return { error: `URL must be ${LINK_URL_MAX_LENGTH} characters or fewer.`, parsed: null };
  }
  let parsed: URL;
  try {
    parsed = new URL(normalizeLinkUrl(url));
  } catch {
    return { error: "That doesn't look like a valid URL.", parsed: null };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { error: "Links must start with http:// or https://.", parsed: null };
  }
  return { error: null, parsed };
}

export function validateHexColor(color: string): string | null {
  if (!HEX_COLOR_PATTERN.test(color)) {
    return "Enter a valid hex color (e.g. #c9622b).";
  }
  return null;
}

export function validateCustomDomain(domain: string): string | null {
  if (domain.length > CUSTOM_DOMAIN_MAX_LENGTH) {
    return "That domain is too long.";
  }
  if (!DOMAIN_PATTERN.test(domain)) {
    return "That doesn't look like a valid domain (e.g. yourname.com).";
  }
  return null;
}

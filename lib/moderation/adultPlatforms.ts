// Destination hosts that are always exclusive/age-restricted content, even
// though the link URL itself isn't checked by the text blocklist. A link
// pointing at one of these must have is_exclusive set, regardless of what
// the creator picked -- this is what puts the 18+ age-gate in front of it.
const ADULT_PLATFORM_HOSTS = [
  "onlyfans.com",
  "fanvue.com",
  "fansly.com",
  "manyvids.com",
  "chaturbate.com",
  "pornhub.com",
  "brazzers.com",
  "justfor.fans",
  "loyalfans.com",
  "fancentro.com",
  "myfreecams.com",
  "streamate.com",
  "camsoda.com",
];

export function isAdultPlatformUrl(url: URL): boolean {
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  return ADULT_PLATFORM_HOSTS.some(
    (platform) => host === platform || host.endsWith(`.${platform}`)
  );
}

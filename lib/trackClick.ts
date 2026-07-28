export function trackLinkClick(linkId: string, pageId: string) {
  const payload = JSON.stringify({ linkId, pageId });

  if (typeof navigator !== "undefined" && navigator.sendBeacon) {
    const blob = new Blob([payload], { type: "application/json" });
    navigator.sendBeacon("/api/track/click", blob);
    return;
  }

  fetch("/api/track/click", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  }).catch(() => {});
}

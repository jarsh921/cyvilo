export function CyviloBadge() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://cyvilo.com";

  return (
    <a
      href={appUrl}
      target="_blank"
      rel="noopener"
      className="cyvilobadge"
      aria-label="Made with Cyvilo"
    >
      <span className="cyvilobadge__mark" aria-hidden="true" />
      Cyvilo
    </a>
  );
}

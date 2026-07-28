export function CyviloBadge({ interactive = true }: { interactive?: boolean }) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://cyvilo.com";

  if (!interactive) {
    return (
      <span className="cyvilobadge" aria-hidden="true">
        <span className="cyvilobadge__mark" aria-hidden="true" />
        Cyvilo
      </span>
    );
  }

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

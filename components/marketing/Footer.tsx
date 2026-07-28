import Link from "next/link";

export function Footer() {
  return (
    <footer className="sitefooter">
      <span>© {new Date().getFullYear()} Cyvilo</span>
      <div className="sitefooter__links">
        <Link href="/contact">Contact</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/privacy">Privacy</Link>
      </div>
    </footer>
  );
}

import Link from "next/link";

export function Header() {
  return (
    <header className="sitehead">
      <Link href="/" className="sitehead__logo">
        Cyvilo
      </Link>
      <nav className="sitehead__nav">
        <Link href="/login" className="sitehead__link">
          Sign in
        </Link>
        <Link href="/login?mode=signup" className="sitehead__cta">
          Create your page
        </Link>
      </nav>
    </header>
  );
}

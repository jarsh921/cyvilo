import type { ReactNode } from "react";
import { Header } from "@/components/marketing/Header";

export function LegalLayout({
  title,
  effectiveDate,
  children,
}: {
  title: string;
  effectiveDate: string;
  children: ReactNode;
}) {
  return (
    <div className="legal">
      <Header />
      <main className="legal__main">
        <p className="legal__eyebrow">Last updated {effectiveDate}</p>
        <h1 className="legal__title">{title}</h1>
        <div className="legal__body">{children}</div>
      </main>
    </div>
  );
}

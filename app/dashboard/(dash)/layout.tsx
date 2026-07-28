import Link from "next/link";
import { SignOutButton } from "@/components/dashboard/SignOutButton";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="dashnav">
      <header className="dashnav__bar">
        <Link href="/dashboard" className="dashnav__brand">
          Cyvilo
        </Link>
        <SignOutButton />
      </header>
      {children}
    </div>
  );
}

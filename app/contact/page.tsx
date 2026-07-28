import type { Metadata } from "next";
import { Header } from "@/components/marketing/Header";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Contact us — Cyvilo",
};

export default function ContactPage() {
  return (
    <div>
      <Header />
      <main
        style={{
          minHeight: "calc(100dvh - 73px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
        }}
      >
        <div style={{ width: "100%", maxWidth: "440px" }}>
          <ContactForm />
        </div>
      </main>
    </div>
  );
}

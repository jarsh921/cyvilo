import { Suspense } from "react";
import { Header } from "@/components/marketing/Header";
import { LoginForm } from "./LoginForm";

export default function LoginPage() {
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
        <div style={{ width: "100%", maxWidth: "360px" }}>
          <Suspense fallback={null}>
            <LoginForm />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/serverClient";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin";

export const runtime = "nodejs";

interface ModerationRow {
  id: string;
  subject_type: string;
  provider: string;
  decision: string;
  reason: string | null;
  confidence: number | null;
  created_at: string;
  pages: { slug: string; display_name: string } | { slug: string; display_name: string }[] | null;
}

export default async function AdminModerationPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!isAdminEmail(user?.email)) notFound();

  const service = createServiceRoleClient();
  const { data: events } = await service
    .from("moderation_events")
    .select(
      "id, subject_type, provider, decision, reason, confidence, created_at, pages ( slug, display_name )"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  const rows = (events ?? []) as unknown as ModerationRow[];

  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: "40px 24px" }}>
      <p
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: "0.7rem",
          letterSpacing: "0.16em",
          textTransform: "uppercase",
          color: "var(--muted)",
        }}
      >
        Admin
      </p>
      <h1
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: 800,
          textTransform: "uppercase",
          fontSize: "2rem",
          marginTop: "0.4rem",
          marginBottom: "1.5rem",
        }}
      >
        Recent moderation events
      </h1>

      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontFamily: "var(--font-mono)",
            fontSize: "0.78rem",
          }}
        >
          <thead>
            <tr style={{ textAlign: "left", color: "var(--muted)" }}>
              <th style={{ padding: "8px", borderBottom: "1px solid var(--line-strong)" }}>When</th>
              <th style={{ padding: "8px", borderBottom: "1px solid var(--line-strong)" }}>Page</th>
              <th style={{ padding: "8px", borderBottom: "1px solid var(--line-strong)" }}>Subject</th>
              <th style={{ padding: "8px", borderBottom: "1px solid var(--line-strong)" }}>Provider</th>
              <th style={{ padding: "8px", borderBottom: "1px solid var(--line-strong)" }}>Decision</th>
              <th style={{ padding: "8px", borderBottom: "1px solid var(--line-strong)" }}>Reason</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const page = Array.isArray(row.pages) ? row.pages[0] : row.pages;
              return (
                <tr key={row.id}>
                  <td style={{ padding: "8px", borderBottom: "1px solid var(--line)", color: "var(--muted)" }}>
                    {new Date(row.created_at).toLocaleString()}
                  </td>
                  <td style={{ padding: "8px", borderBottom: "1px solid var(--line)" }}>
                    {page?.slug ?? "—"}
                  </td>
                  <td style={{ padding: "8px", borderBottom: "1px solid var(--line)" }}>
                    {row.subject_type}
                  </td>
                  <td style={{ padding: "8px", borderBottom: "1px solid var(--line)", color: "var(--muted)" }}>
                    {row.provider}
                  </td>
                  <td
                    style={{
                      padding: "8px",
                      borderBottom: "1px solid var(--line)",
                      color: row.decision === "rejected" ? "#e0704f" : "var(--accent)",
                      textTransform: "uppercase",
                    }}
                  >
                    {row.decision}
                    {row.confidence != null ? ` (${Math.round(row.confidence * 100)}%)` : ""}
                  </td>
                  <td style={{ padding: "8px", borderBottom: "1px solid var(--line)", color: "var(--muted)" }}>
                    {row.reason ?? "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {rows.length === 0 ? (
        <p className="authform__hint" style={{ marginTop: 24 }}>
          No moderation events yet.
        </p>
      ) : null}
    </main>
  );
}

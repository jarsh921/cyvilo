const API_BASE = "https://api.vercel.com";

function authHeaders() {
  const token = process.env.VERCEL_API_TOKEN;
  if (!token) throw new Error("VERCEL_API_TOKEN is not configured.");
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

function withTeam(path: string) {
  const teamId = process.env.VERCEL_TEAM_ID;
  return teamId ? `${path}${path.includes("?") ? "&" : "?"}teamId=${teamId}` : path;
}

export interface VercelDomainRecord {
  type: string;
  domain: string;
  value: string;
  reason?: string;
}

export interface AddDomainResult {
  ok: boolean;
  verified: boolean;
  verificationRecords: VercelDomainRecord[];
  error?: string;
}

/** Static values Vercel expects every custom domain to point at. */
export const REQUIRED_TRAFFIC_RECORDS = {
  apex: { type: "A", name: "@", value: "76.76.21.21" },
  subdomain: { type: "CNAME", name: "www", value: "cname.vercel-dns.com" },
};

/**
 * Vercel's own `verified` field on add/verify means "no ownership
 * conflict with another Vercel project" -- it does NOT mean DNS actually
 * points here. A domain nobody else has claimed, including one that
 * isn't even registered, has no conflict and comes back verified:true
 * immediately. Treat a domain as genuinely live only once it's ALSO not
 * "misconfigured" per Vercel's separate domain-config check (real A/CNAME
 * pointing at Vercel).
 */
async function isDnsConfigured(domain: string): Promise<boolean> {
  const res = await fetch(
    withTeam(`${API_BASE}/v6/domains/${domain}/config`),
    { headers: authHeaders() }
  );
  if (!res.ok) return false;
  const body = await res.json();
  return body?.misconfigured === false;
}

export async function addDomainToProject(domain: string): Promise<AddDomainResult> {
  const projectId = process.env.VERCEL_PROJECT_ID;
  if (!projectId) return { ok: false, verified: false, verificationRecords: [], error: "VERCEL_PROJECT_ID not configured." };

  const res = await fetch(
    withTeam(`${API_BASE}/v10/projects/${projectId}/domains`),
    { method: "POST", headers: authHeaders(), body: JSON.stringify({ name: domain }) }
  );
  const body = await res.json();

  if (!res.ok) {
    return { ok: false, verified: false, verificationRecords: [], error: body?.error?.message ?? "Could not add domain." };
  }

  const verified = !!body.verified && (await isDnsConfigured(domain));

  return {
    ok: true,
    verified,
    verificationRecords: body.verification ?? [],
  };
}

export interface VerifyDomainResult {
  verified: boolean;
  verificationRecords: VercelDomainRecord[];
  error?: string;
}

export async function verifyDomain(domain: string): Promise<VerifyDomainResult> {
  const projectId = process.env.VERCEL_PROJECT_ID;
  if (!projectId) return { verified: false, verificationRecords: [], error: "VERCEL_PROJECT_ID not configured." };

  const res = await fetch(
    withTeam(`${API_BASE}/v10/projects/${projectId}/domains/${domain}/verify`),
    { method: "POST", headers: authHeaders() }
  );
  const body = await res.json();

  if (!res.ok) {
    return { verified: false, verificationRecords: body.verification ?? [], error: body?.error?.message ?? "Verification check failed." };
  }

  const verified = !!body.verified && (await isDnsConfigured(domain));

  return { verified, verificationRecords: body.verification ?? [] };
}

export async function removeDomainFromProject(domain: string): Promise<{ ok: boolean; error?: string }> {
  const projectId = process.env.VERCEL_PROJECT_ID;
  if (!projectId) return { ok: false, error: "VERCEL_PROJECT_ID not configured." };

  const res = await fetch(
    withTeam(`${API_BASE}/v10/projects/${projectId}/domains/${domain}`),
    { method: "DELETE", headers: authHeaders() }
  );
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    return { ok: false, error: body?.error?.message ?? "Could not remove domain." };
  }
  return { ok: true };
}

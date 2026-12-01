import { wwwCompanion } from "@/lib/domainNames";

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

/** State of the "www." redirect that accompanies a root domain. */
export interface WwwStatus {
  verified: boolean;
}

export interface AddDomainResult {
  ok: boolean;
  verified: boolean;
  verificationRecords: VercelDomainRecord[];
  /** null for subdomains, which don't get a "www." companion. */
  www: WwwStatus | null;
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

/**
 * Makes sure "www.<apex>" is on the project as a permanent redirect to the
 * root domain. Safe to repeat: domains connected before this existed pick up
 * their redirect the next time DNS is checked. Never throws away the root
 * domain's own result -- a problem here only leaves www unverified.
 */
async function ensureWwwRedirect(
  projectId: string,
  apex: string
): Promise<WwwStatus & { verificationRecords: VercelDomainRecord[] }> {
  const www = `www.${apex}`;

  const added = await fetch(
    withTeam(`${API_BASE}/v10/projects/${projectId}/domains`),
    {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ name: www, redirect: apex, redirectStatusCode: 308 }),
    }
  );
  let body = added.ok ? await added.json() : null;

  if (!body) {
    // Adding fails if it's already there, which is the normal repeat case.
    const existing = await fetch(
      withTeam(`${API_BASE}/v9/projects/${projectId}/domains/${www}`),
      { headers: authHeaders() }
    );
    body = existing.ok ? await existing.json() : null;
    if (body?.redirect !== apex) return { verified: false, verificationRecords: [] };

    if (!body.verified) {
      const rechecked = await fetch(
        withTeam(`${API_BASE}/v10/projects/${projectId}/domains/${www}/verify`),
        { method: "POST", headers: authHeaders() }
      );
      if (rechecked.ok) body = await rechecked.json();
    }
  }

  return {
    verified: !!body.verified && (await isDnsConfigured(www)),
    verificationRecords: body.verified ? [] : body.verification ?? [],
  };
}

export async function addDomainToProject(domain: string): Promise<AddDomainResult> {
  const projectId = process.env.VERCEL_PROJECT_ID;
  if (!projectId) return { ok: false, verified: false, verificationRecords: [], www: null, error: "VERCEL_PROJECT_ID not configured." };

  const res = await fetch(
    withTeam(`${API_BASE}/v10/projects/${projectId}/domains`),
    { method: "POST", headers: authHeaders(), body: JSON.stringify({ name: domain }) }
  );
  const body = await res.json();

  if (!res.ok) {
    return { ok: false, verified: false, verificationRecords: [], www: null, error: body?.error?.message ?? "Could not add domain." };
  }

  const verified = !!body.verified && (await isDnsConfigured(domain));
  const www = wwwCompanion(domain) ? await ensureWwwRedirect(projectId, domain) : null;

  return {
    ok: true,
    verified,
    verificationRecords: [...(body.verification ?? []), ...(www?.verificationRecords ?? [])],
    www: www && { verified: www.verified },
  };
}

export interface VerifyDomainResult {
  verified: boolean;
  verificationRecords: VercelDomainRecord[];
  www: WwwStatus | null;
  error?: string;
}

export async function verifyDomain(domain: string): Promise<VerifyDomainResult> {
  const projectId = process.env.VERCEL_PROJECT_ID;
  if (!projectId) return { verified: false, verificationRecords: [], www: null, error: "VERCEL_PROJECT_ID not configured." };

  const res = await fetch(
    withTeam(`${API_BASE}/v10/projects/${projectId}/domains/${domain}/verify`),
    { method: "POST", headers: authHeaders() }
  );
  const body = await res.json();

  if (!res.ok) {
    return { verified: false, verificationRecords: body.verification ?? [], www: null, error: body?.error?.message ?? "Verification check failed." };
  }

  const verified = !!body.verified && (await isDnsConfigured(domain));
  const www = wwwCompanion(domain) ? await ensureWwwRedirect(projectId, domain) : null;

  return {
    verified,
    verificationRecords: [...(body.verification ?? []), ...(www?.verificationRecords ?? [])],
    www: www && { verified: www.verified },
  };
}

export async function removeDomainFromProject(domain: string): Promise<{ ok: boolean; error?: string }> {
  const projectId = process.env.VERCEL_PROJECT_ID;
  if (!projectId) return { ok: false, error: "VERCEL_PROJECT_ID not configured." };

  // The www redirect goes first, while the domain it points at still exists.
  // Only removed if it really is this domain's redirect.
  const www = wwwCompanion(domain);
  if (www) {
    const wwwUrl = withTeam(`${API_BASE}/v9/projects/${projectId}/domains/${www}`);
    const existing = await fetch(wwwUrl, { headers: authHeaders() });
    if (existing.ok && (await existing.json()).redirect === domain) {
      await fetch(wwwUrl, { method: "DELETE", headers: authHeaders() });
    }
  }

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

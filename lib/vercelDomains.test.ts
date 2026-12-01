import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addDomainToProject, removeDomainFromProject, verifyDomain } from "./vercelDomains";

type Reply = { status?: number; body?: unknown };

// Routes are keyed "METHOD /path" with the query string dropped.
function stubVercel(routes: Record<string, Reply>) {
  const calls: { key: string; body?: unknown }[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const key = `${init.method ?? "GET"} ${new URL(url).pathname}`;
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ key, body });
    // The add endpoint serves both names, so allow a per-name reply.
    const reply = routes[`${key} ${body?.name}`] ?? routes[key];
    if (!reply) throw new Error(`unexpected request: ${key}`);
    return new Response(JSON.stringify(reply.body ?? {}), { status: reply.status ?? 200 });
  });
  return calls;
}

const ADD = "POST /v10/projects/prj/domains";
const config = (domain: string, ok: boolean) => ({
  [`GET /v6/domains/${domain}/config`]: { body: { misconfigured: !ok } },
});

beforeEach(() => {
  vi.stubEnv("VERCEL_API_TOKEN", "token");
  vi.stubEnv("VERCEL_PROJECT_ID", "prj");
  vi.stubEnv("VERCEL_TEAM_ID", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("addDomainToProject", () => {
  it("adds www as a permanent redirect to the root domain", async () => {
    const calls = stubVercel({
      [ADD]: { body: { verified: true } },
      ...config("yourname.com", true),
      ...config("www.yourname.com", false),
    });
    const result = await addDomainToProject("yourname.com");
    expect(result).toMatchObject({ ok: true, verified: true, www: { verified: false } });
    expect(calls.filter((c) => c.key === ADD).map((c) => c.body)).toEqual([
      { name: "yourname.com" },
      { name: "www.yourname.com", redirect: "yourname.com", redirectStatusCode: 308 },
    ]);
  });

  it("leaves subdomains as a single address", async () => {
    const calls = stubVercel({
      [ADD]: { body: { verified: true } },
      ...config("vip.yourname.com", true),
    });
    expect((await addDomainToProject("vip.yourname.com")).www).toBeNull();
    expect(calls.filter((c) => c.key === ADD)).toHaveLength(1);
  });

  it("still connects the root domain if www cannot be added", async () => {
    stubVercel({
      [`${ADD} yourname.com`]: { body: { verified: true } },
      [`${ADD} www.yourname.com`]: { status: 409, body: { error: { message: "taken" } } },
      "GET /v9/projects/prj/domains/www.yourname.com": { status: 404 },
      ...config("yourname.com", true),
    });
    const result = await addDomainToProject("yourname.com");
    expect(result).toMatchObject({ ok: true, verified: true, www: { verified: false } });
  });

  it("does not touch www when the root domain is rejected", async () => {
    const calls = stubVercel({ [ADD]: { status: 409, body: { error: { message: "taken" } } } });
    expect(await addDomainToProject("yourname.com")).toMatchObject({ ok: false, error: "taken" });
    expect(calls).toHaveLength(1);
  });
});

describe("verifyDomain", () => {
  it("accepts a www redirect that is already there", async () => {
    stubVercel({
      "POST /v10/projects/prj/domains/yourname.com/verify": { body: { verified: true } },
      [ADD]: { status: 409 },
      "GET /v9/projects/prj/domains/www.yourname.com": {
        body: { verified: true, redirect: "yourname.com" },
      },
      ...config("yourname.com", true),
      ...config("www.yourname.com", true),
    });
    expect(await verifyDomain("yourname.com")).toMatchObject({ verified: true, www: { verified: true } });
  });
});

describe("removeDomainFromProject", () => {
  const WWW = "/v9/projects/prj/domains/www.yourname.com";
  const REMOVE = "DELETE /v10/projects/prj/domains/yourname.com";

  it("removes the www redirect before the root domain", async () => {
    const calls = stubVercel({
      [`GET ${WWW}`]: { body: { redirect: "yourname.com" } },
      [`DELETE ${WWW}`]: {},
      [REMOVE]: {},
    });
    expect(await removeDomainFromProject("yourname.com")).toEqual({ ok: true });
    expect(calls.map((c) => c.key)).toEqual([`GET ${WWW}`, `DELETE ${WWW}`, REMOVE]);
  });

  it("keeps a www domain that is not this domain's redirect", async () => {
    const calls = stubVercel({ [`GET ${WWW}`]: { body: { redirect: null } }, [REMOVE]: {} });
    await removeDomainFromProject("yourname.com");
    expect(calls.map((c) => c.key)).toEqual([`GET ${WWW}`, REMOVE]);
  });
});

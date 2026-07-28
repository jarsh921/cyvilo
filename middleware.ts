import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { RESERVED_SLUGS } from "@/lib/slug";

// Edge runtime: no `sharp`, no direct Postgres driver here. Custom-domain
// resolution below calls a narrow PostgREST RPC (public.resolve_domain_slug)
// over plain fetch, which is Edge-safe -- no KV cache layer yet; add one
// (Edge Config / Upstash Redis) once traffic volume makes the extra
// Supabase round-trip per request worth avoiding.
export async function middleware(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const hostname = host.split(":")[0];
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "";
  const url = request.nextUrl;

  // API routes are global/platform infrastructure, not per-tenant pages --
  // reachable identically from any host, never rewritten into /sites/[slug].
  if (url.pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  const isRootOrApp =
    !rootDomain || hostname === rootDomain || hostname === `www.${rootDomain}`;

  if (isRootOrApp) {
    // Dashboard/auth live on the root domain only -- this is the one
    // branch that needs a live Supabase session, so refresh it here.
    return refreshSession(request);
  }

  if (hostname.endsWith(`.${rootDomain}`)) {
    const slug = hostname.slice(0, -(rootDomain.length + 1));

    if (!slug || RESERVED_SLUGS.has(slug)) {
      return NextResponse.next();
    }

    const rewritten = url.clone();
    rewritten.pathname = `/sites/${slug}${url.pathname}`;
    const response = NextResponse.rewrite(rewritten);
    response.headers.set("x-tenant-slug", slug);
    return response;
  }

  // Arbitrary custom domain -- resolve against verified BYO domains.
  const slug = await resolveCustomDomainSlug(hostname);
  if (slug) {
    const rewritten = url.clone();
    rewritten.pathname = `/sites/${slug}${url.pathname}`;
    const response = NextResponse.rewrite(rewritten);
    response.headers.set("x-tenant-slug", slug);
    return response;
  }

  const notConfigured = url.clone();
  notConfigured.pathname = "/domain-not-configured";
  return NextResponse.rewrite(notConfigured);
}

async function resolveCustomDomainSlug(hostname: string): Promise<string | null> {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/resolve_domain_slug`,
      {
        method: "POST",
        headers: {
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ lookup_domain: hostname }),
      }
    );
    if (!res.ok) return null;
    const slug = await res.json();
    return typeof slug === "string" && slug ? slug : null;
  } catch {
    return null;
  }
}

function refreshSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Touching auth.getUser() is what actually refreshes the session cookie.
  // It's occasionally observed taking several seconds against Supabase's
  // auth server -- since this call's result isn't used for any access
  // decision here (nothing below gates on it), it's safe to cap the wait
  // and just let the request through unrefreshed if it's running long;
  // the next request tries again rather than every page load on the root
  // domain inheriting an unbounded worst case.
  return Promise.race([
    supabase.auth.getUser(),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ]).then(() => response);
}

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * - _next/static, _next/image (Next.js internals)
     * - favicon.ico, and files with an extension (static assets)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};

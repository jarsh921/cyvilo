-- Public-safe lookup for middleware's custom-domain resolution path.
-- Exposed via PostgREST RPC to the anon key: returns a slug only for
-- verified domains, nothing else about the domain/page/owner -- this is
-- deliberately the ONLY thing the anon key can learn about the domains
-- table, so middleware never needs the service-role key at the edge.
create or replace function public.resolve_domain_slug(lookup_domain text)
returns text
language sql
security definer
set search_path = public
stable
as $$
  select p.slug
  from public.domains d
  join public.pages p on p.id = d.page_id
  where d.domain = lookup_domain
    and d.verification_status = 'verified'
  limit 1;
$$;

grant execute on function public.resolve_domain_slug(text) to anon, authenticated;

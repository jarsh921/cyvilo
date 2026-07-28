-- The previous policy's subquery read public.links/public.pages directly,
-- but those tables' own RLS only lets the owner see rows -- so for an
-- anonymous visitor (auth.uid() is null) the subquery always saw zero
-- rows and every insert was silently rejected. A SECURITY DEFINER function
-- (same pattern as resolve_domain_slug) does the existence check with
-- elevated privileges and returns only a boolean, so RLS on the underlying
-- tables never blocks it and nothing extra is exposed.
create or replace function public.is_publishable_link(p_link_id uuid, p_page_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.links l
    join public.pages p on p.id = l.page_id
    where l.id = p_link_id and p.id = p_page_id and p.status = 'published'
  );
$$;

grant execute on function public.is_publishable_link(uuid, uuid) to anon, authenticated;

drop policy "link_clicks: insert for real links on published pages" on public.link_clicks;

create policy "link_clicks: insert for real links on published pages" on public.link_clicks
  for insert with check (public.is_publishable_link(link_id, page_id));

create table public.link_clicks (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.links(id) on delete cascade,
  page_id uuid not null references public.pages(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index link_clicks_link_id_idx on public.link_clicks (link_id);
create index link_clicks_page_id_created_at_idx on public.link_clicks (page_id, created_at);

alter table public.link_clicks enable row level security;

-- Anyone (anonymous tenant-page visitors) can record a click, but only for
-- a link that actually exists on a published page -- not free-form inserts.
-- Only the page owner can read their own click data back.
create policy "link_clicks: insert for real links on published pages" on public.link_clicks
  for insert with check (
    exists (
      select 1 from public.links l
      join public.pages p on p.id = l.page_id
      where l.id = link_id and p.id = page_id and p.status = 'published'
    )
  );

create policy "link_clicks: owner read" on public.link_clicks
  for select using (
    exists (select 1 from public.pages p where p.id = page_id and p.owner_id = auth.uid())
  );

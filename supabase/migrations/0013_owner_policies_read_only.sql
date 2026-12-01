-- Pages, photos, links and domains are written only by server code (dashboard
-- actions and the photo upload route), which checks ownership and uses the
-- service role. The original "for all" owner policies also let a signed-in user
-- write these rows straight through the public API, skipping the server's
-- checks: moderation, the 18+ rule, the link limit, domain verification and
-- suspensions. Owners keep read access; writes now go through the server only.
--
-- Apply AFTER the code that writes with the service role is deployed.

drop policy "pages: owner read/write" on public.pages;
create policy "pages: owner read" on public.pages
  for select using (auth.uid() = owner_id);

drop policy "assets: owner read/write via page" on public.assets;
create policy "assets: owner read via page" on public.assets
  for select using (exists (select 1 from public.pages p where p.id = page_id and p.owner_id = auth.uid()));

drop policy "links: owner read/write via page" on public.links;
create policy "links: owner read via page" on public.links
  for select using (exists (select 1 from public.pages p where p.id = page_id and p.owner_id = auth.uid()));

drop policy "domains: owner read/write via page" on public.domains;
create policy "domains: owner read via page" on public.domains
  for select using (exists (select 1 from public.pages p where p.id = page_id and p.owner_id = auth.uid()));

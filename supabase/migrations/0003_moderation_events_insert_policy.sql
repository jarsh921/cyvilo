-- moderation_events had only a SELECT policy from 0001_init.sql -- with RLS
-- enabled and no INSERT policy, every insert from the session-scoped client
-- (used by the dashboard actions and the photo upload route) was silently
-- rejected by RLS. Insert wasn't checking the error, so it failed silently.
create policy "moderation_events: owner insert via page" on public.moderation_events
  for insert with check (
    exists (select 1 from public.pages p where p.id = page_id and p.owner_id = auth.uid())
  );

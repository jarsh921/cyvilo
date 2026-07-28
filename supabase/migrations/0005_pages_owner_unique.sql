-- One page per creator for MVP; NULLs (the Phase 1 hand-seeded demo page)
-- are unaffected since Postgres unique constraints allow multiple NULLs.
alter table public.pages
  add constraint pages_owner_id_unique unique (owner_id);

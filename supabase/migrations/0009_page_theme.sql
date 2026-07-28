-- Theme selection is a curated preset id (validated against the app-level
-- registry in lib/themes/registry.ts, not a DB check constraint -- new
-- themes can ship without a migration). accent_color already exists and
-- doubles as the per-page override on top of the theme's default accent.
alter table public.pages
  add column theme text not null default 'editorial';

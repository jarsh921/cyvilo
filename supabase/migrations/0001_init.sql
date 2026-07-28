-- Core schema for the creator link-in-bio platform.
-- owner_id / profiles are nullable-friendly for now since Phase 1 seeds a
-- demo page before auth (Phase 2) exists; tighten to NOT NULL once signup ships.

create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete cascade,
  slug text not null unique,
  display_name text not null,
  tagline text,
  specialties text[] not null default '{}',
  status text not null default 'draft'
    check (status in ('draft', 'pending_review', 'published', 'rejected', 'suspended')),
  photo_asset_id uuid,
  accent_color text not null default '#c9622b',
  scrim_opacity_max numeric not null default 0.98,
  scrim_reach_pct numeric not null default 72,
  custom_domain_id uuid,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  blob_url text not null,
  width int not null,
  height int not null,
  avg_luminance_lower numeric,
  dominant_color text,
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

alter table public.pages
  add constraint pages_photo_asset_id_fkey
  foreign key (photo_asset_id) references public.assets(id) on delete set null;

create table public.links (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  label text not null,
  url text not null,
  sort_order int not null default 0,
  is_exclusive boolean not null default false,
  platform text,
  status text not null default 'approved'
    check (status in ('approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.moderation_events (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  subject_type text not null
    check (subject_type in ('photo', 'display_name', 'tagline', 'specialty', 'link_label')),
  subject_id uuid,
  provider text not null,
  decision text not null check (decision in ('approved', 'rejected')),
  reason text,
  confidence numeric,
  raw_response jsonb,
  created_at timestamptz not null default now()
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  plan text not null check (plan in ('subdomain', 'custom_domain')),
  status text not null default 'incomplete',
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.domains (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  domain text not null unique,
  type text not null default 'byo' check (type in ('byo')),
  vercel_domain_id text,
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'verified', 'failed')),
  dns_instructions jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.pages
  add constraint pages_custom_domain_id_fkey
  foreign key (custom_domain_id) references public.domains(id) on delete set null;

create index pages_slug_idx on public.pages (slug);
create index links_page_id_idx on public.links (page_id);
create index moderation_events_page_id_idx on public.moderation_events (page_id);
create index domains_domain_idx on public.domains (domain);

-- Row Level Security: owners manage their own rows via session auth.
-- The public tenant-render path reads through a service-role server client
-- (anonymous visitors have no session) and filters status/subscription itself.

alter table public.profiles enable row level security;
alter table public.pages enable row level security;
alter table public.assets enable row level security;
alter table public.links enable row level security;
alter table public.subscriptions enable row level security;
alter table public.domains enable row level security;
alter table public.moderation_events enable row level security;

create policy "profiles: owner read/write" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "pages: owner read/write" on public.pages
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "assets: owner read/write via page" on public.assets
  for all using (exists (select 1 from public.pages p where p.id = page_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.pages p where p.id = page_id and p.owner_id = auth.uid()));

create policy "links: owner read/write via page" on public.links
  for all using (exists (select 1 from public.pages p where p.id = page_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.pages p where p.id = page_id and p.owner_id = auth.uid()));

create policy "subscriptions: owner read" on public.subscriptions
  for select using (auth.uid() = owner_id);

create policy "domains: owner read/write via page" on public.domains
  for all using (exists (select 1 from public.pages p where p.id = page_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.pages p where p.id = page_id and p.owner_id = auth.uid()));

create policy "moderation_events: owner read via page" on public.moderation_events
  for select using (exists (select 1 from public.pages p where p.id = page_id and p.owner_id = auth.uid()));

-- Referral program: every creator gets a stable referral_code (independent
-- of their page slug, which can change). Referring someone who completes
-- their first paid month earns the referrer one stacked 50%-off-next-month
-- credit (pending_discount_months); the referred creator gets 50% off their
-- own first month, redeemable once (referral_discount_redeemed).

alter table public.profiles
  add column referral_code text unique,
  add column referred_by uuid references public.profiles(id) on delete set null,
  add column pending_discount_months int not null default 0,
  add column referral_discount_redeemed boolean not null default false;

-- Backfill + auto-generate referral codes for future signups.
update public.profiles
  set referral_code = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
  where referral_code is null;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, referral_code)
  values (
    new.id,
    new.email,
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Append-only audit log of who referred whom and when the referrer's
-- credit was granted -- not used for the actual discount bookkeeping
-- (pending_discount_months is), just for support/debugging visibility.
create table public.referral_events (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.profiles(id) on delete cascade,
  referred_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index referral_events_referrer_id_idx on public.referral_events (referrer_id);

alter table public.referral_events enable row level security;

create policy "referral_events: referrer can read own" on public.referral_events
  for select using (auth.uid() = referrer_id);

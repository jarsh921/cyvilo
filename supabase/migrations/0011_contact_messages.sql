-- Public "contact us" form on the marketing site (no auth required). Rows
-- are written regardless of whether the Resend send succeeds, so a
-- submission is never silently lost even if email delivery is down --
-- also doubles as the source table for IP-based rate limiting, the same
-- pattern moderation_events uses for per-page rate limiting.

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  ip text,
  from_email text not null,
  subject text not null,
  message text not null,
  attachment_count int not null default 0,
  email_status text not null check (email_status in ('sent', 'failed', 'not_configured')),
  email_error text
);

create index contact_messages_ip_created_at_idx on public.contact_messages (ip, created_at);

alter table public.contact_messages enable row level security;

-- Written exclusively via the service-role client from the contact form's
-- server action (unauthenticated visitors have no session) -- no policies
-- means no anon/authenticated access at all, which is what we want here.

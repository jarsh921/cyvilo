-- Consolidating to a single subscription price/plan ("standard") rather
-- than separate subdomain/custom_domain tiers. Custom domains are now
-- available to any active subscriber regardless of plan value; the old
-- values stay valid on the constraint so existing rows don't need backfill.
alter table public.subscriptions drop constraint if exists subscriptions_plan_check;
alter table public.subscriptions
  add constraint subscriptions_plan_check
  check (plan in ('subdomain', 'custom_domain', 'standard'));

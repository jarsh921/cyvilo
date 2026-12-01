-- Profile rows are created by the handle_new_user trigger and changed only by
-- server code using the service role (referrals, Stripe webhook). Owners need
-- read access only: the original "for all" policy also let a signed-in user set
-- their own referral credit and discount fields through the public API.

drop policy "profiles: owner read/write" on public.profiles;

create policy "profiles: owner read" on public.profiles
  for select using (auth.uid() = id);

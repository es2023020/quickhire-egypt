-- Phase 0: stop deciding "is this an admin" from a field the user can write.
--
-- Four tables asked the question this way:
--     (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
-- Any signed-in user can set user_metadata on their own account, so an employer
-- could make itself an admin and read every candidate record. The applications
-- table already used public.has_role(auth.uid(), 'admin'), which reads the
-- server-owned user_roles table. These policies now do the same.

-- employers
drop policy if exists "employers read own record" on public.employers;
create policy "employers read own record" on public.employers
  for select to authenticated
  using (auth.uid() = auth_user_id or public.has_role(auth.uid(), 'admin'));

drop policy if exists "admin manage employers" on public.employers;
create policy "admin manage employers" on public.employers
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- waves
drop policy if exists "admin manage waves" on public.waves;
create policy "admin manage waves" on public.waves
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- ambassadors
drop policy if exists "admin manage ambassadors" on public.ambassadors;
create policy "admin manage ambassadors" on public.ambassadors
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- referral_payouts
drop policy if exists "admin manage referral_payouts" on public.referral_payouts;
create policy "admin manage referral_payouts" on public.referral_payouts
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- Check: this must return no rows. If it does return rows, something still
-- trusts user_metadata and the hole is not closed.
select schemaname, tablename, policyname
from pg_policies
where schemaname = 'public'
  and (qual like '%user_metadata%' or with_check like '%user_metadata%');

-- QuickHire Egypt - the whole database setup in one file.
--
-- Paste this into the Supabase SQL editor and run it. It is safe to run on top of
-- a partial run, safe to run twice, and it does not assume anything that is not
-- in this file.
--
-- What it does, in order:
--   1. rate limiting (counters table + two functions)
--   2. one admin check, defined here, and the four policies that use it
--   3. the newsletter subscriber list
--   4. checks at the end that must come back empty
--
-- Why there is no has_role() here: the Atlas project has that helper and this one
-- does not, which is what made the last file fail with 42883. QuickHire decides
-- "is this an admin" from app_metadata.role, which only the service role can
-- write, so a signed-in user cannot grant it to themselves. That is the same
-- check the admin console and the API already rely on today.


-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Rate limiting
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.rate_limit_counters (
  bucket_key   text        not null,
  window_start timestamptz not null,
  hits         integer     not null default 0,
  primary key (bucket_key, window_start)
);

create index if not exists rate_limit_counters_window_idx
  on public.rate_limit_counters (window_start);

alter table public.rate_limit_counters enable row level security;
revoke all on public.rate_limit_counters from anon, authenticated;

create or replace function public.bump_rate_limit(
  p_key text,
  p_window_seconds integer,
  p_limit integer
)
returns table (allowed boolean, hits integer, retry_after integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits integer;
begin
  insert into public.rate_limit_counters (bucket_key, window_start, hits)
  values (p_key, v_window, 1)
  on conflict (bucket_key, window_start)
  do update set hits = public.rate_limit_counters.hits + 1
  returning public.rate_limit_counters.hits into v_hits;

  return query
    select v_hits <= p_limit,
           v_hits,
           greatest(1, ceil(extract(epoch from (v_window + make_interval(secs => p_window_seconds) - now())))::integer);
end;
$$;

revoke all on function public.bump_rate_limit(text, integer, integer) from anon, authenticated;

create or replace function public.prune_rate_limit_counters()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.rate_limit_counters where window_start < now() - interval '1 day';
$$;

revoke all on function public.prune_rate_limit_counters() from anon, authenticated;


-- ─────────────────────────────────────────────────────────────────────────────
-- 2. One admin check, then the four policies that were trusting user_metadata
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.is_quickhire_admin()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

grant execute on function public.is_quickhire_admin() to authenticated, service_role;

-- Each table is only touched if it exists, so a partial schema cannot stop the run.
do $$
begin
  if to_regclass('public.employers') is not null then
    drop policy if exists "employers read own record" on public.employers;
    create policy "employers read own record" on public.employers
      for select to authenticated
      using (auth.uid() = auth_user_id or public.is_quickhire_admin());

    drop policy if exists "admin manage employers" on public.employers;
    create policy "admin manage employers" on public.employers
      for all to authenticated
      using (public.is_quickhire_admin())
      with check (public.is_quickhire_admin());
  end if;

  if to_regclass('public.waves') is not null then
    drop policy if exists "admin manage waves" on public.waves;
    create policy "admin manage waves" on public.waves
      for all to authenticated
      using (public.is_quickhire_admin())
      with check (public.is_quickhire_admin());
  end if;

  if to_regclass('public.ambassadors') is not null then
    drop policy if exists "admin manage ambassadors" on public.ambassadors;
    create policy "admin manage ambassadors" on public.ambassadors
      for all to authenticated
      using (public.is_quickhire_admin())
      with check (public.is_quickhire_admin());
  end if;

  if to_regclass('public.referral_payouts') is not null then
    drop policy if exists "admin manage referral_payouts" on public.referral_payouts;
    create policy "admin manage referral_payouts" on public.referral_payouts
      for all to authenticated
      using (public.is_quickhire_admin())
      with check (public.is_quickhire_admin());
  end if;
end $$;


-- ─────────────────────────────────────────────────────────────────────────────
-- 3. The newsletter subscriber list
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.newsletter_subscribers (
  email           text primary key,
  status          text not null default 'pending'
                  check (status in ('pending', 'confirmed', 'unsubscribed')),
  source          text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  confirmed_at    timestamptz,
  unsubscribed_at timestamptz
);

create index if not exists newsletter_subscribers_status_idx
  on public.newsletter_subscribers (status);

alter table public.newsletter_subscribers enable row level security;
revoke all on public.newsletter_subscribers from anon, authenticated;


-- ─────────────────────────────────────────────────────────────────────────────
-- 4. Checks. All three must return zero rows.
-- ─────────────────────────────────────────────────────────────────────────────

-- (a) No policy may still decide admin from user_metadata.
select 'policy trusts user_metadata' as problem, schemaname, tablename, policyname
from pg_policies
where schemaname = 'public'
  and (qual like '%user_metadata%' or with_check like '%user_metadata%');

-- (b) A browser must not be able to read the subscriber list or the counters.
select 'browser can reach a private table' as problem, grantee, table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('newsletter_subscribers', 'rate_limit_counters')
  and grantee in ('anon', 'authenticated');

-- (c) The three things this file creates must exist.
select 'missing object' as problem, missing.name
from (
  select 'public.rate_limit_counters' as name
  union all select 'public.newsletter_subscribers'
  union all select 'public.bump_rate_limit(text, integer, integer)'
  union all select 'public.is_quickhire_admin()'
) as missing
where (missing.name like '%(%' and to_regprocedure(missing.name) is null)
   or (missing.name not like '%(%' and to_regclass(missing.name) is null);

-- QuickHire Egypt - the whole database setup in one file.
--
-- Paste into the Supabase SQL editor and run. Safe on top of a partial run, safe
-- to run twice, and it does not assume a column, a table or a function that is
-- not created in this file.
--
-- Order:
--   1. rate limiting (counters table + two functions), locked down from PUBLIC too
--   2. one admin check, defined here
--   3. the four admin policies, created only for tables that exist
--   4. the newsletter subscriber list
--   5. checks that must come back empty
--
-- There is no has_role() here on purpose: this project does not have it, which is
-- what produced 42883 last time. QuickHire decides "is this an admin" from
-- app_metadata.role, which only the service role can write.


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
revoke all on public.rate_limit_counters from public, anon, authenticated;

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

create or replace function public.prune_rate_limit_counters()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.rate_limit_counters where window_start < now() - interval '1 day';
$$;

-- New functions are executable by PUBLIC unless told otherwise, and PostgREST
-- exposes this schema, so anon could otherwise call the prune and wipe counters.
revoke all on function public.bump_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.prune_rate_limit_counters() from public, anon, authenticated;


-- ─────────────────────────────────────────────────────────────────────────────
-- 2. The admin check
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.is_quickhire_admin()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

revoke all on function public.is_quickhire_admin() from public, anon;
grant execute on function public.is_quickhire_admin() to authenticated, service_role;


-- ─────────────────────────────────────────────────────────────────────────────
-- 3. Remove every policy that decides admin from user_metadata, whatever it is
--    called and whatever table it sits on. Discovered by query, never guessed.
-- ─────────────────────────────────────────────────────────────────────────────

do $$
declare
  r record;
  dropped integer := 0;
begin
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and (qual like '%user_metadata%' or with_check like '%user_metadata%')
  loop
    begin
      execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
      dropped := dropped + 1;
      raise notice 'dropped policy "%" on %.%', r.policyname, r.schemaname, r.tablename;
    exception when others then
      raise notice 'could not drop policy "%" on %.%: %', r.policyname, r.schemaname, r.tablename, sqlerrm;
    end;
  end loop;
  raise notice 'policies removed: %', dropped;
end $$;


-- ─────────────────────────────────────────────────────────────────────────────
-- 4. Admin policies, only for tables that exist, each one isolated so a failure
--    cannot abort the rest of the file.
-- ─────────────────────────────────────────────────────────────────────────────

do $$
begin
  if to_regclass('public.employers') is not null then
    begin
      drop policy if exists "admin manage employers" on public.employers;
      create policy "admin manage employers" on public.employers
        for all to authenticated
        using (public.is_quickhire_admin())
        with check (public.is_quickhire_admin());
      raise notice 'employers: admin policy in place';
    exception when others then
      raise notice 'employers: skipped - %', sqlerrm;
    end;
  else
    raise notice 'employers: table not present, skipped';
  end if;

  if to_regclass('public.waves') is not null then
    begin
      drop policy if exists "admin manage waves" on public.waves;
      create policy "admin manage waves" on public.waves
        for all to authenticated
        using (public.is_quickhire_admin())
        with check (public.is_quickhire_admin());
      raise notice 'waves: admin policy in place';
    exception when others then
      raise notice 'waves: skipped - %', sqlerrm;
    end;
  else
    raise notice 'waves: table not present, skipped';
  end if;

  if to_regclass('public.ambassadors') is not null then
    begin
      drop policy if exists "admin manage ambassadors" on public.ambassadors;
      create policy "admin manage ambassadors" on public.ambassadors
        for all to authenticated
        using (public.is_quickhire_admin())
        with check (public.is_quickhire_admin());
      raise notice 'ambassadors: admin policy in place';
    exception when others then
      raise notice 'ambassadors: skipped - %', sqlerrm;
    end;
  else
    raise notice 'ambassadors: table not present, skipped';
  end if;

  if to_regclass('public.referral_payouts') is not null then
    begin
      drop policy if exists "admin manage referral_payouts" on public.referral_payouts;
      create policy "admin manage referral_payouts" on public.referral_payouts
        for all to authenticated
        using (public.is_quickhire_admin())
        with check (public.is_quickhire_admin());
      raise notice 'referral_payouts: admin policy in place';
    exception when others then
      raise notice 'referral_payouts: skipped - %', sqlerrm;
    end;
  else
    raise notice 'referral_payouts: table not present, skipped';
  end if;
end $$;


-- ─────────────────────────────────────────────────────────────────────────────
-- 5. The newsletter subscriber list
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
revoke all on public.newsletter_subscribers from public, anon, authenticated;


-- ─────────────────────────────────────────────────────────────────────────────
-- 6. Checks. Every query below should return no rows. A row is a fact, not a
--    failure of the run: it tells us exactly what is still open.
-- ─────────────────────────────────────────────────────────────────────────────

-- (a) Policies that still decide admin from user_metadata.
select 'policy trusts user_metadata' as problem, schemaname, tablename, policyname
from pg_policies
where schemaname = 'public'
  and (qual like '%user_metadata%' or with_check like '%user_metadata%');

-- (b) Functions in public that PUBLIC or anon can execute.
select 'function executable by public or anon' as problem,
       p.proname,
       pg_get_function_identity_arguments(p.oid) as arguments,
       case
         when has_function_privilege('anon', p.oid, 'EXECUTE') then 'anon'
         when p.proacl is null then 'PUBLIC (default)'
         when exists (select 1 from aclexplode(p.proacl) a where a.grantee = 0 and a.privilege_type = 'EXECUTE') then 'PUBLIC'
         else 'unknown'
       end as granted_to
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and (
    has_function_privilege('anon', p.oid, 'EXECUTE')
    or p.proacl is null
    or exists (select 1 from aclexplode(p.proacl) a where a.grantee = 0 and a.privilege_type = 'EXECUTE')
  )
order by p.proname;

-- (c) A browser must not be able to read the subscriber list or the counters.
select 'browser can reach a private table' as problem, grantee, table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('newsletter_subscribers', 'rate_limit_counters')
  and grantee in ('anon', 'authenticated');

-- (d) Anything this file was supposed to create but did not.
select 'missing object' as problem, missing.name
from (
  select 'public.rate_limit_counters' as name
  union all select 'public.newsletter_subscribers'
  union all select 'public.bump_rate_limit(text, integer, integer)'
  union all select 'public.prune_rate_limit_counters()'
  union all select 'public.is_quickhire_admin()'
) as missing
where (missing.name like '%(%' and to_regprocedure(missing.name) is null)
   or (missing.name not like '%(%' and to_regclass(missing.name) is null);

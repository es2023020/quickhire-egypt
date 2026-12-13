-- QuickHire Egypt - the hire billing ledger.
--
-- Paste into the Supabase SQL editor and run. Idempotent, guarded, safe on a
-- database that already has data. Every check at the end must come back empty.
--
-- The shape, and why:
--   billing_prices     the price in force, per company when one negotiates,
--                      otherwise the default row (employer_id null). A new price
--                      is a new row with a later effective_from; nothing is edited.
--   hire_charges       one row per hire, carrying the amount that was in force on
--                      the day of the hire. The amount is stored, never looked up
--                      later, so changing a price never rewrites history.
--   billing_payments   every payment, full or partial, as its own row. A
--                      correction is a new row, never an edit of an old one.
--
-- Money is integer minor units (piastres), never floating point. One currency for
-- now, with the column there for later.
--
-- Admin only: RLS on, no policies, anon and authenticated revoked. The admin
-- screens read it through the service role behind an admin check.


-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Prices
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.billing_prices (
  id             uuid primary key default gen_random_uuid(),
  employer_id    uuid references public.employers(id) on delete cascade,
  amount_minor   bigint not null check (amount_minor >= 0),
  currency       text not null default 'EGP',
  effective_from timestamptz not null default now(),
  note           text,
  created_at     timestamptz not null default now()
);

create index if not exists billing_prices_lookup_idx
  on public.billing_prices (employer_id, effective_from desc);

alter table public.billing_prices enable row level security;
revoke all on public.billing_prices from public, anon, authenticated;


-- ─────────────────────────────────────────────────────────────────────────────
-- 2. Charges, one per hire
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.hire_charges (
  id             uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.applications(id) on delete cascade,
  employer_id    uuid references public.employers(id) on delete set null,
  offer_id       uuid references public.offers(id) on delete set null,
  company_name   text not null,
  amount_minor   bigint not null check (amount_minor >= 0),
  currency       text not null default 'EGP',
  charged_on     date not null default current_date,
  price_note     text,
  created_at     timestamptz not null default now()
);

create index if not exists hire_charges_employer_idx on public.hire_charges (employer_id, charged_on desc);
create index if not exists hire_charges_date_idx on public.hire_charges (charged_on desc);

alter table public.hire_charges enable row level security;
revoke all on public.hire_charges from public, anon, authenticated;


-- ─────────────────────────────────────────────────────────────────────────────
-- 3. Payments
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.billing_payments (
  id          uuid primary key default gen_random_uuid(),
  charge_id   uuid not null references public.hire_charges(id) on delete cascade,
  amount_minor bigint not null check (amount_minor > 0),
  paid_on     date not null default current_date,
  reference   text,
  recorded_by uuid,
  created_at  timestamptz not null default now()
);

create index if not exists billing_payments_charge_idx on public.billing_payments (charge_id, paid_on);

alter table public.billing_payments enable row level security;
revoke all on public.billing_payments from public, anon, authenticated;


-- ─────────────────────────────────────────────────────────────────────────────
-- 4. Status follows from the payments, it is never set by hand
-- ─────────────────────────────────────────────────────────────────────────────

create or replace view public.hire_charge_status as
select
  c.id,
  c.application_id,
  c.employer_id,
  c.company_name,
  c.currency,
  c.amount_minor,
  c.charged_on,
  coalesce(p.paid_minor, 0) as paid_minor,
  c.amount_minor - coalesce(p.paid_minor, 0) as outstanding_minor,
  case
    when coalesce(p.paid_minor, 0) >= c.amount_minor then 'settled'
    when coalesce(p.paid_minor, 0) > 0 then 'part_paid'
    else 'due'
  end as status,
  (current_date - c.charged_on) as age_days
from public.hire_charges c
left join (
  select charge_id, sum(amount_minor) as paid_minor
  from public.billing_payments
  group by charge_id
) p on p.charge_id = c.id;

revoke all on public.hire_charge_status from public, anon, authenticated;


-- ─────────────────────────────────────────────────────────────────────────────
-- 5. The price in force at a moment, so a hire can be charged correctly
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.price_in_force(p_employer_id uuid, p_at timestamptz default now())
returns table (amount_minor bigint, currency text, note text)
language sql
stable
security definer
set search_path = public
as $$
  select p.amount_minor, p.currency, p.note
  from public.billing_prices p
  where p.effective_from <= p_at
    and (p.employer_id = p_employer_id or p.employer_id is null)
  order by (p.employer_id is not null) desc, p.effective_from desc
  limit 1;
$$;

revoke all on function public.price_in_force(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.price_in_force(uuid, timestamptz) to service_role;


-- ─────────────────────────────────────────────────────────────────────────────
-- 6. Checks. All must return no rows.
-- ─────────────────────────────────────────────────────────────────────────────

-- (a) Nothing in the ledger is reachable from a browser.
select 'browser can reach the ledger' as problem, grantee, table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('billing_prices', 'hire_charges', 'billing_payments', 'hire_charge_status')
  and grantee in ('anon', 'authenticated');

-- (b) The objects this file creates exist.
select 'missing object' as problem, missing.name
from (
  select 'public.billing_prices' as name
  union all select 'public.hire_charges'
  union all select 'public.billing_payments'
  union all select 'public.hire_charge_status'
  union all select 'public.price_in_force(uuid, timestamp with time zone)'
) as missing
where (missing.name like '%(%' and to_regprocedure(missing.name) is null)
   or (missing.name not like '%(%' and to_regclass(missing.name) is null);

-- (c) No charge may be overpaid without it being visible.
select 'charge overpaid' as problem, id, amount_minor, paid_minor, outstanding_minor
from public.hire_charge_status
where outstanding_minor < 0;

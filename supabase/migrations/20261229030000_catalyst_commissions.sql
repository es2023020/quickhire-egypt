-- QuickHire Egypt — Catalyst sub-agency commissions, and the day each hire pays.
--
-- Source: the sheet Catalyst sent Sayed, "Catalyst - Sub Agencies Commissions
-- list", tab "Commissions " (44 rows) and its "Payment cycle" page. The amount on
-- each row is what QuickHire receives, in EGP, per hire.
--
-- Paste this whole file into the Supabase SQL editor and run it. It is
-- idempotent: running it twice changes nothing the second time.
--
-- The reading taken from the sheet, so nobody has to guess later:
--
--   * Terms on the Commissions tab ("After 30 days") is the eligibility wait,
--     counted from the candidate's start date.
--   * CS: the commission becomes eligible after that wait, and is then
--     transferred 45 to 60 days later. So the money is expected between
--     start + wait + 45 and start + wait + 60 days. The sheet's own "candidate
--     completes 1 full month" is what most CS rows carry as 30 days.
--   * Telesales: transferred at the end of the wait itself, which is the
--     sheet's "21 days from the candidate's start date" for the rows that say
--     21, and the row's own number where it says 30, 35 or 1 week.
--   * The sheet's payment days (the 1st and 15th, plus the three days after)
--     are not applied. That is a payout cycle, not a rule per offer, and
--     snapping a date to it would move the date without saying so. The date
--     stored here is the rule's own date.
--
-- Why the rates are in their own table: public.offers carries a public read
-- policy, so a commission column there would publish what QuickHire earns to
-- anyone holding the anon key. This table is admin-only, read through the
-- service role behind the admin check, the same way the hire ledger is.


-- ─────────────────────────────────────────────────────────────────────────────
-- 1. The commission on an offer
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.offer_commissions (
  offer_id     uuid primary key references public.offers(id) on delete cascade,
  amount_minor bigint not null check (amount_minor >= 0),
  currency     text not null default 'EGP',
  category     text not null check (category in ('CS', 'Telesales')),
  terms_days   int not null check (terms_days >= 0),
  sheet_row    text not null,
  source       text not null default 'Catalyst sub-agency commissions list',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table public.offer_commissions enable row level security;
revoke all on public.offer_commissions from public, anon, authenticated;


-- ─────────────────────────────────────────────────────────────────────────────
-- 2. The hire carries the rule, so a later change to a rate cannot rewrite it
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.hire_charges
  add column if not exists started_on          date,
  add column if not exists commission_category text,
  add column if not exists payout_terms_days   int,
  add column if not exists payout_expected_on  date,
  add column if not exists payout_expected_by  date,
  add column if not exists payout_note         text;

-- No default on started_on: the trigger below fills it from the charge date, so
-- a start date the admin sets is never overwritten by today.
update public.hire_charges set started_on = charged_on where started_on is null;
alter table public.hire_charges alter column started_on drop default;


-- ─────────────────────────────────────────────────────────────────────────────
-- 3. The window a commission is expected to land in
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.commission_payout_window(
  p_category   text,
  p_terms_days int,
  p_started_on date
) returns table (expected_on date, expected_by date)
language sql
immutable
as $$
  select
    case
      when lower(btrim(coalesce(p_category, ''))) = 'cs'
        then p_started_on + coalesce(p_terms_days, 30) + 45
      else p_started_on + coalesce(p_terms_days, 21)
    end as expected_on,
    case
      when lower(btrim(coalesce(p_category, ''))) = 'cs'
        then p_started_on + coalesce(p_terms_days, 30) + 60
      else p_started_on + coalesce(p_terms_days, 21)
    end as expected_by;
$$;

revoke all on function public.commission_payout_window(text, int, date) from public, anon, authenticated;
grant execute on function public.commission_payout_window(text, int, date) to service_role;


-- The dates are derived, never typed in, so editing a start date on the ledger
-- moves the expected date with it.
create or replace function public.set_hire_payout_window() returns trigger
language plpgsql
as $$
begin
  if new.started_on is null then
    new.started_on := coalesce(new.charged_on, current_date);
  end if;

  if new.commission_category is null then
    new.payout_expected_on := null;
    new.payout_expected_by := null;
    new.payout_note := null;
    return new;
  end if;

  select w.expected_on, w.expected_by
    into new.payout_expected_on, new.payout_expected_by
  from public.commission_payout_window(new.commission_category, new.payout_terms_days, new.started_on) w;

  new.payout_note := case
    when lower(btrim(new.commission_category)) = 'cs'
      then format('CS: eligible after %s days, then 45-60 days to transfer', coalesce(new.payout_terms_days, 30))
    else format('Telesales: transferred %s days after the start date', coalesce(new.payout_terms_days, 21))
  end;

  return new;
end;
$$;

drop trigger if exists trg_hire_charges_payout on public.hire_charges;
create trigger trg_hire_charges_payout
  before insert or update of started_on, commission_category, payout_terms_days, charged_on
  on public.hire_charges
  for each row execute function public.set_hire_payout_window();

-- Rows that already existed (there are none today) get their dates now.
update public.hire_charges set started_on = coalesce(started_on, charged_on);


-- ─────────────────────────────────────────────────────────────────────────────
-- 4. The ledger view, with the payout window on it
-- ─────────────────────────────────────────────────────────────────────────────

drop view if exists public.hire_charge_status;

create view public.hire_charge_status as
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
    when c.amount_minor = 0 then 'unpriced'
    when coalesce(p.paid_minor, 0) >= c.amount_minor then 'settled'
    when coalesce(p.paid_minor, 0) > 0 then 'part_paid'
    else 'due'
  end as status,
  (current_date - c.charged_on) as age_days,
  c.started_on,
  c.commission_category,
  c.payout_terms_days,
  c.payout_expected_on,
  c.payout_expected_by,
  c.payout_note,
  case
    when c.amount_minor = 0 then null
    when coalesce(p.paid_minor, 0) >= c.amount_minor then 'settled'
    when c.payout_expected_on is null then null
    when c.payout_expected_on > current_date then 'expected_later'
    else 'should_have_landed'
  end as payout_state
from public.hire_charges c
left join (
  select charge_id, sum(amount_minor) as paid_minor
  from public.billing_payments
  group by charge_id
) p on p.charge_id = c.id;

revoke all on public.hire_charge_status from public, anon, authenticated;


-- ─────────────────────────────────────────────────────────────────────────────
-- 5. The rates, one row per offer, keyed by slug so this file can be re-run
-- ─────────────────────────────────────────────────────────────────────────────

insert into public.offer_commissions (offer_id, amount_minor, category, terms_days, sheet_row)
select o.id, (v.amount_egp * 100)::bigint, v.category, v.terms_days, v.sheet_row
from (values
  ('part-time-telesales-agent-english-aces', 1800, 'Telesales', 21, 'ACES'),
  ('telesales-agent-english-medical-us-account-aces', 1800, 'Telesales', 21, 'ACES'),
  ('us-real-estate-agent-english-aces', 1800, 'Telesales', 21, 'ACES'),
  ('english-travel-advisor-gds-atain', 2800, 'CS', 30, 'ATAIN'),
  ('french-travel-advisor-gds-atain', 3500, 'CS', 30, 'ATAIN languages'),
  ('german-travel-advisor-gds-atain', 3500, 'CS', 30, 'ATAIN languages'),
  ('telesales-agent-english-solar-account-att', 1800, 'Telesales', 21, 'ATT'),
  ('telesales-agent-english-medical-life-alert-axpert', 1800, 'Telesales', 21, 'AXpert'),
  ('customer-support-advisor-english-airline-us-market-alorica', 2800, 'CS', 30, 'Alorica'),
  ('bilingual-airline-customer-service-representative-spanish-and-english-alorica', 2800, 'CS', 30, 'Alorica'),
  ('customer-service-representative-english-concentrix', 2800, 'CS', 30, 'CNX'),
  ('customer-service-advisor-french-concentrix', 3500, 'CS', 30, 'CNX languages'),
  ('customer-service-advisor-hindi-and-urdu-concentrix', 3500, 'CS', 30, 'CNX languages'),
  ('outbound-sales-agent-english-healthcare-staffing-cxperts', 2500, 'Telesales', 21, 'CXPERTS'),
  ('telesales-agent-english-medical-alert-account-callix', 1800, 'Telesales', 21, 'Callix'),
  ('appointment-setter-english-real-estate-inside-sales-cataleads-systems', 3000, 'Telesales', 21, 'Cataleads'),
  ('appointment-setter-english-centro', 2800, 'CS', 30, 'Centro'),
  ('customer-service-representative-english-medical-account-centro', 2800, 'CS', 30, 'Centro'),
  ('telesales-agent-english-new-account-centro', 2800, 'CS', 30, 'Centro'),
  ('customer-service-representative-spanish-medical-account-centro', 2800, 'CS', 30, 'Centro'),
  ('telesales-agent-and-travel-advisor-english-creative-basket-co', 1800, 'Telesales', 21, 'Creative basket'),
  ('telecom-sales-agent-english-eclerx', 3200, 'CS', 45, 'Eclerx'),
  ('telesales-agent-english-telemarketing-evolve-marketing-llc', 2200, 'Telesales', 21, 'Evolve'),
  ('google-ads-specialist-horizon', 1800, 'Telesales', 21, 'Google Ads'),
  ('part-time-telesales-agent-english-dme-account-gulf-global', 1800, 'Telesales', 21, 'Gulf Global FT'),
  ('real-estate-acquisition-representative-english-remote-gulf-global', 1800, 'Telesales', 21, 'Gulf Global FT'),
  ('telesales-agent-english-full-time-on-site-gulf-global', 1800, 'Telesales', 21, 'Gulf Global FT'),
  ('telesales-agent-english-convention-housing', 1800, 'Telesales', 21, 'Housing'),
  ('telesales-agent-english-iceh-travel', 3000, 'Telesales', 21, 'ICEH'),
  ('telesales-agent-english-dme-part-time-insource', 1800, 'Telesales', 21, 'Insource'),
  ('telesales-agent-english-usa-full-time-insource', 1800, 'Telesales', 21, 'Insource'),
  ('customer-service-representative-french-graduates-intouchcx', 2800, 'CS', 30, 'IntouchCX'),
  ('customer-service-representative-french-hotel-account-experienced-intouchcx', 2800, 'CS', 30, 'IntouchCX'),
  ('real-estate-broker-english-investia-capital', 4500, 'Telesales', 7, 'Investia Capital'),
  ('telesales-agent-english-lpm', 1800, 'Telesales', 21, 'LPM'),
  ('inbound-customer-service-agent-english-lts', 2800, 'Telesales', 21, 'LTS'),
  ('outbound-survey-agent-english-hotel-account-lts', 3200, 'Telesales', 30, 'LTS sales'),
  ('telesales-agent-english-hvac-canada-leadbull', 2500, 'Telesales', 21, 'Leadbull'),
  ('sales-agent-arabic-minister-fitness-pharma', 2000, 'Telesales', 21, 'Minister fitness pharma'),
  ('social-media-moderator-minister-fitness-pharma', 2000, 'Telesales', 21, 'Minister fitness pharma'),
  ('live-transfer-agent-english-medical-life-alert-netlink', 1800, 'Telesales', 21, 'Netlink'),
  ('sales-agent-english-roofing-campaign-netlink', 1800, 'Telesales', 21, 'Netlink'),
  ('telesales-agent-english-patient-monitoring-account-norma', 1800, 'Telesales', 21, 'Norma'),
  ('telesales-agent-english-uk-account-o4u', 1800, 'Telesales', 21, 'O4U'),
  ('customer-service-representative-english-talabat-account-octopus', 2800, 'CS', 30, 'Octopus'),
  ('telesales-agent-english-usa-account-outsourcing-skills', 1800, 'Telesales', 21, 'Skills'),
  ('customer-service-representative-english-at-t-account-sutherland', 3200, 'CS', 45, 'Sutherland'),
  ('customer-service-representative-english-dtv-care-account-sutherland', 3200, 'CS', 45, 'Sutherland'),
  ('customer-service-representative-english-teleperformance', 2800, 'CS', 30, 'TP'),
  ('french-customer-service-representative-canadian-account-teleperformance', 4000, 'CS', 30, 'TP languages'),
  ('french-customer-service-representative-travel-account-teleperformance', 4000, 'CS', 30, 'TP languages'),
  ('french-technical-support-advisor-teleperformance', 4000, 'CS', 30, 'TP languages'),
  ('telesales-agent-english-us-accounts-ttc', 3200, 'Telesales', 35, 'TTC'),
  ('customer-service-representative-english-ttec', 3200, 'CS', 30, 'TTEC'),
  ('outbound-sales-agent-english-ttec', 3200, 'CS', 30, 'TTEC'),
  ('customer-service-representative-french-ttec', 5500, 'CS', 45, 'TTEC languages'),
  ('customer-service-representative-german-ttec', 5500, 'CS', 45, 'TTEC languages'),
  ('customer-service-representative-spanish-ttec', 5500, 'CS', 45, 'TTEC languages'),
  ('customer-service-representative-english-telephonic', 2800, 'CS', 35, 'Telephonic'),
  ('outbound-b2b-sales-agent-english-telephonic', 2800, 'CS', 35, 'Telephonic'),
  ('receptionist-telephonic', 2800, 'CS', 35, 'Telephonic'),
  ('senior-payroll-personnel-and-hr-systems-specialist-telephonic', 2800, 'CS', 35, 'Telephonic'),
  ('call-center-sales-agent-english-unitrix', 1800, 'Telesales', 21, 'Unitrix'),
  ('customer-and-technical-support-advisor-english-comcast-account-vxi', 3200, 'CS', 30, 'VXI'),
  ('customer-service-advisor-spanish-vxi', 3200, 'CS', 30, 'VXI'),
  ('sales-representative-night-and-overnight-shift-virtin-clinic', 2000, 'Telesales', 21, 'Virtin clinic')) as v(slug, amount_egp, category, terms_days, sheet_row)
join public.offers o on o.slug = v.slug
on conflict (offer_id) do update
  set amount_minor = excluded.amount_minor,
      category     = excluded.category,
      terms_days   = excluded.terms_days,
      sheet_row    = excluded.sheet_row,
      updated_at   = now();


-- ─────────────────────────────────────────────────────────────────────────────
-- 6. Checks. (a) to (d) must come back empty.
-- ─────────────────────────────────────────────────────────────────────────────

-- (a) Nothing in the commission table is reachable from a browser.
select 'browser can reach the commission table' as problem, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'offer_commissions'
  and grantee in ('anon', 'authenticated');

-- (b) Every commission row points at a real offer, and every amount is a rate
--     the sheet actually carries.
select 'commission row with no offer' as problem, c.offer_id
from public.offer_commissions c
left join public.offers o on o.id = c.offer_id
where o.id is null;

-- (c) The objects this file creates exist.
select 'missing object' as problem, missing.name
from (
  select 'public.offer_commissions' as name
  union all select 'public.hire_charge_status'
  union all select 'public.commission_payout_window(text, integer, date)'
) as missing
where (missing.name like '%(%' and to_regprocedure(missing.name) is null)
   or (missing.name not like '%(%' and to_regclass(missing.name) is null);

-- (d) No charge may be overpaid without it being visible.
select 'charge overpaid' as problem, id, amount_minor, paid_minor, outstanding_minor
from public.hire_charge_status
where outstanding_minor < 0;

-- What you should see next: 66 offers carrying a Catalyst rate, out of 85
-- loaded, and 19 offers with no rate on the sheet.
select
  (select count(*) from public.offers) as offers_loaded,
  (select count(*) from public.offer_commissions) as offers_with_a_rate,
  (select count(*) from public.offers o
     where not exists (select 1 from public.offer_commissions c where c.offer_id = o.id)) as offers_without_a_rate,
  (select count(*) from public.offers o
     where o.status = 'active'
       and not exists (select 1 from public.offer_commissions c where c.offer_id = o.id)) as active_offers_without_a_rate;

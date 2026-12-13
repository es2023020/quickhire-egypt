-- QuickHire Egypt - the newsletter subscriber list.
--
-- How to use: open the Supabase SQL editor for the QuickHire project, paste this
-- whole file, press Run. Nothing else is needed, and running it twice is safe.
--
-- What it creates: public.newsletter_subscribers, one row per address.
--   status = 'pending'       someone asked, has not clicked the link yet
--   status = 'confirmed'     on the list; this is the only status that receives mail
--   status = 'unsubscribed'  asked to stop; permanent, never mailed again
--
-- The table is locked down: row level security is on, no policies are granted,
-- and anon and authenticated are revoked, so only the server's service role key
-- can read or write it. No email address in this table is reachable from a
-- browser.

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

-- Check: this must return zero rows. If it returns any, the list is readable from
-- a browser and the revoke did not take.
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'newsletter_subscribers'
  and grantee in ('anon', 'authenticated');

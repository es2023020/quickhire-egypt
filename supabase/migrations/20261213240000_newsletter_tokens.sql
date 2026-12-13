-- QuickHire Egypt - short tokens for the newsletter links.
--
-- Paste into the Supabase SQL editor and run. Three statements, idempotent, safe
-- on top of a table that already has data.
--
-- Why: a 300-character signed string in a URL reads as spam. Each subscriber now
-- gets a 12-character random token, and the links in the mail are /c/<token> and
-- /u/<token>. 12 base62 characters is about 70 bits, so it cannot be guessed or
-- walked, and it only ever maps to one address. No address appears in a URL.

alter table public.newsletter_subscribers
  add column if not exists token text;

-- Backfill anything already on the list. 12 base62 characters from md5 of a
-- random seed plus the address, so existing rows are not left without a token.
update public.newsletter_subscribers
set token = (
  select string_agg(
    substr('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
           1 + (get_byte(decode(md5(random()::text || clock_timestamp()::text || t.email || g::text), 'hex'), 0) % 62), 1),
    '')
  from generate_series(0, 11) g
)
from public.newsletter_subscribers t
where public.newsletter_subscribers.email = t.email
  and (public.newsletter_subscribers.token is null or public.newsletter_subscribers.token = '');

create unique index if not exists newsletter_subscribers_token_key
  on public.newsletter_subscribers (token);

-- Check: must return zero rows. Any row here is an address with no token.
select 'row without a token' as problem, email
from public.newsletter_subscribers
where token is null or token = '';

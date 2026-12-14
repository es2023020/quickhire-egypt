-- Contact form submissions.
--
-- The row is the record. Email is a notification on top of it, and it is allowed
-- to fail: until the sending domain exists, mail only reaches the account owner,
-- and a contact form that loses a message because a provider said no is worse
-- than no form at all.

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  phone text,
  audience text not null default 'other',
  message text not null,
  source_page text,
  email_status text not null default 'pending',
  email_error text,
  read_at timestamptz,
  archived_at timestamptz
);

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'contact_messages_audience_check'
  ) then
    alter table public.contact_messages
      add constraint contact_messages_audience_check
      check (audience in ('candidate', 'employer', 'other'));
  end if;
end $$;

create index if not exists contact_messages_created_idx
  on public.contact_messages (created_at desc);

create index if not exists contact_messages_unread_idx
  on public.contact_messages (created_at desc)
  where read_at is null;

-- Row level security on, and no policy for anon: only the service role writes
-- here, through the contact endpoint. A browser cannot read other people's
-- messages, and cannot insert directly.
alter table public.contact_messages enable row level security;

comment on table public.contact_messages is
  'Messages sent through the public contact form. Written by api/contact.ts with the service role; read in the admin.';

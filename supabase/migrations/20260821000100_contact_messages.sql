-- Public contact-form submissions. The browser never accesses this table.

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 120),
  phone text not null check (length(trim(phone)) between 7 and 20),
  email text check (email is null or position('@' in email) > 1),
  message text not null check (length(trim(message)) between 1 and 2000),
  email_sent boolean not null default false,
  created_at timestamptz not null default now()
);

create index contact_messages_created_at_idx on public.contact_messages (created_at);

revoke all on public.contact_messages from anon, authenticated;

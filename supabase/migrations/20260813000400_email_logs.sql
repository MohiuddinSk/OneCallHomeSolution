create table public.email_logs (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  email_type text not null check (email_type in ('NEW_BOOKING', 'BOOKING_CONFIRMED', 'COUNTER_OFFER', 'BOOKING_REJECTED', 'ALTERNATIVE_SLOTS')),
  recipient text not null check (position('@' in recipient) > 1),
  provider_status text,
  provider_message_id text,
  success boolean not null default false,
  error_message text,
  attempt_number integer not null default 1 check (attempt_number > 0),
  created_at timestamptz not null default now(),
  unique (booking_id, email_type, attempt_number)
);

create index email_logs_booking_id_idx on public.email_logs (booking_id);
create index email_logs_email_type_idx on public.email_logs (email_type);
create index email_logs_created_at_idx on public.email_logs (created_at);

revoke all on public.email_logs from anon, authenticated;

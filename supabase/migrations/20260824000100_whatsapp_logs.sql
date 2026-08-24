create table public.whatsapp_logs (
  id uuid primary key, booking_id uuid not null references public.bookings(id) on delete cascade,
  recipient_type text not null check (recipient_type in ('CUSTOMER','ADMIN')), recipient_phone varchar(20) not null,
  message_type varchar(64) not null, template_name varchar(128) not null, event_key varchar(128) not null,
  dedupe_key varchar(255) not null unique, status varchar(20) not null check (status in ('PENDING','SENT','FAILED')),
  provider_message_id varchar(255), http_status integer, error_code varchar(100), error_message varchar(500),
  attempt_count integer not null default 0, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index whatsapp_logs_booking_id_idx on public.whatsapp_logs(booking_id);
create index whatsapp_logs_message_type_idx on public.whatsapp_logs(message_type);
create index whatsapp_logs_status_idx on public.whatsapp_logs(status);
create index whatsapp_logs_created_at_idx on public.whatsapp_logs(created_at);

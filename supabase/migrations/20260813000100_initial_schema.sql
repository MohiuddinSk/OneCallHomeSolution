-- One Call Home Solution Services: core application schema.
-- This migration is designed for a fresh Supabase PostgreSQL project.

create extension if not exists pgcrypto;

create type public.booking_status as enum (
  'PENDING', 'NEGOTIATING', 'AWAITING_CUSTOMER', 'CONFIRMED',
  'COMPLETED', 'REJECTED', 'CANCELLED'
);
create type public.negotiation_status as enum (
  'NOT_REQUESTED', 'CUSTOMER_OFFERED', 'ADMIN_COUNTERED', 'ACCEPTED', 'REJECTED'
);
create type public.payment_status as enum ('UNPAID', 'PENDING', 'PAID', 'REFUNDED', 'FAILED');
create type public.negotiation_actor as enum ('CUSTOMER', 'ADMIN');
create type public.alternative_slot_status as enum ('PROPOSED', 'SELECTED', 'REJECTED', 'EXPIRED');
create type public.worker_application_status as enum ('PENDING', 'APPROVED', 'REJECTED');

create table public.admins (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  password_hash text not null check (length(trim(password_hash)) > 0),
  role text not null default 'ADMIN' check (role in ('ADMIN', 'SUPER_ADMIN')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_login_at timestamptz,
  constraint admins_email_not_blank check (length(trim(email::text)) > 0)
);

create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  slug text not null unique check (slug = lower(slug) and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.service_categories(id) on delete restrict,
  name text not null check (length(trim(name)) > 0),
  slug text not null unique check (slug = lower(slug) and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text,
  starting_price numeric(12, 2) check (starting_price is null or starting_price >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- A single counter row is atomically incremented for each Indian business date.
-- The function below uses INSERT .. ON CONFLICT .. DO UPDATE, which acquires the
-- row lock needed to keep concurrent order IDs unique.
create table public.booking_order_counters (
  booking_date date primary key,
  last_sequence integer not null check (last_sequence > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.generate_booking_order_id()
returns text
language plpgsql
set search_path = public
as $$
declare
  business_date date := timezone('Asia/Kolkata', now())::date;
  sequence_value integer;
begin
  insert into public.booking_order_counters (booking_date, last_sequence)
  values (business_date, 1)
  on conflict (booking_date) do update
    set last_sequence = public.booking_order_counters.last_sequence + 1,
        updated_at = now()
  returning last_sequence into sequence_value;

  return format('OC-%s-%s', to_char(business_date, 'YYYYMMDD'), lpad(sequence_value::text, 4, '0'));
end;
$$;

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  order_id text not null unique default public.generate_booking_order_id()
    check (order_id ~ '^OC-[0-9]{8}-[0-9]{4,}$'),
  customer_name text not null check (length(trim(customer_name)) > 0),
  customer_phone text not null check (length(trim(customer_phone)) between 7 and 20),
  customer_email text not null check (position('@' in customer_email) > 1),
  address text not null check (length(trim(address)) > 0),
  service_id uuid not null references public.services(id) on delete restrict,
  original_price numeric(12, 2) check (original_price is null or original_price >= 0),
  customer_offer numeric(12, 2) check (customer_offer is null or customer_offer >= 0),
  accepted_price numeric(12, 2) check (accepted_price is null or accepted_price >= 0),
  counter_price numeric(12, 2) check (counter_price is null or counter_price >= 0),
  requested_date date not null,
  requested_time time not null,
  confirmed_date date,
  confirmed_time time,
  booking_status public.booking_status not null default 'PENDING',
  negotiation_status public.negotiation_status not null default 'NOT_REQUESTED',
  payment_status public.payment_status not null default 'UNPAID',
  customer_notes text,
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  confirmed_at timestamptz,
  constraint bookings_confirmed_details_required check (
    booking_status not in ('CONFIRMED', 'COMPLETED') or
    (accepted_price is not null and confirmed_date is not null and confirmed_time is not null and confirmed_at is not null)
  )
);

create table public.booking_negotiations (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  actor public.negotiation_actor not null,
  offered_price numeric(12, 2) not null check (offered_price >= 0),
  message text,
  created_at timestamptz not null default now()
);

create table public.booking_alternative_slots (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  date date not null,
  start_time time not null,
  end_time time not null,
  status public.alternative_slot_status not null default 'PROPOSED',
  created_at timestamptz not null default now(),
  selected_at timestamptz,
  constraint booking_alternative_slots_end_after_start check (end_time > start_time),
  constraint booking_alternative_slots_selected_at check (status <> 'SELECTED' or selected_at is not null)
);

create table public.worker_applications (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  phone text not null check (length(trim(phone)) between 7 and 20),
  email text check (email is null or position('@' in email) > 1),
  address text,
  skills text not null check (length(trim(skills)) > 0),
  experience text,
  notes text,
  status public.worker_application_status not null default 'PENDING',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sms_logs (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  phone text not null check (length(trim(phone)) between 7 and 20),
  message_type text not null check (message_type in ('BOOKING_RECEIVED', 'COUNTER_OFFER', 'ALTERNATIVE_SLOT', 'CONFIRMATION', 'REJECTION')),
  provider_status text,
  provider_message_id text,
  success boolean not null default false,
  error_message text,
  attempt_number integer not null default 1 check (attempt_number > 0),
  created_at timestamptz not null default now(),
  unique (booking_id, message_type, attempt_number)
);

create unique index admins_email_lower_unique_idx on public.admins (lower(email));
create index services_category_id_idx on public.services (category_id);
create index services_active_idx on public.services (active);
create index bookings_customer_phone_idx on public.bookings (customer_phone);
create index bookings_booking_status_idx on public.bookings (booking_status);
create index bookings_requested_date_idx on public.bookings (requested_date);
create index bookings_confirmed_date_idx on public.bookings (confirmed_date);
create index bookings_service_id_idx on public.bookings (service_id);
create index bookings_confirmed_slot_idx on public.bookings (booking_status, confirmed_date, confirmed_time);
create index booking_negotiations_booking_id_idx on public.booking_negotiations (booking_id);
create index booking_alternative_slots_booking_id_idx on public.booking_alternative_slots (booking_id);
create index sms_logs_booking_id_idx on public.sms_logs (booking_id);
create index sms_logs_message_type_idx on public.sms_logs (message_type);
create index sms_logs_created_at_idx on public.sms_logs (created_at);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger admins_set_updated_at before update on public.admins
  for each row execute function public.set_updated_at();
create trigger service_categories_set_updated_at before update on public.service_categories
  for each row execute function public.set_updated_at();
create trigger services_set_updated_at before update on public.services
  for each row execute function public.set_updated_at();
create trigger booking_order_counters_set_updated_at before update on public.booking_order_counters
  for each row execute function public.set_updated_at();
create trigger bookings_set_updated_at before update on public.bookings
  for each row execute function public.set_updated_at();
create trigger worker_applications_set_updated_at before update on public.worker_applications
  for each row execute function public.set_updated_at();

-- The browser never accesses this schema. These revocations ensure Supabase's
-- anon/authenticated client roles do not gain accidental table access.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on function public.generate_booking_order_id() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;

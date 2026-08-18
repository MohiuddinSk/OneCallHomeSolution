alter table public.bookings
  alter column customer_email drop not null;

alter table public.bookings
  drop constraint if exists bookings_customer_email_check;

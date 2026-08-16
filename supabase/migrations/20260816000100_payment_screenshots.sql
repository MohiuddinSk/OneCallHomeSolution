-- Task 4: UPI payment flow support.
-- Keeps payment verification separate from booking confirmation status.
-- Screenshots are stored in a PRIVATE Supabase Storage bucket and referenced by object path.
-- Only authenticated admins can view/verify/reject screenshots.

alter table public.bookings
  add column if not exists payment_method text not null default 'cash'
    check (payment_method in ('cash', 'upi')),
  add column if not exists payment_screenshot_path text,
  add column if not exists payment_verification_status text not null default 'not_required'
    check (payment_verification_status in ('not_required', 'pending_verification', 'verified', 'rejected')),
  add column if not exists payment_verified_at timestamptz,
  add column if not exists payment_verified_by uuid references public.admins(id);

-- Private storage bucket for payment screenshots. The server-only service role is
-- the only principal that can upload or sign URLs; anon/authenticated roles have
-- no storage policies and therefore no access to this bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-screenshots', 'payment-screenshots', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- The browser never accesses payment columns. Server-only data access model.
revoke all on table public.bookings from anon, authenticated;
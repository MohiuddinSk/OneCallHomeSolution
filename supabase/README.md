# Supabase database migrations

The Express server is the only application component that will connect to PostgreSQL. Keep `DATABASE_URL` in the server/deployment environment; do not expose it or any Supabase key to the client.

## Apply to Supabase

1. Install the Supabase CLI and authenticate: `supabase login`.
2. Link this directory to the target project: `supabase link --project-ref <your-project-ref>`.
3. Apply the versioned migrations: `supabase db push`.

The second migration seeds the eight categories and 44 services. It is idempotent: category/service rows are matched by their unique slugs and updated instead of duplicated. All seeded `starting_price` values are `NULL` until an administrator configures real prices.

## Order IDs

`bookings.order_id` defaults to `generate_booking_order_id()`. The function atomically inserts or increments one row in `booking_order_counters` for the current `Asia/Kolkata` date using `INSERT ... ON CONFLICT ... DO UPDATE ... RETURNING`. PostgreSQL locks that counter row during the update, so concurrent inserts receive different sequence values (for example, `OC-20260813-0001`). The backend must not supply order IDs itself.

## Database access and security

No browser-facing Supabase client is used. The future Express database module will use the server-only `DATABASE_URL`. The migration revokes all table, sequence, and helper-function privileges from Supabase `anon` and `authenticated` roles; it intentionally does not add permissive RLS policies.

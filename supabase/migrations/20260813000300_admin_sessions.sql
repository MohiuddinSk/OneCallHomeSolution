-- Server-side admin sessions. Only a SHA-256 digest of each random cookie token is stored.
create table public.admin_sessions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.admins(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  absolute_expires_at timestamptz not null,
  revoked_at timestamptz,
  constraint admin_sessions_expiry_order check (expires_at <= absolute_expires_at)
);

create index admin_sessions_active_token_idx on public.admin_sessions (token_hash, expires_at)
  where revoked_at is null;
create index admin_sessions_admin_id_idx on public.admin_sessions (admin_id);

revoke all on table public.admin_sessions from public, anon, authenticated;

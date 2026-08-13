# One Call Home Solution Services

Production-oriented monorepo for the customer site and private admin API.

## Prerequisites

- Node.js 22+
- pnpm 11+
- A PostgreSQL connection string from Supabase (required from Phase 3 to run the API)

## Setup

1. Copy `.env.example` to `.env` and set the non-placeholder values.
2. Run `pnpm install`.
3. Run `pnpm dev` to start the client and server.

## Commands

- `pnpm dev` — run client and server in development
- `pnpm typecheck` — check all workspace packages
- `pnpm lint` — lint all workspace packages
- `pnpm build` — build production artifacts
- `pnpm start` — run the built Express server

Secrets belong only in the server environment. Never use `VITE_` variables for credentials.

## Database

Versioned Supabase migrations and the idempotent service seed live in [`supabase/`](supabase/README.md). Apply them with the Supabase CLI; no table creation through the dashboard is required.

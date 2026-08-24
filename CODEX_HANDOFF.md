# Codex handoff — One Call Home Solution Services

## Purpose and architecture

One Call Home Solution Services is a Nashik-area home-services business. The product is a customer site for browsing services, requesting bookings, negotiating prices, selecting alternative slots, and tracking orders privately; an admin will later review and confirm requests.

- `client/`: React 19 + TypeScript + Vite public customer site.
- `server/`: Node 22, Express 5, TypeScript REST API.
- `supabase/`: versioned PostgreSQL migrations, seed, documentation, and verification queries.
- Database access is server-only through `DATABASE_URL`; no browser Supabase client is used.
- Workspace commands: `pnpm dev`, `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm start`.

## Database

Migrations: initial schema, idempotent service seed, `20260813000300_admin_sessions.sql`, and `20260813000400_email_logs.sql`.

Phase 2 created 9 tables: `admins`, `service_categories`, `services`, `bookings`, `booking_negotiations`, `booking_alternative_slots`, `worker_applications`, `sms_logs`, and `booking_order_counters`. Phase 4 added `admin_sessions` for persisted admin authentication.

- The idempotent catalog seed contains 8 categories and 44 services; initial prices are `NULL` until configured by an admin.
- Constraints, foreign keys, status enums, timestamps, indexes, case-insensitive admin-email uniqueness, and non-negative monetary values are in place.
- Database-generated order IDs use an Asia/Kolkata date counter and atomic upsert for concurrency safety. Inserts must omit `order_id`.
- Live Supabase migration/schema/seed/security verification completed. `admin_sessions` and the Phase 8 `email_logs` migration were applied and verified live.
- RLS is intentionally disabled. Browser-facing `anon`, `authenticated`, and `PUBLIC` table grants are revoked; do not enable RLS without a designed and tested policy/role model.

## Completed phases

### Phase 1 — COMPLETE

pnpm workspace, TypeScript/ESLint, React/Vite and Express foundations, environment template, Helmet/CORS/request-size defaults, health endpoint, and build tooling.

### Phase 2 — COMPLETE

Supabase schema, 8-category/44-service seed, constraints/indexes, concurrency-safe order IDs, and live database verification.

### Phase 3 — COMPLETE

Public services, booking creation, private tracking by order ID + phone, customer negotiation, counter response, and alternative-slot selection APIs. Zod validation, parameterized SQL, transactional booking workflows, rate limits, safe errors, Helmet, restrictive CORS, and request limits are implemented.

### Phase 4 — COMPLETE

One-time idempotent admin bootstrap, bcrypt password hashing, persisted server-side sessions, HMAC-digested session tokens, HTTP-only same-site cookies (secure in production), idle/absolute expiry, login/logout/me, authentication and role middleware, protected route scaffold, and login-failure throttling. Bootstrap and live login → session → me → protected route → logout → revocation verification passed. Backend suite: 17/17 passing.

### Phase 5 — COMPLETE

Responsive customer website with home, catalog, service details, booking, receipt, private tracking, negotiation/counter-response controls, alternative-slot selection, and contact/email-team UI. It uses only existing APIs, fetches services from the API, and does not persist booking/auth data in localStorage. Client and workspace typecheck/lint/build passed; backend suite remained 17/17 passing.

## Current state

Implemented: live database schema and sessions; public backend workflows; secure admin authentication foundation; customer-facing website and booking/tracking UX.

Not implemented: payments, deployment, GoDaddy/domain setup, final SEO/UX audit, and a deliberate RLS design.

## Phase 6 — COMPLETE: Admin Dashboard + Booking Workflows

Intended workflow:

Customer booking → Admin reviews → Accept / Reject / Counter → Alternative date/time if needed → Customer responds where applicable → Admin confirms → later notification phase sends Fast2SMS/email.

The authenticated `#/admin` dashboard provides booking listing and detail review, confirmation, rejection, counter offers, immutable negotiation history, alternative-slot proposals, service starting-price/activation management, and SUPER_ADMIN-only worker application management.

Admin APIs use persisted HTTP-only sessions, Zod validation, parameterized SQL, row locks, and transactions. Confirmation and alternative slots perform server-side conflict checks; invalid state transitions are rejected. Customer slot selection remains private to order-ID-plus-phone access and is validated for ownership and terminal states.

Verification completed: `pnpm typecheck`, `pnpm lint`, `pnpm --filter @onecall/server test` (24/24 passing), and `pnpm build`. The root workspace intentionally has no `test` script, so the server test command is the applicable test invocation.

## Phase 7 — COMPLETE: Fast2SMS WhatsApp

QuickSMS is retired and cannot make provider requests. Active booking notifications use the Fast2SMS WhatsApp Meta template API, with the six approved templates: `booking_received_customer`, `new_booking_admin`, `booking_confirmed_customer`, `customer_counter_offer_admin`, `admin_counter_offer_customer`, and `booking_completed_customer`. `WHATSAPP_ENABLED` defaults to `false` and must be explicitly set to `true` only after controlled validation. Customer templates use the approved Track Order CTA; admin templates use their static Open Admin button.

The incremental MySQL migration `20260824000100_whatsapp_logs.sql` creates `whatsapp_logs`; select `MYSQL_BOOTSTRAP_MODE=migrate` only for a controlled deployment migration, then return it to `info`. `sms_logs` remains historical data only. The admin reminder action is disabled pending a separately approved WhatsApp reminder template.

Each action commits its booking change before delivery begins; provider waits never hold the booking transaction open. Delivery attempts use `sms_logs` with provider status, safe provider request ID where available, success/failure, and sequential attempt numbers. A successful message type is not sent again, including duplicate confirmation attempts blocked by the confirmed booking state. Failed sends leave the booking state correct, record a safe failure, and may be retried only through the authenticated admin retry endpoint. Network, timeout, non-success, malformed provider response, invalid recipient, and missing configuration return safe errors without exposing credentials.

Relevant files: `server/src/services/{fast2sms-service,sms-service}.ts`, `server/src/routes/admin.ts`, `server/src/config/env.ts`, `server/src/validators/admin.ts`, `server/test/sms-service.test.ts`.

Verification completed: `pnpm typecheck`, `pnpm lint`, `pnpm --filter @onecall/server test` (28/28 passing), and `pnpm build`.

## Phase 8 — COMPLETE: Email Integration

Server-side SMTP delivery uses Nodemailer and configuration-only environment variables: `BUSINESS_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM`. The React client never sends mail or receives SMTP credentials; the contact page routes customers to the existing secure booking form instead of opening a client-side mailto link.

Emails are generated centrally and sent for `NEW_BOOKING` to the team, plus booking confirmation, counter offer, rejection, and alternative-slot notifications to customers. Booking actions commit before notification delivery. The `email_logs` table (migration `20260813000400_email_logs.sql`) records recipient, type, provider reference where safe, attempt number, success/failure, and safe error information. Successful type deliveries are idempotent; failures retain their log and can be retried only through authenticated admin endpoints. Missing configuration, transport/network failures, and malformed provider responses are safe failures and do not alter booking state.

Relevant files: `server/src/services/email-service.ts`, `server/src/routes/{bookings,admin}.ts`, `server/src/config/env.ts`, `server/src/validators/admin.ts`, `supabase/migrations/20260813000400_email_logs.sql`, `server/test/email-service.test.ts`, and the minimal contact-page update in `client/src/main.tsx`.

Verification completed: client/shared code contains no SMTP or business-email configuration references; `pnpm typecheck`, `pnpm lint`, `pnpm --filter @onecall/server test` (31/31 passing), and `pnpm build` all passed. The versioned email-log migration was applied to live Supabase and verification succeeded.

## Phase 9 — COMPLETE: Production Hardening + Full QA

Focused QA covered the existing customer catalog/detail, booking/receipt, private tracking, negotiation/counter-response, alternative-slot, and admin entry/dashboard flows. Local smoke testing loaded customer catalog, booking, tracking, and admin-login routes; the booking form remained usable at a 375px mobile viewport with no horizontal overflow. No booking, SMS, or email was submitted during this QA pass.

One correctness issue was found and fixed: direct API calls could submit a past requested, confirmed, or alternative-slot date because date restrictions were previously browser-only. Server Zod validators now reject past dates using the Asia/Kolkata business date, and a focused API test verifies rejection before database access. Test environment isolation was also hardened: test runs no longer load the developer root `.env`, preventing optional local notification credentials from entering the test process.

Security review found no client-side secrets, credential literals, sensitive browser storage, unprotected admin routes, unsafe dynamic SQL, or unrestricted CORS. SQL is parameterized; booking mutations use transactions and row locks; state checks, slot-conflict checks, database-generated order IDs, and SMS/email logging with success idempotency and authenticated retry endpoints remain in place. Notification tests use mocked provider transports and verify success, safe failures, retries, and duplicate-success prevention; no real SMS or email was sent.

Live Supabase audit: RLS remains disabled intentionally, and `anon`/`authenticated` have zero table grants. The server is the only database client and uses the privileged server-only connection, so enabling RLS now would add no practical protection to browser traffic and could create misleading or untested policy behavior. No RLS change was made. The live schema reports 7 foreign keys and 36 indexes; the existing constraints, migrations, and transaction design support the current workflows.

Verification completed: `pnpm typecheck` passed; `pnpm lint` passed; `pnpm --filter @onecall/server test` passed (32/32); `pnpm build` passed. Production readiness is code-complete subject to Phase 10 deployment configuration and operational setup.

## Phase 10 — Deployment preparation complete; manual deployment pending

Deployment architecture: one Node/Express service. The production server serves `client/dist` and the same-origin SPA fallback while preserving `/api/*` and `/health`; no separate frontend host is required. Verified locally in production mode: compiled server startup, frontend `/`, `GET /health` (200 with database up), and `GET /api/services` (200). The required commands are `pnpm build` and `pnpm start` from the workspace root.

Required hosting environment variable names only: `NODE_ENV` (`production`), `PORT`, `CORS_ORIGIN` (the final HTTPS site origin), `DATABASE_URL`, `SESSION_SECRET`, `SESSION_IDLE_MINUTES`, `SESSION_ABSOLUTE_HOURS`, `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD`, `FAST2SMS_API_KEY`, `BUSINESS_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM`. `SUPABASE_PROJECT_REF`, `FAST2SMS_SENDER_ID`, and `FAST2SMS_MESSAGE_ID` are not used by the current implementation and are not required. Bootstrap variables are only for the explicit one-time bootstrap command and should be removed from the host after use.

No deployment-platform configuration or GoDaddy credentials were present, so no live URL, HTTPS certificate, DNS target, or live end-to-end verification exists yet. Once a Node-compatible host supplies its domain target, point GoDaddy root (`@`) and `www` records exactly as that host specifies (typically `@` as the host-required A/ALIAS and `www` as its required CNAME); configure both root and `www` to resolve to the chosen canonical site. Set `CORS_ORIGIN` to that final canonical `https://` origin. Do not mark the domain connected until DNS and HTTPS are verified.

Supabase remains the single production database through `DATABASE_URL`; all required migration tables (initial schema/seed, admin sessions, and email logs) were confirmed present live. Deployment security remains: server-only secrets, production secure HTTP-only same-site cookies, configured-origin CORS, Helmet, request size limits, rate limits, protected admin routes, safe errors, and no client credentials. Fast2SMS and SMTP are configuration-dependent and were not live-sent or externally verified in this phase.

Final Phase 10 verification: `pnpm typecheck`, `pnpm lint`, `pnpm --filter @onecall/server test` (32/32), and `pnpm build` all passed. Remaining manual steps: choose/configure a Node-compatible host, add the listed environment variables, deploy with the listed commands, configure GoDaddy DNS from the host's exact target, then verify production `/health`, `/api/services`, frontend, admin login, and logout without creating customer bookings or sending notifications.

Render deployment fix: Express now uses `app.set('trust proxy', 1)` before Helmet, CORS, and all route/rate-limit middleware. This trusts the single Render reverse proxy so `express-rate-limit` can safely use the forwarded client address without `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR`; rate limiting and all other security controls remain enabled. Verification passed: `pnpm typecheck`, `pnpm lint`, `pnpm --filter @onecall/server test` (32/32), and `pnpm build`.

## Remaining phases

1. Deploy to a chosen Node-compatible host and complete GoDaddy DNS/HTTPS verification.

## Environment variable names only

`NODE_ENV`, `PORT`, `CORS_ORIGIN`, `DATABASE_URL`, `SESSION_SECRET`, `SESSION_IDLE_MINUTES`, `SESSION_ABSOLUTE_HOURS`, `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD`, `FAST2SMS_API_KEY`, `FAST2SMS_SENDER_ID`, `FAST2SMS_MESSAGE_ID`, `BUSINESS_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`.

Use ignored root `.env` locally and host environment settings in production. Never commit values.

## Important files

- `client/src/main.tsx`, `client/src/api.ts`, `client/src/styles.css`: public customer UI, authenticated admin dashboard, and API client.
- `server/src/app.ts`, `server/src/config/env.ts`, `server/src/db/pool.ts`: application setup, config, and PostgreSQL access.
- `server/src/routes/{services,bookings,auth,admin}.ts`: public/customer and admin-auth routes.
- `server/src/services/{service-service,booking-service,auth-service,admin-service,fast2sms-service,sms-service,email-service}.ts`: workflows, SQL, and server-only notification delivery.
- `server/src/middleware/{auth,login-attempts,rate-limiters,error-handler}.ts`: auth, throttling, rate limits, and safe errors.
- `server/src/scripts/bootstrap-admin.ts`: initial-admin bootstrap command.
- `server/src/validators/{booking,auth,admin}.ts`: request schemas.
- `server/test/{api,booking-service,auth,admin-service,sms-service,email-service}.test.ts`: backend tests.
- `supabase/migrations/*`, `supabase/README.md`, `supabase/verification*.sql`: database history and audits.

## Known issues

- Supabase advisor flags disabled RLS; this is intentional under the current server-only data-access model and needs a later deliberate policy decision.
- Login failure throttling is process-local; use a shared store before multi-instance deployment.
- `server/package.json` currently has duplicate `bcryptjs` dependency entries; consolidate it only during a scoped maintenance change.
- Do not use production database data for destructive/integration tests without explicit approval.

## Handoff rules

Read this file first, then inspect the actual repository before coding. Continue from the checkpoint; do not recreate completed phases. Never expose secrets. Do not refactor unrelated working code or start future phases early. Keep changes scoped and run relevant tests, typecheck, lint, and build after changes.

## Current checkpoint

Phase 1: COMPLETE  
Phase 2: COMPLETE  
Live Supabase verification: COMPLETE  
Phase 3: COMPLETE  
Phase 4: COMPLETE  
Phase 5: COMPLETE  
Phase 6: COMPLETE
Phase 7: COMPLETE
Phase 8: COMPLETE
Phase 9: COMPLETE
Phase 10: DEPLOYMENT PREPARATION COMPLETE; MANUAL DEPLOYMENT PENDING

Phase 8 email-log migration: APPLIED TO LIVE SUPABASE; verification successful.

NEXT CHECKPOINT: Deploy to the selected host, configure GoDaddy DNS/HTTPS, and perform live endpoint/frontend/admin smoke verification.

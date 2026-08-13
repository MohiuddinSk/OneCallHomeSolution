import { createHmac, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Database } from '../db/pool.js';
import { env } from '../config/env.js';
import { ApiError } from '../errors.js';

export type AdminRole = 'ADMIN' | 'SUPER_ADMIN';
export type AuthenticatedAdmin = { id: string; email: string; role: AdminRole };
type AdminRow = AuthenticatedAdmin & { password_hash: string };
type SessionRow = AuthenticatedAdmin & { session_id: string; expires_at: Date | string; absolute_expires_at: Date | string };

export const SESSION_COOKIE_NAME = 'onecall_admin_session';
const invalidCredentials = () => new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
export function hashSessionToken(token: string) { return createHmac('sha256', env.SESSION_SECRET).update(token).digest('hex'); }
export function createSessionToken() { return randomBytes(32).toString('base64url'); }
function asDate(value: Date | string) { return value instanceof Date ? value : new Date(value); }

export function sessionExpiry(now = new Date()) {
  return new Date(now.getTime() + env.SESSION_IDLE_MINUTES * 60_000);
}
export function sessionAbsoluteExpiry(now = new Date()) {
  return new Date(now.getTime() + env.SESSION_ABSOLUTE_HOURS * 3_600_000);
}

export async function loginAdmin(db: Database, email: string, password: string) {
  const result = await db.query<AdminRow>('select id, email, password_hash, role from public.admins where lower(email) = lower($1) limit 1', [email]);
  const admin = result.rows[0];
  if (!admin || !(await bcrypt.compare(password, admin.password_hash))) throw invalidCredentials();
  const token = createSessionToken();
  const now = new Date();
  const expiresAt = sessionExpiry(now);
  const absoluteExpiresAt = sessionAbsoluteExpiry(now);
  await db.query('insert into public.admin_sessions (admin_id, token_hash, expires_at, absolute_expires_at) values ($1, $2, $3, $4)', [admin.id, hashSessionToken(token), expiresAt, absoluteExpiresAt]);
  await db.query('update public.admins set last_login_at = now() where id = $1', [admin.id]);
  return { token, expiresAt, admin: { id: admin.id, email: admin.email, role: admin.role } };
}

export async function getAuthenticatedSession(db: Database, token: string) {
  const result = await db.query<SessionRow>(`select s.id as session_id, s.expires_at, s.absolute_expires_at, a.id, a.email, a.role
    from public.admin_sessions s join public.admins a on a.id = s.admin_id
    where s.token_hash = $1 and s.revoked_at is null and s.expires_at > now() and s.absolute_expires_at > now()`, [hashSessionToken(token)]);
  const row = result.rows[0];
  if (!row) return null;
  const now = new Date();
  const expiresAt = new Date(Math.min(sessionExpiry(now).getTime(), asDate(row.absolute_expires_at).getTime()));
  await db.query('update public.admin_sessions set last_seen_at = now(), expires_at = $1 where id = $2 and revoked_at is null', [expiresAt, row.session_id]);
  return { admin: { id: row.id, email: row.email, role: row.role }, session: { id: row.session_id, expiresAt } };
}

export async function revokeSession(db: Database, token: string) {
  await db.query('update public.admin_sessions set revoked_at = now() where token_hash = $1 and revoked_at is null', [hashSessionToken(token)]);
}

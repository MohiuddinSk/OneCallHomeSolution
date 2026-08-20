import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Database } from '../db/pool.js';
import { sql } from '../db/pool.js';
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
const createSessionId = () => randomUUID();
function asDate(value: Date | string) { return value instanceof Date ? value : new Date(value); }

export function sessionExpiry(now = new Date()) {
  return new Date(now.getTime() + env.SESSION_IDLE_MINUTES * 60_000);
}
export function sessionAbsoluteExpiry(now = new Date()) {
  return new Date(now.getTime() + env.SESSION_ABSOLUTE_HOURS * 3_600_000);
}

export async function loginAdmin(db: Database, email: string, password: string) {
  const result = await db.query<AdminRow>(sql('select id, email, password_hash, role from public.admins where lower(email) = lower($1) limit 1', 'select id, email, password_hash, role from admins where lower(email) = lower(?) limit 1'), [email]);
  const admin = result.rows[0];
  if (!admin || !(await bcrypt.compare(password, admin.password_hash))) throw invalidCredentials();
  const token = createSessionToken();
  const now = new Date();
  const expiresAt = sessionExpiry(now);
  const absoluteExpiresAt = sessionAbsoluteExpiry(now);
  const sessionValues = [admin.id, hashSessionToken(token), expiresAt, absoluteExpiresAt];
  await db.query(sql('insert into public.admin_sessions (admin_id, token_hash, expires_at, absolute_expires_at) values ($1, $2, $3, $4)', 'insert into admin_sessions (id, admin_id, token_hash, expires_at, absolute_expires_at) values (?, ?, ?, ?, ?)'), db.dialect === 'mysql' ? [createSessionId(), ...sessionValues] : sessionValues);
  await db.query(sql('update public.admins set last_login_at = now() where id = $1', 'update admins set last_login_at = UTC_TIMESTAMP(3) where id = ?'), [admin.id]);
  return { token, expiresAt, admin: { id: admin.id, email: admin.email, role: admin.role } };
}

export async function getAuthenticatedSession(db: Database, token: string) {
  const result = await db.query<SessionRow>(sql(`select s.id as session_id, s.expires_at, s.absolute_expires_at, a.id, a.email, a.role
    from public.admin_sessions s join public.admins a on a.id = s.admin_id
    where s.token_hash = $1 and s.revoked_at is null and s.expires_at > now() and s.absolute_expires_at > now()`, `select s.id as session_id, s.expires_at, s.absolute_expires_at, a.id, a.email, a.role
    from admin_sessions s join admins a on a.id = s.admin_id
    where s.token_hash = ? and s.revoked_at is null and s.expires_at > UTC_TIMESTAMP(3) and s.absolute_expires_at > UTC_TIMESTAMP(3)`), [hashSessionToken(token)]);
  const row = result.rows[0];
  if (!row) return null;
  const now = new Date();
  const expiresAt = new Date(Math.min(sessionExpiry(now).getTime(), asDate(row.absolute_expires_at).getTime()));
  await db.query(sql('update public.admin_sessions set last_seen_at = now(), expires_at = $1 where id = $2 and revoked_at is null', 'update admin_sessions set last_seen_at = UTC_TIMESTAMP(3), expires_at = ? where id = ? and revoked_at is null'), [expiresAt, row.session_id]);
  return { admin: { id: row.id, email: row.email, role: row.role }, session: { id: row.session_id, expiresAt } };
}

export async function revokeSession(db: Database, token: string) {
  await db.query(sql('update public.admin_sessions set revoked_at = now() where token_hash = $1 and revoked_at is null', 'update admin_sessions set revoked_at = UTC_TIMESTAMP(3) where token_hash = ? and revoked_at is null'), [hashSessionToken(token)]);
}

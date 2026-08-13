import assert from 'node:assert/strict';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import type { Database } from '../src/db/pool.js';
import { resetLoginAttemptsForTests } from '../src/middleware/login-attempts.js';

type Admin = { id: string; email: string; password_hash: string; role: 'ADMIN' | 'SUPER_ADMIN'; last_login_at?: Date };
type Session = { id: string; admin_id: string; token_hash: string; expires_at: Date; absolute_expires_at: Date; revoked_at: Date | null };

async function authDb(role: Admin['role'] = 'SUPER_ADMIN') {
  const admin: Admin = { id: 'admin-1', email: 'admin@example.com', password_hash: await bcrypt.hash('correct horse battery staple', 10), role };
  const sessions: Session[] = [];
  let sequence = 0;
  const db = {
    query: async (text: string, values: readonly unknown[] = []) => {
      if (text.startsWith('select id, email, password_hash')) {
        const email = String(values[0]).toLowerCase();
        return { rows: admin.email === email ? [admin] : [], rowCount: admin.email === email ? 1 : 0 };
      }
      if (text.startsWith('insert into public.admin_sessions')) {
        sessions.push({ id: `session-${++sequence}`, admin_id: String(values[0]), token_hash: String(values[1]), expires_at: values[2] as Date, absolute_expires_at: values[3] as Date, revoked_at: null });
        return { rows: [], rowCount: 1 };
      }
      if (text.startsWith('update public.admins set last_login_at')) return { rows: [], rowCount: 1 };
      if (text.includes('from public.admin_sessions s join public.admins')) {
        const session = sessions.find((item) => item.token_hash === values[0] && !item.revoked_at && item.expires_at > new Date() && item.absolute_expires_at > new Date());
        return { rows: session ? [{ session_id: session.id, expires_at: session.expires_at, absolute_expires_at: session.absolute_expires_at, id: admin.id, email: admin.email, role: admin.role }] : [], rowCount: session ? 1 : 0 };
      }
      if (text.startsWith('update public.admin_sessions set last_seen_at')) {
        const session = sessions.find((item) => item.id === values[1]); if (session) session.expires_at = values[0] as Date;
        return { rows: [], rowCount: session ? 1 : 0 };
      }
      if (text.startsWith('update public.admin_sessions set revoked_at')) {
        const session = sessions.find((item) => item.token_hash === values[0] && !item.revoked_at); if (session) session.revoked_at = new Date();
        return { rows: [], rowCount: session ? 1 : 0 };
      }
      throw new Error(`Unexpected query: ${text}`);
    },
    connect: async () => { throw new Error('unused'); }, end: async () => {}
  } as unknown as Database;
  return { db, admin, sessions };
}

async function withServer(db: Database, run: (baseUrl: string) => Promise<void>) {
  const server = createApp(db).listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address(); if (!address || typeof address === 'string') throw new Error('Server address unavailable');
  try { await run(`http://127.0.0.1:${address.port}`); }
  finally { await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); }
}

function cookieFrom(response: Response) { return response.headers.get('set-cookie')!.split(';', 1)[0]!; }
async function login(baseUrl: string) {
  return fetch(`${baseUrl}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'admin@example.com', password: 'correct horse battery staple' }) });
}

test('successful login sets a safe HTTP-only session cookie and never exposes a password hash', async () => {
  resetLoginAttemptsForTests(); const { db } = await authDb();
  await withServer(db, async (baseUrl) => {
    const response = await login(baseUrl); const body = await response.json(); const cookie = response.headers.get('set-cookie')!;
    assert.equal(response.status, 200); assert.deepEqual(body, { success: true, data: { admin: { id: 'admin-1', email: 'admin@example.com', role: 'SUPER_ADMIN' } } });
    assert.match(cookie, /HttpOnly/); assert.match(cookie, /SameSite=Strict/); assert.doesNotMatch(JSON.stringify(body), /password_hash|correct horse/);
  });
});

test('invalid credentials use a generic response and failed logins are rate limited', async () => {
  resetLoginAttemptsForTests(); const { db } = await authDb();
  await withServer(db, async (baseUrl) => {
    for (let index = 0; index < 5; index++) {
      const response = await fetch(`${baseUrl}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'missing@example.com', password: 'wrong' }) });
      assert.equal(response.status, 401); assert.deepEqual(await response.json(), { success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } });
    }
    const limited = await fetch(`${baseUrl}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'admin@example.com', password: 'correct horse battery staple' }) });
    assert.equal(limited.status, 429);
  });
});

test('a session persists across requests and /me returns only safe admin information', async () => {
  resetLoginAttemptsForTests(); const { db } = await authDb();
  await withServer(db, async (baseUrl) => {
    const cookie = cookieFrom(await login(baseUrl));
    const response = await fetch(`${baseUrl}/api/auth/me`, { headers: { cookie } });
    assert.equal(response.status, 200); assert.deepEqual(await response.json(), { success: true, data: { admin: { id: 'admin-1', email: 'admin@example.com', role: 'SUPER_ADMIN' } } });
    assert.match(response.headers.get('set-cookie')!, /HttpOnly/);
  });
});

test('/me and protected admin routes reject requests without a session', async () => {
  resetLoginAttemptsForTests(); const { db } = await authDb();
  await withServer(db, async (baseUrl) => {
    for (const path of ['/api/auth/me', '/api/admin/session', '/api/admin/bookings/OC-20260813-0001/email/BOOKING_CONFIRMED/retry']) {
      const response = await fetch(`${baseUrl}${path}`); assert.equal(response.status, 401);
    }
  });
});

test('protected admin route accepts an authenticated session and enforces roles', async () => {
  resetLoginAttemptsForTests(); const { db } = await authDb('ADMIN');
  await withServer(db, async (baseUrl) => {
    const cookie = cookieFrom(await login(baseUrl));
    const allowed = await fetch(`${baseUrl}/api/admin/session`, { headers: { cookie } }); assert.equal(allowed.status, 200);
    const forbidden = await fetch(`${baseUrl}/api/admin/super-admin`, { headers: { cookie } }); assert.equal(forbidden.status, 403);
  });
});

test('logout revokes the server-side session and clears the cookie', async () => {
  resetLoginAttemptsForTests(); const { db } = await authDb();
  await withServer(db, async (baseUrl) => {
    const cookie = cookieFrom(await login(baseUrl));
    const logout = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST', headers: { cookie } });
    assert.equal(logout.status, 200); assert.match(logout.headers.get('set-cookie')!, /Expires=Thu, 01 Jan 1970/);
    const me = await fetch(`${baseUrl}/api/auth/me`, { headers: { cookie } }); assert.equal(me.status, 401);
  });
});

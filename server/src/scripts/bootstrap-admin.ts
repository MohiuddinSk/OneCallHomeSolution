import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { database, sql } from '../db/pool.js';

const email = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_BOOTSTRAP_PASSWORD;

export async function runBootstrapAdmin() {
  if (!email || !/^\S+@\S+\.\S+$/.test(email) || !password || password.length < 12 || password.length > 256) {
    throw new Error('ADMIN_BOOTSTRAP_EMAIL and a 12-256 character ADMIN_BOOTSTRAP_PASSWORD are required');
  }
  const existing = await database.query<{ id: string; email: string }>(sql('select id, email from public.admins order by created_at limit 2', 'select id, email from admins order by created_at limit 2'));
  if (existing.rows.length > 0) {
    if (existing.rows.length === 1 && existing.rows[0]!.email.toLowerCase() === email) {
      console.info('Initial admin already exists; no changes made.');
      return;
    }
    throw new Error('An admin already exists; bootstrap refuses to create another admin');
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await database.query(sql("insert into public.admins (id, email, password_hash, role) values ($1, $2, $3, 'SUPER_ADMIN')", "insert into admins (id, email, password_hash, role) values (?, ?, ?, 'SUPER_ADMIN')"), [randomUUID(), email, passwordHash]);
  console.info('Initial admin created. Remove bootstrap credentials from the environment.');
}

if (process.argv[1]?.endsWith('bootstrap-admin.ts')) void runBootstrapAdmin().finally(async () => { await database.end(); });

import { randomUUID } from 'node:crypto';
import type { z } from 'zod';
import type { Database } from '../db/pool.js';
import { sql } from '../db/pool.js';
import type { workerApplicationSchema } from '../validators/worker.js';

type WorkerApplication = z.infer<typeof workerApplicationSchema>;
export async function createWorkerApplication(db: Database, input: WorkerApplication) {
  const id = randomUUID();
  await db.query(sql('insert into public.worker_applications (id,name,phone,email,address,skills,experience,notes,status) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)', 'insert into worker_applications (id,name,phone,email,address,skills,experience,notes,status) values (?,?,?,?,?,?,?,?,?)'), [id, input.name, input.phone, input.email ?? null, input.address ?? null, input.skills, input.experience ?? null, input.notes ?? null, 'PENDING']);
  if (db.dialect === 'mysql') return (await db.query('select id,name,phone,email,address,skills,experience,notes,status,CAST(created_at AS CHAR) created_at from worker_applications where id=?', [id])).rows[0]!;
  return (await db.query('select id,name,phone,email,address,skills,experience,notes,status,created_at::text from public.worker_applications where id=$1', [id])).rows[0]!;
}

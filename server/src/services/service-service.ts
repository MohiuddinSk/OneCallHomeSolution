import type { DatabaseClient } from '../db/pool.js';
import { sql } from '../db/pool.js';
import { ApiError } from '../errors.js';

type ServiceRow = { id: string; name: string; slug: string; description: string | null; starting_price: string | null; category_id: string; category_name: string; category_slug: string };
const serviceSelect = `select s.id, s.name, s.slug, s.description, s.starting_price::text, c.id as category_id, c.name as category_name, c.slug as category_slug
  from public.services s join public.service_categories c on c.id = s.category_id
  where s.active = true and c.active = true`;
const serviceSelectMySql = `select s.id, s.name, s.slug, s.description, CAST(s.starting_price AS CHAR) as starting_price, c.id as category_id, c.name as category_name, c.slug as category_slug
  from services s join service_categories c on c.id = s.category_id
  where s.active = true and c.active = true`;
function present(row: ServiceRow) { return { id: row.id, name: row.name, slug: row.slug, description: row.description, startingPrice: row.starting_price, category: { id: row.category_id, name: row.category_name, slug: row.category_slug } }; }

export async function listServices(db: DatabaseClient) {
  const result = await db.query<ServiceRow>(sql(`${serviceSelect} order by c.name, s.name`, `${serviceSelectMySql} order by c.name, s.name`));
  return result.rows.map(present);
}
export async function getService(db: DatabaseClient, id: string) {
  const result = await db.query<ServiceRow>(sql(`${serviceSelect} and (s.id::text = $1 or s.slug = $1) limit 1`, `${serviceSelectMySql} and (s.id = ? or s.slug = ?) limit 1`), db.dialect === 'mysql' ? [id, id] : [id]);
  if (!result.rows[0]) throw new ApiError(404, 'SERVICE_NOT_FOUND', 'Service not found');
  return present(result.rows[0]);
}

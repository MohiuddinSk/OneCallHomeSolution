import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { database, withTransaction, type Database } from '../db/pool.js';

type Category = { name: string; slug: string; description: string };
type Service = { categorySlug: string; name: string; slug: string; description: string };

export async function runMySqlSeed(target: Database = database) {
  if (target.dialect !== 'mysql') throw new Error('Set DB_DIALECT=mysql before running mysql:seed');
  const seedPath = fileURLToPath(new URL('../../../supabase/migrations/20260813000200_seed_service_catalog.sql', import.meta.url));
  const pricePath = fileURLToPath(new URL('../../../supabase/migrations/20260820000100_update_service_starting_prices.sql', import.meta.url));
  const seed = await readFile(seedPath, 'utf8'); const pricesSql = await readFile(pricePath, 'utf8');
  const categorySection = seed.slice(seed.indexOf('insert into public.service_categories'), seed.indexOf('on conflict (slug) do update'));
  const serviceSection = seed.slice(seed.indexOf("('home-cleaning', 'House Cleaning'"), seed.indexOf(') as seeded'));
  const categoryTuple = /\('([^']+)',\s*'([^']+)',\s*'([^']+)'\)/g;
  const serviceTuple = /\('([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)'\)/g;
  const categories: Category[] = [...categorySection.matchAll(categoryTuple)].map(([, name, slug, description]) => ({ name: name!, slug: slug!, description: description! }));
  const services: Service[] = [...serviceSection.matchAll(serviceTuple)].map(([, categorySlug, name, slug, description]) => ({ categorySlug: categorySlug!, name: name!, slug: slug!, description: description! }));
  if (categories.length !== 8 || services.length !== 44) throw new Error('Static catalog source is incomplete');
  const prices = new Map([...pricesSql.matchAll(/\('([^']+)',\s*(null|[0-9]+)::numeric/g)].map(([, slug, price]) => [slug, price === 'null' ? null : Number(price)]));
  await withTransaction(target, async client => {
    for (const category of categories) {
      const found = await client.query<{ id: string }>('select id from service_categories where slug=?', [category.slug], 'seed-category-lookup');
      if (found.rows[0]) await client.query('update service_categories set name=?,description=? where id=?', [category.name, category.description, found.rows[0].id], 'seed-category-upsert');
      else await client.query('insert into service_categories (id,name,slug,description) values (?,?,?,?)', [randomUUID(), category.name, category.slug, category.description], 'seed-category-upsert');
    }
    for (const service of services) {
      const category = await client.query<{ id: string }>('select id from service_categories where slug=?', [service.categorySlug], 'seed-service-category-lookup');
      const found = await client.query<{ id: string }>('select id from services where slug=?', [service.slug], 'seed-service-lookup');
      const price = prices.get(service.slug) ?? null;
      if (found.rows[0]) await client.query('update services set category_id=?,name=?,description=?,starting_price=? where id=?', [category.rows[0]!.id, service.name, service.description, price, found.rows[0].id], 'seed-service-upsert');
      else await client.query('insert into services (id,category_id,name,slug,description,starting_price) values (?,?,?,?,?,?)', [randomUUID(), category.rows[0]!.id, service.name, service.slug, service.description, price], 'seed-service-upsert');
    }
  }, { begin: 'seed-transaction-begin', commit: 'seed-transaction-commit', rollback: 'seed-transaction-rollback' });
  console.info(`Seeded static catalog: ${categories.length} categories, ${services.length} services`);
}

if (process.argv[1]?.endsWith('mysql-seed.ts')) void runMySqlSeed().finally(async () => database.end());

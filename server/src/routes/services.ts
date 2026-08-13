import { Router } from 'express';
import type { Database } from '../db/pool.js';
import { getService, listServices } from '../services/service-service.js';

export function servicesRouter(db: Database) {
  const router = Router();
  router.get('/', async (_request, response, next) => {
    try { response.json({ success: true, data: await listServices(db) }); } catch (error) { next(error); }
  });
  router.get('/:id', async (request, response, next) => {
    try { response.json({ success: true, data: await getService(db, request.params.id) }); } catch (error) { next(error); }
  });
  return router;
}

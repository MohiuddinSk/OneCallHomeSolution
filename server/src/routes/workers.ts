import { Router } from 'express';
import type { Database } from '../db/pool.js';
import { contactLimiter } from '../middleware/rate-limiters.js';
import { createWorkerApplication } from '../services/worker-service.js';
import { parseInput } from '../utils/validation.js';
import { workerApplicationSchema } from '../validators/worker.js';

export function workersRouter(db: Database) {
  const router = Router();
  router.post('/', contactLimiter, async (request, response, next) => { try { response.status(201).json({ success: true, data: await createWorkerApplication(db, parseInput(workerApplicationSchema, request.body)) }); } catch (error) { next(error); } });
  return router;
}

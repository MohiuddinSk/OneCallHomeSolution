import { Router } from 'express';
import type { Database } from '../db/pool.js';
import { contactLimiter } from '../middleware/rate-limiters.js';
import { submitContact } from '../services/contact-service.js';
import { parseInput } from '../utils/validation.js';
import { contactSchema } from '../validators/contact.js';

export function contactRouter(db: Database) {
  const router = Router();
  router.post('/', contactLimiter, async (request, response, next) => {
    try {
      const result = await submitContact(db, parseInput(contactSchema, request.body));
      response.status(201).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  });
  return router;
}

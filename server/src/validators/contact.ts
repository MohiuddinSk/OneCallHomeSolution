import { z } from 'zod';
import { indianMobileSchema } from './booking.js';

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: indianMobileSchema,
  email: z.preprocess((value) => value === '' ? undefined : value, z.string().trim().email().max(254).optional()),
  message: z.string().trim().min(1).max(2000)
});

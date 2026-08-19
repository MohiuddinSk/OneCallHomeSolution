import { z } from 'zod';

const phone = z.string().trim().min(7).max(20).regex(/^[+0-9() -]+$/, 'Invalid phone number');

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone,
  email: z.preprocess((value) => value === '' ? undefined : value, z.string().trim().email().max(254).optional()),
  message: z.string().trim().min(1).max(2000)
});

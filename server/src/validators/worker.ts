import { z } from 'zod';

const phone = z.string().trim().min(7).max(20).regex(/^[+0-9() -]+$/);
export const workerApplicationSchema = z.object({
  name: z.string().trim().min(2).max(120), phone,
  email: z.preprocess((value) => value === '' ? undefined : value, z.string().trim().email().max(254).optional()),
  address: z.preprocess((value) => value === '' ? undefined : value, z.string().trim().max(1000).optional()),
  skills: z.string().trim().min(2).max(2000),
  experience: z.preprocess((value) => value === '' ? undefined : value, z.string().trim().max(1000).optional()),
  notes: z.preprocess((value) => value === '' ? undefined : value, z.string().trim().max(2000).optional())
});

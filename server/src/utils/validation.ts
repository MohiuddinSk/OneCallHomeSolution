import type { ZodType } from 'zod';
import { ApiError } from '../errors.js';

export function parseInput<T>(schema: ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid request information');
  return parsed.data;
}

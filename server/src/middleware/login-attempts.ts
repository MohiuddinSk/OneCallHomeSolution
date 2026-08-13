import type { RequestHandler } from 'express';
import { ApiError } from '../errors.js';

const windowMs = 15 * 60 * 1000;
const maxFailures = 5;
const failures = new Map<string, { count: number; resetAt: number }>();
function keyFor(request: { ip?: string }) { return request.ip ?? 'unknown'; }

export const loginAttemptGuard: RequestHandler = (request, _response, next) => {
  const entry = failures.get(keyFor(request));
  if (entry && entry.resetAt <= Date.now()) failures.delete(keyFor(request));
  else if (entry && entry.count >= maxFailures) return next(new ApiError(429, 'RATE_LIMITED', 'Too many requests. Please try again later.'));
  next();
};
export function recordLoginFailure(request: { ip?: string }) {
  const key = keyFor(request); const existing = failures.get(key); const now = Date.now();
  failures.set(key, { count: (existing && existing.resetAt > now ? existing.count : 0) + 1, resetAt: existing?.resetAt && existing.resetAt > now ? existing.resetAt : now + windowMs });
}
export function clearLoginFailures(request: { ip?: string }) { failures.delete(keyFor(request)); }
export function resetLoginAttemptsForTests() { failures.clear(); }

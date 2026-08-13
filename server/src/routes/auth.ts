import { Router } from 'express';
import type { Database } from '../db/pool.js';
import { clearLoginFailures, loginAttemptGuard, recordLoginFailure } from '../middleware/login-attempts.js';
import { readCookie, sessionCookieOptions, setSessionCookie } from '../middleware/auth.js';
import { getAuthenticatedSession, loginAdmin, revokeSession, SESSION_COOKIE_NAME } from '../services/auth-service.js';
import { loginSchema } from '../validators/auth.js';
import { parseInput } from '../utils/validation.js';
import { ApiError } from '../errors.js';

export function authRouter(db: Database) {
  const router = Router();
  router.post('/login', loginAttemptGuard, async (request, response, next) => {
    try {
      const input = parseInput(loginSchema, request.body);
      const result = await loginAdmin(db, input.email, input.password);
      clearLoginFailures(request);
      setSessionCookie(response, result.token, result.expiresAt);
      response.json({ success: true, data: { admin: result.admin } });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'INVALID_CREDENTIALS') recordLoginFailure(request);
      next(error);
    }
  });
  router.post('/logout', async (request, response, next) => {
    try {
      const token = readCookie(request, SESSION_COOKIE_NAME);
      if (token) await revokeSession(db, token);
      response.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions);
      response.json({ success: true, data: { loggedOut: true } });
    } catch (error) { next(error); }
  });
  router.get('/me', async (request, response, next) => {
    try {
      const token = readCookie(request, SESSION_COOKIE_NAME);
      if (!token) throw new ApiError(401, 'AUTHENTICATION_REQUIRED', 'Authentication is required');
      const authenticated = await getAuthenticatedSession(db, token);
      if (!authenticated) throw new ApiError(401, 'AUTHENTICATION_REQUIRED', 'Authentication is required');
      setSessionCookie(response, token, authenticated.session.expiresAt);
      response.json({ success: true, data: { admin: authenticated.admin } });
    } catch (error) { next(error); }
  });
  return router;
}

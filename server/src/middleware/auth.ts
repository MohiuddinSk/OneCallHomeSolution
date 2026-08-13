import type { CookieOptions, RequestHandler } from 'express';
import { env } from '../config/env.js';
import { ApiError } from '../errors.js';
import { getAuthenticatedSession, SESSION_COOKIE_NAME, type AdminRole } from '../services/auth-service.js';
import type { Database } from '../db/pool.js';

export const sessionCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/'
};

export function readCookie(request: { headers: { cookie?: string } }, name: string) {
  const cookie = request.headers.cookie;
  if (!cookie) return undefined;
  for (const part of cookie.split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) return decodeURIComponent(value.join('='));
  }
  return undefined;
}

export function setSessionCookie(response: Parameters<RequestHandler>[1], token: string, expiresAt: Date) {
  response.cookie(SESSION_COOKIE_NAME, token, { ...sessionCookieOptions, expires: expiresAt });
}

export function requireAuthentication(db: Database): RequestHandler {
  return async (request, response, next) => {
    try {
      const token = readCookie(request, SESSION_COOKIE_NAME);
      if (!token) throw new ApiError(401, 'AUTHENTICATION_REQUIRED', 'Authentication is required');
      const authenticated = await getAuthenticatedSession(db, token);
      if (!authenticated) throw new ApiError(401, 'AUTHENTICATION_REQUIRED', 'Authentication is required');
      request.admin = authenticated.admin;
      request.adminSession = authenticated.session;
      setSessionCookie(response, token, authenticated.session.expiresAt);
      next();
    } catch (error) { next(error); }
  };
}

export function requireRole(...roles: AdminRole[]): RequestHandler {
  return (request, _response, next) => {
    if (!request.admin) return next(new ApiError(401, 'AUTHENTICATION_REQUIRED', 'Authentication is required'));
    if (!roles.includes(request.admin.role)) return next(new ApiError(403, 'FORBIDDEN', 'You do not have permission to access this resource'));
    next();
  };
}

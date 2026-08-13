import type { AuthenticatedAdmin } from '../services/auth-service.js';

declare global {
  namespace Express {
    interface Request {
      admin?: AuthenticatedAdmin;
      adminSession?: { id: string; expiresAt: Date };
    }
  }
}

export {};

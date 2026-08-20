import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

// Test runs provide their own explicit environment file. Loading the developer
// `.env` here would make optional live notification credentials visible to tests.
if (process.env.NODE_ENV !== 'test') config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)) });

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DB_DIALECT: z.enum(['postgres', 'mysql']).default('postgres'),
  PORT: z.coerce.number().int().positive().default(3000),
  CORS_ORIGIN: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z.string().url().optional(),
  DB_HOST: z.string().min(1).optional(),
  DB_PORT: z.coerce.number().int().positive().max(65535).optional(),
  DB_NAME: z.string().min(1).optional(),
  DB_USER: z.string().min(1).optional(),
  DB_PASSWORD: z.string().min(1).optional(),
  MYSQL_BOOTSTRAP_MODE: z.enum(['info', 'init', 'seed', 'bootstrap-admin', 'smoke']).optional(),
  SESSION_SECRET: z.string().min(32),
  SESSION_IDLE_MINUTES: z.coerce.number().int().min(5).max(24 * 60).default(30),
  SESSION_ABSOLUTE_HOURS: z.coerce.number().int().min(1).max(24 * 14).default(12),
  FAST2SMS_API_KEY: z.string().min(1).optional(),
  BUSINESS_EMAIL: z.string().email().optional(),
  SMTP_HOST: z.string().min(1).optional(),
  SMTP_PORT: z.coerce.number().int().positive().max(65535).optional(),
  SMTP_USER: z.string().min(1).optional(),
  SMTP_PASSWORD: z.string().min(1).optional(),
  SMTP_FROM: z.string().email().optional(),
  SUPABASE_PROJECT_REF: z.string().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional()
}).superRefine((value, context) => {
  if (value.DB_DIALECT === 'postgres' && !value.DATABASE_URL) {
    context.addIssue({ code: 'custom', path: ['DATABASE_URL'], message: 'DATABASE_URL is required when DB_DIALECT=postgres' });
  }
  if (value.DB_DIALECT === 'mysql') {
    for (const key of ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'] as const) {
      if (value[key] === undefined) context.addIssue({ code: 'custom', path: [key], message: `${key} is required when DB_DIALECT=mysql` });
    }
  }
});

export const env = environmentSchema.parse(process.env);

import 'dotenv/config';
import { z } from 'zod';

/**
 * Every environment variable the app depends on, validated once at boot.
 *
 * If anything here is missing or malformed, the process exits immediately
 * with a clear message — instead of the app starting "successfully" and
 * failing confusingly the first time a request needs, say, a JWT secret
 * that was never set.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  API_VERSION: z.string().min(1).default('v1'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  JWT_ACCESS_SECRET: z.string().min(16, 'JWT_ACCESS_SECRET must be at least 16 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().min(1).default('15m'),
  JWT_REFRESH_SECRET: z.string().min(16, 'JWT_REFRESH_SECRET must be at least 16 characters'),
  JWT_REFRESH_EXPIRES_IN: z.string().min(1).default('30d'),

  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(4).max(20).default(12),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),

  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'http', 'debug']).default('info'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Intentionally uses console here, not the winston logger — the logger
  // itself may depend on env vars (e.g. LOG_LEVEL), so we can't assume it's
  // safe to use before validation has succeeded.
  console.error('❌ Invalid environment configuration:');
  for (const issue of parsed.error.issues) {
    console.error(`   ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';
export const isDevelopment = env.NODE_ENV === 'development';
export const isTest = env.NODE_ENV === 'test';

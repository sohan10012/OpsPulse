import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: new URL('../../../.env', import.meta.url).pathname });
dotenv.config(); // Also check server/.env or process.env

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/opspulse'),
  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET must be at least 16 characters')
    .default('dev_opspulse_jwt_secret_change_in_production_32chars'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  COOKIE_NAME: z.string().min(1).default('opspulse_token'),
  MONITOR_TICK_INTERVAL_SECONDS: z.coerce.number().int().min(5).max(3600).default(15),
  MONITOR_CONCURRENCY_LIMIT: z.coerce.number().int().min(1).max(50).default(5),
  MONITOR_MAX_RESPONSE_BYTES: z.coerce.number().int().min(1024).max(10485760).default(1048576),
  HEALTHCHECK_RETENTION_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  ACTIVITY_LOG_RETENTION_DAYS: z.coerce.number().int().min(1).max(3650).default(90),
  MONITOR_ALLOW_SIMULATED: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

if (
  parsed.data.NODE_ENV === 'production' &&
  parsed.data.JWT_SECRET.startsWith('dev_opspulse_jwt_secret')
) {
  console.error('FATAL: Default JWT_SECRET must not be used in production.');
  process.exit(1);
}

export const env = parsed.data;

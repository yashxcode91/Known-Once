import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().trim().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z
    .string()
    .trim()
    .regex(/^\d+(?:[smhd])?$/, 'JWT_EXPIRES_IN must be seconds or a duration like 15m, 1h, 7d')
    .default('15m'),
  COOKIE_NAME: z.string().default('student_wellbeing_token'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  TRUST_PROXY: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  CSRF_COOKIE_NAME: z.string().default('XSRF-TOKEN'),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REDIRECT_URI: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment configuration');
}

function normalizeClientOrigin(rawOrigin: string, isProduction: boolean): string {
  const trimmed = rawOrigin.trim();
  if (!trimmed || trimmed === '*' || trimmed === 'null') {
    throw new Error(`Invalid CLIENT_ORIGIN configuration: "${rawOrigin}"`);
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`CLIENT_ORIGIN must be a valid URL with protocol: "${rawOrigin}"`);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`CLIENT_ORIGIN must use http or https protocol: "${rawOrigin}"`);
  }

  if (isProduction && parsed.protocol !== 'https:') {
    throw new Error(`CLIENT_ORIGIN must use https in production: "${rawOrigin}"`);
  }

  if (parsed.username || parsed.password || parsed.search || parsed.hash || parsed.pathname !== '/') {
    throw new Error(
      `CLIENT_ORIGIN must be an origin only (no path, query, hash, or credentials): "${rawOrigin}"`,
    );
  }

  return parsed.origin;
}

const cookieSecure = parsed.data.COOKIE_SECURE ?? parsed.data.NODE_ENV === 'production';
if (parsed.data.COOKIE_SAME_SITE === 'none' && !cookieSecure) {
  throw new Error('COOKIE_SAME_SITE=none requires COOKIE_SECURE=true (browsers reject insecure SameSite=None cookies)');
}

export const env = {
  ...parsed.data,
  CLIENT_ORIGIN: normalizeClientOrigin(
    parsed.data.CLIENT_ORIGIN,
    parsed.data.NODE_ENV === 'production',
  ),
  isProduction: parsed.data.NODE_ENV === 'production',
  isTest: parsed.data.NODE_ENV === 'test',
  cookieSecure,
  trustProxy: parsed.data.TRUST_PROXY ?? parsed.data.NODE_ENV === 'production',
};

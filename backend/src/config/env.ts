import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { z } from 'zod';

// Load environment variables from .env file
dotenv.config();

const FORBIDDEN_WEAK_SECRETS = new Set([
  'c94d0e9f1a8b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d',
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  'oldverse-admin-secret',
  'change-me-in-production-min-32-chars',
  'supersecretkey12345678901234567890'
]);

const boolFlag = (defaultValue: boolean) =>
  z.preprocess((val) => {
    if (val === undefined || val === '') return defaultValue;
    if (typeof val === 'boolean') return val;
    const normalized = String(val).trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
    return defaultValue;
  }, z.boolean());

export function validateSecretStrength(secret: string | undefined, name: string): string {
  if (!secret || secret.trim().length < 32) {
    throw new Error(`${name} is required in production and must be at least 32 characters long.`);
  }
  const trimmed = secret.trim();
  if (FORBIDDEN_WEAK_SECRETS.has(trimmed.toLowerCase()) || FORBIDDEN_WEAK_SECRETS.has(trimmed)) {
    throw new Error(`${name} uses a forbidden default or weak placeholder value. Rotate immediately.`);
  }
  const uniqueChars = new Set(trimmed).size;
  if (uniqueChars < 10) {
    throw new Error(`${name} has insufficient character entropy (minimum 10 distinct characters required).`);
  }
  return trimmed;
}

const rawEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  HOST: z.string().default('0.0.0.0'),
  DATABASE_URL: z.string().default('postgresql://postgres:postgres@localhost:5432/theoldverse_ott?schema=public'),
  WEB_ORIGIN: z.string().default('http://localhost:3000'),
  STUDIO_ORIGIN: z.string().default('http://localhost:3001'),
  CORS_ORIGINS: z.string().optional(),
  API_ORIGIN: z.string().default('http://localhost:4000'),
  SESSION_SECRET: z.string().optional(),
  TRUST_PROXY: boolFlag(false),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),

  // Email / Brevo Transactional API & SMTP
  BREVO_API_KEY: z.string().optional(),
  BREVO_SENDER_EMAIL: z.string().optional(),
  BREVO_SENDER_NAME: z.string().default('TheOldverse OTT'),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_FROM: z.string().default('TheOldverse OTT <no-reply@theoldverse.tv>'),
  ENABLE_DEV_EMAIL_ADAPTER: z.string().optional(),

  // Verification policy (enforced in production; configurable in dev/test)
  REQUIRE_EMAIL_VERIFICATION: z.string().optional(),

  // In-Memory Database Fallback (dev/test only)
  USE_IN_MEMORY_DB: boolFlag(false),

  // Supabase Cloud Architecture
  SUPABASE_URL: z.string().optional(),
  SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),

  // Strict Admin Portal Email Allowlist (comma-separated; defaults strictly to sole owner/admin email)
  ADMIN_ALLOWED_EMAILS: z.string().default('vivekrautela03@gmail.com'),

  // Internal Media Worker Service Binding & Service-to-Service Auth
  WORKER_URL: z.string().optional(),
  WORKER_AUTH_SECRET: z.string().optional(),

  // Distributed Rate Limiter Store (Upstash Redis REST optional; Supabase Postgres / in-memory fallback)
  UPSTASH_REDIS_REST_URL: z.string().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),

  // Cloudinary Central Media Storage (configured strictly via environment variables)
  CLOUDINARY_CLOUD_NAME: z.string().default(''),
  CLOUDINARY_API_KEY: z.string().default(''),
  CLOUDINARY_API_SECRET: z.string().default(''),
  CLOUDINARY_URL: z.string().optional()
});

export interface Env {
  NODE_ENV: 'development' | 'production' | 'test';
  PORT: number;
  HOST: string;
  DATABASE_URL: string;
  WEB_ORIGIN: string;
  STUDIO_ORIGIN: string;
  CORS_ORIGINS?: string;
  API_ORIGIN: string;
  SESSION_SECRET: string;
  TRUST_PROXY: boolean;
  TRUST_PROXY_HOPS: number;
  BREVO_API_KEY?: string;
  BREVO_SENDER_EMAIL?: string;
  BREVO_SENDER_NAME: string;
  SMTP_HOST?: string;
  SMTP_PORT?: number;
  SMTP_USER?: string;
  SMTP_PASSWORD?: string;
  SMTP_FROM: string;
  ENABLE_DEV_EMAIL_ADAPTER: boolean;
  REQUIRE_EMAIL_VERIFICATION: boolean;
  USE_IN_MEMORY_DB: boolean;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  ADMIN_ALLOWED_EMAILS: string;
  WORKER_URL?: string;
  WORKER_AUTH_SECRET?: string;
  UPSTASH_REDIS_REST_URL?: string;
  UPSTASH_REDIS_REST_TOKEN?: string;
  CLOUDINARY_CLOUD_NAME: string;
  CLOUDINARY_API_KEY: string;
  CLOUDINARY_API_SECRET: string;
  CLOUDINARY_URL?: string;
}

const EPHEMERAL_DEV_SECRET = crypto.randomBytes(32).toString('hex');

export function parseEnv(source: Record<string, string | undefined>): Env {
  const parsed = rawEnvSchema.parse(source);
  const isProd = parsed.NODE_ENV === 'production';

  let sessionSecret: string;
  if (isProd) {
    // SEC-03: Fail fast in production if SESSION_SECRET is missing, short, or weak
    sessionSecret = validateSecretStrength(parsed.SESSION_SECRET, 'SESSION_SECRET');
  } else {
    const provided = parsed.SESSION_SECRET?.trim();
    sessionSecret = provided && provided.length >= 32 ? provided : EPHEMERAL_DEV_SECRET;
  }

  // SEC-05: Never permit dev email adapter in production; enforce email verification in production
  const enableDevEmailAdapter = isProd
    ? false
    : parsed.ENABLE_DEV_EMAIL_ADAPTER === undefined
    ? true
    : parsed.ENABLE_DEV_EMAIL_ADAPTER === 'true' || parsed.ENABLE_DEV_EMAIL_ADAPTER === '1';

  const requireEmailVerification = isProd
    ? true
    : parsed.REQUIRE_EMAIL_VERIFICATION === 'true' || parsed.REQUIRE_EMAIL_VERIFICATION === '1';

  // SEC-04: Validate worker auth secret if provided in production
  if (isProd && parsed.WORKER_AUTH_SECRET) {
    validateSecretStrength(parsed.WORKER_AUTH_SECRET, 'WORKER_AUTH_SECRET');
  }

  return {
    ...parsed,
    SESSION_SECRET: sessionSecret,
    ENABLE_DEV_EMAIL_ADAPTER: enableDevEmailAdapter,
    REQUIRE_EMAIL_VERIFICATION: requireEmailVerification
  };
}

let parsedEnv: Env;

try {
  parsedEnv = parseEnv(process.env);
} catch (error: any) {
  if (error && Array.isArray(error.issues)) {
    const errorMessages = error.issues.map((e: any) => `${e.path.join('.')}: ${e.message}`).join(', ');
    console.error(`[Env] Invalid environment configuration: ${errorMessages}`);
  } else if (error instanceof Error) {
    console.error(`[Env] Startup configuration error: ${error.message}`);
  }
  throw error;
}

export const env: Env = parsedEnv;

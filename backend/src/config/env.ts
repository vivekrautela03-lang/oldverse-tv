import dotenv from 'dotenv';
import { z } from 'zod';

// Load environment variables from .env file
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  HOST: z.string().default('0.0.0.0'),
  DATABASE_URL: z.string().default('postgresql://postgres:postgres@localhost:5432/theoldverse_ott?schema=public'),
  WEB_ORIGIN: z.string().default('http://localhost:3000'),
  STUDIO_ORIGIN: z.string().default('http://localhost:3001'),
  CORS_ORIGINS: z.string().optional(),
  API_ORIGIN: z.string().default('http://localhost:4000'),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must be at least 32 characters long').default('c94d0e9f1a8b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d'),
  TRUST_PROXY: z.preprocess((val) => val === 'true' || val === '1' || val === true, z.boolean()).default(false),

  // Email / Brevo Transactional API & SMTP
  BREVO_API_KEY: z.string().optional(),
  BREVO_SENDER_EMAIL: z.string().optional(),
  BREVO_SENDER_NAME: z.string().default('TheOldverse OTT'),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_FROM: z.string().default('TheOldverse OTT <no-reply@theoldverse.tv>'),
  ENABLE_DEV_EMAIL_ADAPTER: z.preprocess((val) => val === undefined || val === 'true' || val === '1' || val === true, z.boolean()).default(true),

  // Verification policy (require verified email before login)
  REQUIRE_EMAIL_VERIFICATION: z.preprocess((val) => val === 'true' || val === '1' || val === true, z.boolean()).default(false),

  // In-Memory Database Fallback (allows instant local dev without running PostgreSQL service)
  USE_IN_MEMORY_DB: z.preprocess((val) => val === 'true' || val === '1' || val === true, z.boolean()).default(false),

  // Supabase Cloud Architecture
  SUPABASE_URL: z.string().optional(),
  SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),

  // Internal Media Worker Service Binding (injected at runtime on Vercel via WORKER_URL)
  WORKER_URL: z.string().optional(),

  // Cloudinary Central Media Storage (configured strictly via environment variables)
  CLOUDINARY_CLOUD_NAME: z.string().default(''),
  CLOUDINARY_API_KEY: z.string().default(''),
  CLOUDINARY_API_SECRET: z.string().default(''),
  CLOUDINARY_URL: z.string().optional()
});

export type Env = z.infer<typeof envSchema>;

let parsedEnv: Env;

try {
  parsedEnv = envSchema.parse(process.env);
} catch (error: any) {
  if (error && Array.isArray(error.issues)) {
    const errorMessages = error.issues.map((e: any) => `${e.path.join('.')}: ${e.message}`).join(', ');
    console.error(`Invalid environment configuration: ${errorMessages}`);
  }
  // Provide safe defaults in test mode
  if (process.env.NODE_ENV === 'test') {
    parsedEnv = envSchema.parse({
      NODE_ENV: 'test',
      SESSION_SECRET: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'
    });
  } else {
    throw error;
  }
}

export const env = parsedEnv;

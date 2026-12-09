import crypto from 'node:crypto';
import Fastify, { FastifyInstance } from 'fastify';
import fastifyCookie from '@fastify/cookie';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import { env } from './config/env.js';
import { SECURITY_CONFIG } from './config/security.js';
import { authRoutes } from './routes/auth.routes.js';
import { contentRoutes } from './routes/content.routes.js';
import { playbackRoutes } from './routes/playback.routes.js';
import { adminRoutes } from './routes/admin.routes.js';

const VERIFIED_PRODUCTION_ORIGINS = [
  'https://oldverse-tv.vercel.app',
  'https://theoldverse.tv',
  'https://www.theoldverse.tv',
  'https://studio.theoldverse.tv'
];

const DEV_LOCAL_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:4000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  'http://127.0.0.1:4000',
  'http://127.0.0.1:5173'
];

function normalizeOrigin(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * SEC-01: Explicit Origin Allowlist (fail-closed).
 * - Production: ONLY verified Oldverse TV production domains + explicitly configured HTTPS origins.
 *   Never allows wildcard `*.vercel.app`, tunnels, localhost, or private LAN IPs in production.
 * - Development / Test: Allows verified origins + explicit local development origins.
 *   Always rejects unknown external origins and malformed origin headers.
 */
export function isOriginAllowed(
  originStr?: string,
  nodeEnv: 'development' | 'production' | 'test' = env.NODE_ENV,
  configuredOrigins?: { webOrigin?: string; studioOrigin?: string; apiOrigin?: string; corsOrigins?: string }
): boolean {
  if (!originStr || typeof originStr !== 'string') return false;

  const normalized = normalizeOrigin(originStr);
  if (!normalized) return false;

  const isProd = nodeEnv === 'production';
  const allowlist = new Set<string>(VERIFIED_PRODUCTION_ORIGINS);

  const cfg = configuredOrigins ?? {
    webOrigin: env.WEB_ORIGIN,
    studioOrigin: env.STUDIO_ORIGIN,
    apiOrigin: env.API_ORIGIN,
    corsOrigins: env.CORS_ORIGINS
  };

  const candidates = [
    cfg.webOrigin,
    cfg.studioOrigin,
    cfg.apiOrigin,
    ...(cfg.corsOrigins ? cfg.corsOrigins.split(',') : [])
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    const norm = normalizeOrigin(candidate);
    if (!norm) continue;
    // In production, ignore insecure http:// or localhost entries accidentally left in env
    if (isProd) {
      const u = new URL(norm);
      if (u.protocol !== 'https:' || u.hostname === 'localhost' || u.hostname === '127.0.0.1') {
        continue;
      }
    }
    allowlist.add(norm);
  }

  if (allowlist.has(normalized)) {
    return true;
  }

  if (!isProd) {
    if (DEV_LOCAL_ORIGINS.includes(normalized)) {
      return true;
    }
    const u = new URL(normalized);
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') {
      return true;
    }
    if (nodeEnv === 'development') {
      const isPrivateLan =
        /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(u.hostname) ||
        /^192\.168\.\d{1,3}\.\d{1,3}$/.test(u.hostname) ||
        /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(u.hostname);
      if (isPrivateLan) {
        return true;
      }
    }
  }

  return false;
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

const PRIVATE_API_PREFIXES = ['/api/v1/auth', '/api/v1/playback', '/api/v1/admin', '/api/v1/studio'];

export function buildApp(): FastifyInstance {
  const isProd = env.NODE_ENV === 'production';

  const app = Fastify({
    logger:
      env.NODE_ENV === 'test'
        ? false
        : {
            level: isProd ? 'info' : 'debug',
            redact: {
              paths: [
                'req.headers.cookie',
                'req.headers.authorization',
                'req.headers["x-csrf-token"]',
                'req.headers["x-worker-auth"]',
                'req.body.password',
                'req.body.confirmPassword',
                'req.body.newPassword',
                'req.body.currentPassword',
                'req.body.token',
                'req.body.otp'
              ],
              censor: '[REDACTED]'
            }
          },
    // Bounded trusted proxy hops via TrustProxyFunction to prevent arbitrary X-Forwarded-For spoofing (SEC-06)
    trustProxy:
      env.TRUST_PROXY || isProd
        ? (_address: string, hop: number) => hop <= (env.TRUST_PROXY ? env.TRUST_PROXY_HOPS : 1)
        : false,
    bodyLimit: 1024 * 1024 // 1 MB JSON body cap
  });

  // 1. Security Headers via Helmet
  app.register(fastifyHelmet, {
    contentSecurityPolicy: isProd,
    crossOriginResourcePolicy: { policy: 'same-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    hsts: isProd ? { maxAge: 63072000, includeSubDomains: true, preload: true } : false
  });

  // 2. Strict Explicit-Allowlist CORS Configuration (SEC-01)
  app.register(fastifyCors, {
    origin: (origin, cb) => {
      // Non-browser / same-origin requests without Origin header do not need CORS headers
      if (!origin) {
        return cb(null, false);
      }
      if (isOriginAllowed(origin)) {
        return cb(null, true);
      }
      return cb(null, false);
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Requested-With'],
    exposedHeaders: ['Retry-After', 'X-RateLimit-Limit', 'X-RateLimit-Remaining'],
    maxAge: 600
  });

  // 3. Cookie Parser
  app.register(fastifyCookie, {
    secret: env.SESSION_SECRET,
    hook: 'onRequest'
  });

  // Safely parse JSON bodies and allow empty body (e.g. POST /logout)
  app.addContentTypeParser('application/json', { parseAs: 'string' }, (_req, body: string, done) => {
    if (!body || typeof body !== 'string' || body.trim() === '') {
      return done(null, {});
    }
    try {
      const json = JSON.parse(body);
      done(null, json);
    } catch (err: any) {
      err.statusCode = 400;
      done(err, undefined);
    }
  });

  // 4. Private API Cache-Control Headers (API-02)
  app.addHook('onSend', async (req, reply, payload) => {
    const urlPath = (req.url || '').split('?')[0];
    if (PRIVATE_API_PREFIXES.some((prefix) => urlPath.startsWith(prefix))) {
      reply.header('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      reply.header('Pragma', 'no-cache');
      reply.header('Expires', '0');
    }
    return payload;
  });

  // 5. Robust CSRF Protection on State-Changing Requests (SEC-02)
  app.addHook('preHandler', async (req, reply) => {
    const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
    if (!isMutation) return;

    const originHeader = typeof req.headers['origin'] === 'string' ? req.headers['origin'].trim() : '';
    const refererHeader = typeof req.headers['referer'] === 'string' ? req.headers['referer'].trim() : '';
    const authHeader = typeof req.headers['authorization'] === 'string' ? req.headers['authorization'].trim() : '';
    const hasBearerAuth = authHeader.toLowerCase().startsWith('bearer ');
    const hasSessionCookie = Boolean(
      req.cookies?.[SECURITY_CONFIG.SESSION_COOKIE_NAME] || req.cookies?.[SECURITY_CONFIG.REFRESH_COOKIE_NAME]
    );

    // 5a. Always validate Origin / Referer whenever present
    if (originHeader) {
      if (!isOriginAllowed(originHeader)) {
        req.log.warn({ origin: originHeader, url: req.url }, 'Blocked untrusted Origin on mutation');
        return reply.status(403).send({
          error: 'CSRF_ORIGIN_REJECTED',
          message: 'Cross-site request forgery protection rejected an untrusted origin.'
        });
      }
    } else if (refererHeader) {
      if (!isOriginAllowed(refererHeader)) {
        req.log.warn({ referer: refererHeader, url: req.url }, 'Blocked untrusted Referer on mutation');
        return reply.status(403).send({
          error: 'CSRF_ORIGIN_REJECTED',
          message: 'Cross-site request forgery protection rejected an untrusted referer.'
        });
      }
    } else if (hasSessionCookie && !hasBearerAuth) {
      // Cookie-authenticated browser mutations MUST include a valid Origin or Referer
      req.log.warn({ url: req.url }, 'Blocked cookie-authenticated mutation missing Origin and Referer');
      return reply.status(403).send({
        error: 'CSRF_ORIGIN_REQUIRED',
        message: 'Cross-site request forgery protection requires a valid Origin header.'
      });
    }

    // 5b. Double-submit CSRF token validation for cookie-authenticated mutations
    // (Skip for pure Authorization: Bearer API clients without session cookies, and skip public pre-auth login/register)
    const urlPath = (req.url || '').split('?')[0];
    const isPreAuthEndpoint =
      urlPath === '/api/v1/auth/login' ||
      urlPath === '/api/v1/auth/register' ||
      urlPath === '/api/v1/auth/verify-otp' ||
      urlPath === '/api/v1/auth/verify-email' ||
      urlPath === '/api/v1/auth/resend-verification' ||
      urlPath === '/api/v1/auth/forgot-password' ||
      urlPath === '/api/v1/auth/reset-password' ||
      urlPath === '/api/v1/admin/login' ||
      urlPath === '/api/v1/studio/login';

    if (hasSessionCookie && !hasBearerAuth && !isPreAuthEndpoint) {
      const csrfCookie = req.cookies?.[SECURITY_CONFIG.CSRF_COOKIE_NAME];
      const rawCsrfHeader = req.headers[SECURITY_CONFIG.CSRF_HEADER_NAME];
      const csrfHeader = typeof rawCsrfHeader === 'string' ? rawCsrfHeader.trim() : '';

      if (!csrfCookie || !csrfHeader || csrfCookie.length < 32 || !timingSafeStringEqual(csrfCookie, csrfHeader)) {
        req.log.warn({ url: req.url }, 'Blocked mutation with missing or invalid CSRF token');
        return reply.status(403).send({
          error: 'CSRF_TOKEN_INVALID',
          message: 'Invalid or missing CSRF security token. Please refresh and try again.'
        });
      }
    }
  });

  // 6. Health Check Endpoints (direct and under /api/* for Vercel Services rewrite)
  const healthHandler = async () => ({
    status: 'ok',
    service: 'TheOldverse OTT Auth Service',
    timestamp: new Date().toISOString()
  });
  app.get('/health', healthHandler);
  app.get('/api/health', healthHandler);
  app.get('/api/v1/health', healthHandler);

  // 7. Register Authentication, Content, Playback, and Studio Admin API Routes
  app.register(authRoutes, { prefix: '/api/v1/auth' });
  app.register(contentRoutes, { prefix: '/api/v1/content' });
  app.register(playbackRoutes, { prefix: '/api/v1/playback' });
  app.register(adminRoutes, { prefix: '/api/v1/admin' });
  app.register(adminRoutes, { prefix: '/api/v1/studio' });

  return app;
}

export const app = buildApp();
export default app;

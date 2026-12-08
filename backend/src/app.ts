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

export function buildApp(): FastifyInstance {
  const app = Fastify({
    logger:
      env.NODE_ENV === 'test'
        ? false
        : {
            level: env.NODE_ENV === 'production' ? 'info' : 'debug',
            redact: {
              paths: [
                'req.headers.cookie',
                'req.headers.authorization',
                'req.body.password',
                'req.body.confirmPassword',
                'req.body.newPassword',
                'req.body.token'
              ],
              censor: '[REDACTED]'
            }
          },
    trustProxy: true
  });

  // 1. Security Headers via Helmet
  app.register(fastifyHelmet, {
    contentSecurityPolicy: env.NODE_ENV === 'production',
    crossOriginResourcePolicy: { policy: 'same-origin' }
  });

  // Helper to validate allowed origins including localhost, LAN private IPs, and public tunnels (Cloudflare, localtunnel, etc.)
  const isOriginAllowed = (originStr?: string): boolean => {
    if (!originStr) return true;
    try {
      const url = new URL(originStr);
      const hostname = url.hostname;

      // Allow any public tunnel host, deployment preview host, or theoldverse.tv domain
      if (
        hostname.endsWith('.trycloudflare.com') ||
        hostname.endsWith('.loca.lt') ||
        hostname.endsWith('.ngrok-free.app') ||
        hostname.endsWith('.ngrok.io') ||
        hostname.endsWith('.pinggy.link') ||
        hostname.endsWith('.theoldverse.tv') ||
        hostname === 'theoldverse.tv' ||
        hostname.endsWith('.vercel.app') ||
        hostname.endsWith('.onrender.com') ||
        hostname.endsWith('.up.railway.app')
      ) {
        return true;
      }

      const extraOrigins = (env.CORS_ORIGINS || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const allowedExact = [
        env.WEB_ORIGIN,
        env.STUDIO_ORIGIN,
        env.API_ORIGIN,
        ...extraOrigins,
        'http://localhost:3000',
        'http://localhost:3001',
        'http://localhost:5173',
        'http://127.0.0.1:3000',
        'http://127.0.0.1:3001',
        'http://127.0.0.1:5173'
      ];
      if (allowedExact.includes(url.origin) || allowedExact.includes(originStr)) {
        return true;
      }

      if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return true;
      }

      // Check private LAN IP ranges (10.x, 192.168.x, 172.16-31.x) or mDNS .local
      const isPrivateIp =
        /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
        /^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
        /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
        hostname.endsWith('.local');

      if (isPrivateIp) {
        return true;
      }

      // In development, permit origins so remote client testing is never blocked
      if (env.NODE_ENV === 'development') {
        return true;
      }

      return false;
    } catch {
      return true;
    }
  };

  // 2. Strict CORS Configuration with LAN & Tunnel support
  app.register(fastifyCors, {
    origin: (origin, cb) => {
      if (!origin || isOriginAllowed(origin)) {
        return cb(null, true);
      }
      if (env.NODE_ENV === 'production') {
        return cb(new Error('Origin not allowed by CORS'), false);
      }
      return cb(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Cookie']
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

  // 4. CSRF Protection for state-changing requests with LAN support
  app.addHook('preHandler', async (req, reply) => {
    const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
    if (!isMutation) return;

    // Check Origin or Referer header against allowed domains
    const origin = req.headers['origin'] || req.headers['referer'];
    if (origin && typeof origin === 'string') {
      if (!isOriginAllowed(origin)) {
        req.log.warn({ origin }, 'Blocked potential CSRF request');
        return reply.status(403).send({
          error: 'CSRF_REJECTED',
          message: 'Cross-site request forgery protection rejected this request.'
        });
      }
    }
  });

  // 5. Health Check Endpoints (direct and under /api/* for Vercel Services rewrite)
  const healthHandler = async () => ({
    status: 'ok',
    service: 'TheOldverse OTT Auth Service',
    timestamp: new Date().toISOString()
  });
  app.get('/health', healthHandler);
  app.get('/api/health', healthHandler);
  app.get('/api/v1/health', healthHandler);

  // 6. Register Authentication, Content, Playback, and Studio Admin API Routes
  app.register(authRoutes, { prefix: '/api/v1/auth' });
  app.register(contentRoutes, { prefix: '/api/v1/content' });
  app.register(playbackRoutes, { prefix: '/api/v1/playback' });
  app.register(adminRoutes, { prefix: '/api/v1/admin' });
  app.register(adminRoutes, { prefix: '/api/v1/studio' });

  return app;
}

export const app = buildApp();
export default app;

import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z, ZodError } from 'zod';
import { PlaybackService } from '../services/playback.service.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { SECURITY_CONFIG } from '../config/security.js';
import { RateLimiterService, getTrustedClientIp } from '../services/rate-limiter.service.js';

const SaveProgressSchema = z.object({
  titleId: z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9._-]+$/),
  episodeId: z.string().trim().max(100).optional(),
  episodeTitle: z.string().trim().max(200).optional(),
  currentTime: z.number().min(0).max(86400),
  duration: z.number().min(1).max(86400),
  progressPercent: z.number().min(0).max(100).optional()
});

export const playbackRoutes: FastifyPluginAsync = async (app: FastifyInstance) => {
  app.setErrorHandler((error, req, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: 'Invalid playback payload.',
        details: error.issues.map((e: any) => ({
          field: e.path.join('.'),
          message: e.message
        }))
      });
    }
    req.log.error(error);
    return reply.status(500).send({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected playback error occurred.'
    });
  });

  // Rate-limit playback routes + strictly require authenticated user (SEC-06 / BOLA protection)
  app.addHook('preHandler', async (req, reply) => {
    const clientIp = getTrustedClientIp(req);
    const limit = await RateLimiterService.checkRateLimitDistributed(
      `playback:ip:${clientIp}`,
      SECURITY_CONFIG.RATE_LIMITS.PLAYBACK_PER_IP.max,
      SECURITY_CONFIG.RATE_LIMITS.PLAYBACK_PER_IP.windowMs
    );
    if (!limit.allowed) {
      reply.header('Retry-After', String(limit.retryAfterSeconds));
      return reply.status(429).send({
        error: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many playback requests. Please try again shortly.'
      });
    }
  });

  app.addHook('preHandler', requireAuth);

  app.get('/continue-watching', async (req, reply) => {
    const userId = req.authUser!.id;
    const items = await PlaybackService.getContinueWatching(userId);
    return reply.status(200).send({ success: true, items });
  });

  app.get('/history', async (req, reply) => {
    const userId = req.authUser!.id;
    const items = await PlaybackService.getWatchHistory(userId);
    return reply.status(200).send({ success: true, items });
  });

  app.get('/progress/:titleId', async (req, reply) => {
    const { titleId } = req.params as { titleId: string };
    const userId = req.authUser!.id;
    const record = await PlaybackService.getProgress(userId, titleId);
    return reply.status(200).send({ success: true, data: record });
  });

  app.post('/progress', async (req, reply) => {
    const input = SaveProgressSchema.parse(req.body);
    const userId = req.authUser!.id;
    const savedRecord = await PlaybackService.saveProgress(userId, input);
    return reply.status(200).send({ success: true, data: savedRecord });
  });

  app.delete('/progress/:titleId', async (req, reply) => {
    const { titleId } = req.params as { titleId: string };
    const userId = req.authUser!.id;
    await PlaybackService.removeProgress(userId, titleId);
    return reply.status(200).send({
      success: true,
      message: 'Title removed from viewing history.'
    });
  });

  app.delete('/progress', async (req, reply) => {
    const userId = req.authUser!.id;
    await PlaybackService.clearHistory(userId);
    return reply.status(200).send({
      success: true,
      message: 'Viewing history cleared.'
    });
  });
};

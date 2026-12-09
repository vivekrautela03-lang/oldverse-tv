import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { ContentService } from '../services/content.service.js';
import { MusicService } from '../services/music.service.js';
import { SECURITY_CONFIG } from '../config/security.js';
import { RateLimiterService, getTrustedClientIp } from '../services/rate-limiter.service.js';

export const contentRoutes: FastifyPluginAsync = async (app: FastifyInstance) => {
  // Public catalog rate limiting (SEC-06)
  app.addHook('preHandler', async (req, reply) => {
    const clientIp = getTrustedClientIp(req);
    const limit = await RateLimiterService.checkRateLimitDistributed(
      `public_content:ip:${clientIp}`,
      SECURITY_CONFIG.RATE_LIMITS.PUBLIC_API_PER_IP.max,
      SECURITY_CONFIG.RATE_LIMITS.PUBLIC_API_PER_IP.windowMs
    );
    reply.header('X-RateLimit-Limit', String(limit.limit));
    reply.header('X-RateLimit-Remaining', String(limit.remaining));
    if (!limit.allowed) {
      reply.header('Retry-After', String(limit.retryAfterSeconds));
      return reply.status(429).send({
        error: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please slow down and try again shortly.'
      });
    }
  });

  app.get('/catalog', async (_req, reply) => {
    const catalog = ContentService.getCatalog();
    return reply.status(200).send({
      success: true,
      data: catalog
    });
  });

  app.get('/title/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const title = ContentService.getTitleById(id);

    if (!title) {
      return reply.status(404).send({
        error: 'TITLE_NOT_FOUND',
        message: 'Published title not found.'
      });
    }

    return reply.status(200).send({
      success: true,
      data: title
    });
  });

  app.get('/movies', async (_req, reply) => {
    const all = ContentService.getAllTitles();
    const movies = all.filter((t) => !t.episodes || t.episodes.length === 0);
    return reply.status(200).send({
      success: true,
      movies
    });
  });

  app.get('/series', async (_req, reply) => {
    const all = ContentService.getAllTitles();
    const series = all.filter((t) => t.episodes && t.episodes.length > 0);
    return reply.status(200).send({
      success: true,
      series
    });
  });

  app.get('/music', async (_req, reply) => {
    const musicCatalog = MusicService.getMusicCatalog();
    return reply.status(200).send({
      success: true,
      data: musicCatalog
    });
  });

  app.get('/music/song/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const song = MusicService.getSongById(id);
    if (!song) {
      return reply.status(404).send({ error: 'SONG_NOT_FOUND', message: 'Track not found.' });
    }
    return reply.status(200).send({ success: true, song });
  });

  app.get('/music/videos', async (_req, reply) => {
    const videos = MusicService.getMusicVideos().filter((v) => v.isPublished);
    return reply.status(200).send({ success: true, videos });
  });
};

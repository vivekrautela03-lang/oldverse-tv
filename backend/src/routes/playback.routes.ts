import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { PlaybackService } from '../services/playback.service.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const SaveProgressSchema = z.object({
  titleId: z.string().min(1),
  episodeId: z.string().optional(),
  episodeTitle: z.string().optional(),
  currentTime: z.number().min(0),
  duration: z.number().min(1),
  progressPercent: z.number().min(0).max(100).optional()
});

export const playbackRoutes: FastifyPluginAsync = async (app: FastifyInstance) => {
  // All playback progress routes require a real authenticated Supabase user
  app.addHook('preHandler', requireAuth);

  /**
   * GET /api/v1/playback/continue-watching
   * Returns items currently in progress for the authenticated viewer.
   */
  app.get('/continue-watching', async (req, reply) => {
    const userId = req.authUser!.id;
    const items = PlaybackService.getContinueWatching(userId);

    return reply.status(200).send({
      success: true,
      items
    });
  });

  /**
   * GET /api/v1/playback/progress/:titleId
   * Retrieves saved progress for a specific title for the authenticated viewer.
   */
  app.get('/progress/:titleId', async (req, reply) => {
    const { titleId } = req.params as { titleId: string };
    const userId = req.authUser!.id;
    const record = PlaybackService.getProgress(userId, titleId);

    return reply.status(200).send({
      success: true,
      data: record
    });
  });

  /**
   * POST /api/v1/playback/progress
   * Saves playback progress and updates Continue Watching queue for the authenticated viewer.
   */
  app.post('/progress', async (req, reply) => {
    const input = SaveProgressSchema.parse(req.body);
    const userId = req.authUser!.id;

    const savedRecord = PlaybackService.saveProgress(userId, input);

    return reply.status(200).send({
      success: true,
      data: savedRecord
    });
  });
};

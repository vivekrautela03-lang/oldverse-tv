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
    const items = await PlaybackService.getContinueWatching(userId);

    return reply.status(200).send({
      success: true,
      items
    });
  });

  /**
   * GET /api/v1/playback/history
   * Returns complete viewing activity history for the authenticated viewer.
   */
  app.get('/history', async (req, reply) => {
    const userId = req.authUser!.id;
    const items = await PlaybackService.getWatchHistory(userId);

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
    const record = await PlaybackService.getProgress(userId, titleId);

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

    const savedRecord = await PlaybackService.saveProgress(userId, input);

    return reply.status(200).send({
      success: true,
      data: savedRecord
    });
  });

  /**
   * DELETE /api/v1/playback/progress/:titleId
   * Removes a single item from the viewer's watch history / continue watching.
   */
  app.delete('/progress/:titleId', async (req, reply) => {
    const { titleId } = req.params as { titleId: string };
    const userId = req.authUser!.id;

    await PlaybackService.removeProgress(userId, titleId);

    return reply.status(200).send({
      success: true,
      message: 'Title removed from viewing history.'
    });
  });

  /**
   * DELETE /api/v1/playback/progress
   * Clears the viewer's entire viewing activity history.
   */
  app.delete('/progress', async (req, reply) => {
    const userId = req.authUser!.id;

    await PlaybackService.clearHistory(userId);

    return reply.status(200).send({
      success: true,
      message: 'Viewing history cleared.'
    });
  });
};

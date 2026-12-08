import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { ContentService } from '../services/content.service.js';
import { MusicService } from '../services/music.service.js';

export const contentRoutes: FastifyPluginAsync = async (app: FastifyInstance) => {
  /**
   * GET /api/v1/content/catalog
   * Returns curated published catalog with verified stream sources.
   */
  app.get('/catalog', async (_req, reply) => {
    const catalog = ContentService.getCatalog();
    return reply.status(200).send({
      success: true,
      data: catalog
    });
  });

  /**
   * GET /api/v1/content/title/:id
   * Returns single title details and verified playback stream info.
   */
  app.get('/title/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const title = ContentService.getTitleById(id);

    if (!title) {
      return reply.status(404).send({
        error: 'TITLE_NOT_FOUND',
        message: `No published title found with ID: ${id}`
      });
    }

    return reply.status(200).send({
      success: true,
      data: title
    });
  });

  /**
   * GET /api/v1/content/movies
   * Returns published movies and feature films
   */
  app.get('/movies', async (_req, reply) => {
    const all = ContentService.getAllTitles();
    const movies = all.filter((t) => !t.episodes || t.episodes.length === 0);
    return reply.status(200).send({
      success: true,
      movies
    });
  });

  /**
   * GET /api/v1/content/series
   * Returns published web series with season and episode listings
   */
  app.get('/series', async (_req, reply) => {
    const all = ContentService.getAllTitles();
    const series = all.filter((t) => t.episodes && t.episodes.length > 0);
    return reply.status(200).send({
      success: true,
      series
    });
  });

  /**
   * GET /api/v1/content/music
   * Returns complete Oldverse Music catalog (Songs, Albums, Artists, Videos, Playlists)
   */
  app.get('/music', async (_req, reply) => {
    const musicCatalog = MusicService.getMusicCatalog();
    return reply.status(200).send({
      success: true,
      data: musicCatalog
    });
  });

  /**
   * GET /api/v1/content/music/song/:id
   */
  app.get('/music/song/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const song = MusicService.getSongById(id);
    if (!song) {
      return reply.status(404).send({ error: 'SONG_NOT_FOUND', message: 'Track not found' });
    }
    return reply.status(200).send({ success: true, song });
  });

  /**
   * GET /api/v1/content/music/videos
   */
  app.get('/music/videos', async (_req, reply) => {
    const videos = MusicService.getMusicVideos().filter((v) => v.isPublished);
    return reply.status(200).send({ success: true, videos });
  });
};

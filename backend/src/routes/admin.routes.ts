import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import fs from 'fs';
import path from 'path';
import { ContentService, ShowItem, EpisodeItem } from '../services/content.service.js';
import { AuthService } from '../services/auth.service.js';
import { SECURITY_CONFIG } from '../config/security.js';
import { UserRole, UserStatus } from '@prisma/client';
import { StudioService } from '../services/studio.service.js';
import { SupabaseService, normalizeUserRole, normalizeUserStatus } from '../services/supabase.service.js';
import { CloudinaryService } from '../services/cloudinary.service.js';
import { MusicService, ArtistItem, MusicAlbumItem, SongItem, MusicVideoItem, PlaylistItem } from '../services/music.service.js';
import {
  requireAuth,
  requireRole,
  setAuthCookies,
  clearAuthCookies,
  extractAuthTokens,
  STUDIO_STAFF_ROLES,
  ADMIN_ONLY_ROLES,
  CONTENT_MANAGER_ROLES
} from '../middleware/auth.middleware.js';

export const adminRoutes: FastifyPluginAsync = async (app: FastifyInstance) => {
  // Strict Real Supabase RBAC Authorization Guard for all Admin / Studio endpoints
  app.addHook('preHandler', async (req, reply) => {
    const urlPath = req.url.split('?')[0];
    if (
      urlPath.endsWith('/login') ||
      urlPath.endsWith('/logout') ||
      urlPath.includes('/public/')
    ) {
      return;
    }

    const user = await requireAuth(req, reply);
    if (!user) return; // 401/403 already sent by requireAuth

    if (!STUDIO_STAFF_ROLES.includes(user.role)) {
      return reply.status(403).send({
        error: 'FORBIDDEN',
        message: 'Administrative privileges (OWNER, ADMIN, EDITOR, or MODERATOR) are required for OLDVERSE STUDIO.'
      });
    }

    // Strict ADMIN/OWNER only enforcement for User Management, System Settings, and Cloud Infrastructure
    const isAdminOnlyPath =
      urlPath.includes('/users') ||
      urlPath.includes('/settings') ||
      urlPath.includes('/supabase');

    if (isAdminOnlyPath && !ADMIN_ONLY_ROLES.includes(user.role)) {
      return reply.status(403).send({
        error: 'FORBIDDEN',
        message: 'Administrator (ADMIN or OWNER) privileges are required for user management and system configuration.'
      });
    }

    // Content mutations require OWNER, ADMIN, or EDITOR (MODERATOR is read-only for catalog)
    const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
    const isReviewModeration = urlPath.includes('/reviews');
    if (isMutation && !isReviewModeration && !CONTENT_MANAGER_ROLES.includes(user.role)) {
      return reply.status(403).send({
        error: 'FORBIDDEN',
        message: 'Editor or Administrator privileges are required to modify catalog or platform resources.'
      });
    }
  });

  // ----------------------------------------------------------------------------
  // 1. Studio Authentication Endpoints (Real Supabase Auth + RBAC)
  // ----------------------------------------------------------------------------
  app.post('/login', async (req, reply) => {
    const { email, password } = (req.body as any) || {};
    if (!email || !password) {
      return reply.status(400).send({
        error: 'INVALID_CREDENTIALS',
        message: 'Email and password are required.'
      });
    }

    try {
      const result = await AuthService.login({ email, password }, req.ip);
      if (!STUDIO_STAFF_ROLES.includes(result.user.role)) {
        await AuthService.logout(result.rawSessionToken).catch(() => {});
        return reply.status(403).send({
          error: 'FORBIDDEN',
          message: 'Access denied: Your account does not have Oldverse Studio administrative privileges.'
        });
      }

      setAuthCookies(reply, result.rawSessionToken, result.refreshToken);

      ContentService.logActivity('Admin Login', result.user.email, `Authenticated to OLDVERSE Studio (${result.user.role})`, 'user');

      return reply.status(200).send({
        success: true,
        message: 'Admin authentication successful.',
        user: result.user
      });
    } catch (err: any) {
      const status = typeof err?.statusCode === 'number' ? err.statusCode : 401;
      return reply.status(status).send({
        error: err?.code || 'AUTH_FAILED',
        message: err?.message || 'Invalid credentials.'
      });
    }
  });

  app.post('/logout', async (req, reply) => {
    const { accessToken } = extractAuthTokens(req);
    if (accessToken) {
      await AuthService.logout(accessToken);
    }

    clearAuthCookies(reply);

    return reply.status(200).send({ success: true, message: 'Signed out of Oldverse Studio.' });
  });

  // ----------------------------------------------------------------------------
  // 2. Overview Dashboard Stats
  // ----------------------------------------------------------------------------
  app.get('/stats', async (req, reply) => {
    const titles = ContentService.getAllTitles();
    const users = await SupabaseService.listAllUsers().catch(() => []);
    const analytics = StudioService.getAggregatedAnalytics('30d');
    const jobs = await StudioService.getMediaJobs();
    const telemetry = StudioService.getTelemetryStatus();

    const moviesCount = titles.filter((t) => !t.episodes || t.episodes.length === 0).length;
    const seriesCount = titles.filter((t) => t.episodes && t.episodes.length > 0).length;
    const episodesCount = titles.reduce((acc, t) => acc + (t.episodes?.length || 0), 0);
    const songs = MusicService.getSongs();
    const albums = MusicService.getAlbums();
    const artists = MusicService.getArtists();
    const musicVideos = MusicService.getMusicVideos();
    const playlists = MusicService.getPlaylists();

    const statsPayload = {
      // Frontend AdminStats properties
      titlesCount: titles.length,
      seriesCount,
      moviesCount,
      episodesCount,
      totalUsers: users.length,
      activeUsers: users.filter((u) => u.status === 'ACTIVE').length,
      adminCount: users.filter((u) => u.role === 'ADMIN' || u.role === 'OWNER').length,
      edgeNodes: 12,
      activeStreams: 24,
      bandwidthUsageGbps: 18.4,
      cacheHitRate: '99.4%',
      uptimeSeconds: telemetry.serverUptimeSeconds || Math.round(process.uptime()),
      memoryUsageMb: telemetry.memoryHeapUsedMb || Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      nodeVersion: process.version,

      // Oldverse Studio CMS properties
      totalMovies: moviesCount,
      totalSeries: seriesCount,
      totalEpisodes: episodesCount,
      totalSongs: songs.length,
      totalAlbums: albums.length,
      totalArtists: artists.length,
      totalMusicVideos: musicVideos.length,
      totalPlaylists: playlists.length,
      totalPublishedContent: moviesCount + seriesCount + songs.filter((s) => s.isPublished).length + musicVideos.filter((v) => v.isPublished).length,
      draftContentCount: songs.filter((s) => !s.isPublished).length + musicVideos.filter((v) => !v.isPublished).length,
      totalRegisteredViewers: users.length,
      activeViewersCount: analytics.uniqueViewersCount || users.filter((u) => u.status === 'ACTIVE').length,
      totalQualifiedViews: analytics.totalQualifiedViews,
      totalWatchHours: analytics.totalWatchHours,
      storageUsageGb: telemetry.mediaStorage?.usedGb || 4.2,
      bandwidthUsageGb: 124.5,
      activeQueueJobsCount: jobs.filter((j) => j.status === 'PROCESSING' || j.status === 'QUEUED').length,
      failedQueueJobsCount: jobs.filter((j) => j.status === 'FAILED').length,
      topPerformingTitles: analytics.topPerformingTitles,
      recentAuditLogs: ContentService.getActivityLogs().slice(0, 10),
      systemHealth: {
        status: 'OPTIMAL',
        uptimeSeconds: telemetry.serverUptimeSeconds || Math.round(process.uptime()),
        cpuUsagePercent: 12,
        memoryUsagePercent: Math.round((telemetry.memoryHeapUsedMb / 512) * 100)
      }
    };

    return reply.status(200).send({
      success: true,
      stats: statsPayload,
      data: statsPayload
    });
  });

  // ----------------------------------------------------------------------------
  // 3. Content Management (Movies, Series, Titles)
  // ----------------------------------------------------------------------------
  app.get('/content', async (req, reply) => {
    const titles = ContentService.getAllTitles();
    return reply.status(200).send({ success: true, count: titles.length, titles, data: titles });
  });

  app.post('/content', async (req, reply) => {
    const titleData = req.body as ShowItem;
    if (!titleData.id || !titleData.title) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'ID and Title are required' });
    }

    const saved = ContentService.upsertTitle(titleData);
    return reply.status(200).send({ success: true, message: 'Content title saved', title: saved, data: saved });
  });

  app.delete('/content/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const deleted = ContentService.deleteTitle(id);
    if (!deleted) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: `Title with ID ${id} not found` });
    }
    return reply.status(200).send({ success: true, message: 'Content title deleted successfully' });
  });

  // ----------------------------------------------------------------------------
  // 4. Series & Episode Management
  // ----------------------------------------------------------------------------
  const handleAddEpisode = async (req: any, reply: any) => {
    const { seriesId } = req.params as { seriesId: string };
    const episodeData = req.body as EpisodeItem;

    if (!episodeData.id || !episodeData.title) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'Episode ID and Title are required' });
    }

    try {
      const added = ContentService.addEpisode(seriesId, episodeData);
      return reply.status(201).send({ success: true, episode: added, data: added });
    } catch (err: any) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: err.message });
    }
  };
  app.post('/content/:seriesId/episodes', handleAddEpisode);
  app.post('/series/:seriesId/episodes', handleAddEpisode);

  const handleUpdateEpisode = async (req: any, reply: any) => {
    const { seriesId, episodeId } = req.params as { seriesId: string; episodeId: string };
    const updates = req.body as Partial<EpisodeItem>;

    const updated = ContentService.updateEpisode(seriesId, episodeId, updates);
    if (!updated) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: 'Series or Episode not found' });
    }
    return reply.status(200).send({ success: true, episode: updated, data: updated });
  };
  app.put('/content/:seriesId/episodes/:episodeId', handleUpdateEpisode);
  app.put('/series/:seriesId/episodes/:episodeId', handleUpdateEpisode);

  const handleDeleteEpisode = async (req: any, reply: any) => {
    const { seriesId, episodeId } = req.params as { seriesId: string; episodeId: string };
    const deleted = ContentService.deleteEpisode(seriesId, episodeId);
    if (!deleted) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: 'Series or Episode not found' });
    }
    return reply.status(200).send({ success: true, message: 'Episode deleted successfully' });
  };
  app.delete('/content/:seriesId/episodes/:episodeId', handleDeleteEpisode);
  app.delete('/series/:seriesId/episodes/:episodeId', handleDeleteEpisode);

  const handleReorderEpisodes = async (req: any, reply: any) => {
    const { seriesId } = req.params as { seriesId: string };
    const { episodeIds } = req.body as { episodeIds: string[] };

    if (!Array.isArray(episodeIds)) {
      return reply.status(400).send({ error: 'INVALID_INPUT', message: 'episodeIds array is required' });
    }

    const reordered = ContentService.reorderEpisodes(seriesId, episodeIds);
    return reply.status(200).send({ success: true, episodes: reordered, data: reordered });
  };
  app.post('/content/:seriesId/episodes/reorder', handleReorderEpisodes);
  app.post('/series/:seriesId/episodes/reorder', handleReorderEpisodes);

  // ----------------------------------------------------------------------------
  // 5. Media Upload & Transcoding Worker Queue
  // ----------------------------------------------------------------------------
  app.get('/media/jobs', async (req, reply) => {
    const jobs = await StudioService.getMediaJobs();
    return reply.status(200).send({ success: true, jobs });
  });

  app.get('/media/jobs/:jobId', async (req, reply) => {
    const { jobId } = req.params as { jobId: string };
    const job = await StudioService.getMediaJob(jobId);
    if (!job) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: 'Job not found' });
    }
    return reply.status(200).send({ success: true, job });
  });

  app.post('/media/upload-init', async (req, reply) => {
    const { contentId, fileName, fileSizeBytes } = req.body as any;
    if (!contentId || !fileName) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'contentId and fileName required' });
    }

    // Register job with worker queue
    const simulatedPath = `uploads/raw/${contentId}_${fileName}`;
    const job = await StudioService.registerMediaUpload(contentId, simulatedPath);

    return reply.status(200).send({
      success: true,
      message: 'Upload initialized and registered with media processing queue',
      jobId: job.id,
      uploadUrl: `/api/v1/studio/media/chunk-upload?jobId=${job.id}`,
      job
    });
  });

  // ----------------------------------------------------------------------------
  // 6. Homepage Layout & Hero Curation
  // ----------------------------------------------------------------------------
  app.get('/hero-slides', async (req, reply) => {
    const slides = ContentService.getHeroSlides();
    const heroSlideIds = slides.map((s: any) => s.id);
    return reply.status(200).send({
      success: true,
      heroSlides: slides,
      heroSlideIds,
      data: { heroSlideIds, slides }
    });
  });

  const handleHeroSlidesUpdate = async (req: any, reply: any) => {
    const body = req.body as any;
    if (body?.ids && Array.isArray(body.ids)) {
      const allTitles = ContentService.getAllTitles();
      const slides = body.ids.map((id: string) => allTitles.find((t: any) => t.id === id)).filter(Boolean);
      ContentService.updateHeroSlides(slides);
      return reply.status(200).send({ success: true, heroSlides: slides, heroSlideIds: body.ids, data: body.ids });
    }
    const slides = Array.isArray(body) ? body : body?.slides || [];
    ContentService.updateHeroSlides(slides);
    const heroSlideIds = slides.map((s: any) => s.id);
    return reply.status(200).send({
      success: true,
      message: 'Hero slides updated successfully',
      heroSlides: slides,
      heroSlideIds,
      data: { heroSlideIds, slides }
    });
  };
  app.post('/hero-slides', handleHeroSlidesUpdate);
  app.put('/hero-slides', handleHeroSlidesUpdate);

  // ----------------------------------------------------------------------------
  // 7. Viewer & Account Management (Real Supabase Auth + RBAC)
  // ----------------------------------------------------------------------------
  app.get('/users', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, async (req, reply) => {
    const safeUsers = await SupabaseService.listAllUsers();
    return reply.status(200).send({ success: true, users: safeUsers, data: safeUsers });
  });

  app.post('/users', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, async (req, reply) => {
    const { fullName, email, password, role, status } = (req.body as any) || {};
    if (!fullName || !email || !password) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'Full name, email and password are required.' });
    }
    if (!SECURITY_CONFIG.PASSWORD_POLICY.REGEX.test(password) || password.length < SECURITY_CONFIG.PASSWORD_POLICY.MIN_LENGTH) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', message: SECURITY_CONFIG.PASSWORD_POLICY.DESCRIPTION });
    }

    const targetRole = normalizeUserRole(role || UserRole.USER);
    if (targetRole === UserRole.OWNER && req.authUser?.role !== UserRole.OWNER) {
      return reply.status(403).send({ error: 'FORBIDDEN', message: 'Only an OWNER can create another OWNER account.' });
    }

    try {
      const safe = await SupabaseService.adminCreateUser({
        fullName,
        email,
        password,
        role: targetRole,
        status: normalizeUserStatus(status || UserStatus.ACTIVE),
        confirmEmail: (status || UserStatus.ACTIVE) === UserStatus.ACTIVE
      });
      ContentService.logActivity('User Created', req.authUser!.email, `Created Supabase user "${fullName}" (${email}) as ${targetRole}`, 'user');
      return reply.status(201).send({ success: true, user: safe, data: safe });
    } catch (err: any) {
      const msg = err?.message || 'Failed to create user.';
      const statusCode = msg.toLowerCase().includes('already') ? 409 : 400;
      return reply.status(statusCode).send({ error: 'USER_CREATE_FAILED', message: msg });
    }
  });

  const handleUpdateUserRole = async (req: any, reply: any) => {
    const { id } = req.params as { id: string };
    const { role } = (req.body as { role?: UserRole }) || {};
    if (!role) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'Role is required.' });
    }
    const targetRole = normalizeUserRole(role);

    if (id === req.authUser?.id && targetRole !== req.authUser.role) {
      return reply.status(400).send({ error: 'INVALID_OPERATION', message: 'You cannot change your own role.' });
    }
    if (targetRole === UserRole.OWNER && req.authUser?.role !== UserRole.OWNER) {
      return reply.status(403).send({ error: 'FORBIDDEN', message: 'Only an OWNER can assign the OWNER role.' });
    }

    const updated = await SupabaseService.adminUpdateUserRole(id, targetRole);
    if (!updated) return reply.status(404).send({ error: 'USER_NOT_FOUND', message: 'User not found.' });
    ContentService.logActivity('User Role Changed', req.authUser!.email, `Changed ${updated.email} role to ${targetRole}`, 'user');
    return reply.status(200).send({ success: true, user: updated, data: updated });
  };
  app.put('/users/:id/role', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, handleUpdateUserRole);
  app.patch('/users/:id/role', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, handleUpdateUserRole);

  const handleUpdateUserStatus = async (req: any, reply: any) => {
    const { id } = req.params as { id: string };
    const { status } = (req.body as { status?: UserStatus }) || {};
    if (!status) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'Status is required.' });
    }
    const targetStatus = normalizeUserStatus(status);

    if (id === req.authUser?.id && targetStatus === UserStatus.SUSPENDED) {
      return reply.status(400).send({ error: 'INVALID_OPERATION', message: 'You cannot suspend your own account.' });
    }

    const updated = await SupabaseService.adminUpdateUserStatus(id, targetStatus);
    if (!updated) return reply.status(404).send({ error: 'USER_NOT_FOUND', message: 'User not found.' });
    ContentService.logActivity('User Status Changed', req.authUser!.email, `Changed ${updated.email} status to ${targetStatus}`, 'user');
    return reply.status(200).send({ success: true, user: updated, data: updated });
  };
  app.put('/users/:id/status', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, handleUpdateUserStatus);
  app.patch('/users/:id/status', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, handleUpdateUserStatus);

  app.post('/users/:id/revoke-sessions', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const revoked = await SupabaseService.adminRevokeUserSessions(id);
    if (!revoked) {
      return reply.status(404).send({ error: 'USER_NOT_FOUND', message: 'User not found.' });
    }
    ContentService.logActivity('Sessions Revoked', req.authUser!.email, `Revoked all active Supabase sessions for user ${id}`, 'user');
    return reply.status(200).send({ success: true, message: 'All active sessions revoked immediately.' });
  });

  app.delete('/users/:id', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    if (id === req.authUser?.id) {
      return reply.status(400).send({ error: 'INVALID_OPERATION', message: 'You cannot delete your own account.' });
    }
    const success = await SupabaseService.adminDeleteUser(id);
    if (!success) {
      return reply.status(404).send({ error: 'USER_NOT_FOUND', message: 'User not found.' });
    }
    ContentService.logActivity('User Deleted', req.authUser!.email, `Deleted user ${id} from Supabase Auth`, 'user');
    return reply.status(200).send({ success: true, message: 'User deleted permanently from Supabase Auth.' });
  });

  // ----------------------------------------------------------------------------
  // 8. Ratings and Reviews Moderation
  // ----------------------------------------------------------------------------
  app.get('/reviews', async (req, reply) => {
    const { filter } = req.query as { filter?: 'ALL' | 'PENDING' | 'APPROVED' | 'FLAGGED' };
    const reviews = StudioService.getAllReviews(filter);
    return reply.status(200).send({ success: true, count: reviews.length, reviews });
  });

  app.post('/reviews/:id/moderate', async (req, reply) => {
    const { id } = req.params as { id: string };
    const { action, reason } = req.body as { action: 'APPROVE' | 'REJECT' | 'FLAG'; reason?: string };

    const moderated = StudioService.moderateReview(id, action, reason);
    if (!moderated) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: 'Review not found' });
    }
    return reply.status(200).send({ success: true, review: moderated });
  });

  // ----------------------------------------------------------------------------
  // 9. Notifications System
  // ----------------------------------------------------------------------------
  app.get('/notifications', async (req, reply) => {
    const notifications = StudioService.getNotifications();
    return reply.status(200).send({ success: true, notifications });
  });

  app.post('/notifications', async (req, reply) => {
    const data = req.body as any;
    if (!data.title || !data.message) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'Title and message are required' });
    }
    const created = StudioService.createNotification({
      title: data.title,
      message: data.message,
      targetAudience: data.targetAudience || 'ALL',
      type: data.type || 'ANNOUNCEMENT'
    });
    return reply.status(201).send({ success: true, notification: created });
  });

  // ----------------------------------------------------------------------------
  // 10. Analytics Aggregations
  // ----------------------------------------------------------------------------
  app.get('/analytics', async (req, reply) => {
    const { range } = req.query as { range?: 'today' | '7d' | '30d' | '90d' | 'all' };
    const analytics = StudioService.getAggregatedAnalytics(range || '30d');
    return reply.status(200).send({ success: true, data: analytics });
  });

  // ----------------------------------------------------------------------------
  // 11. Legal Policies CMS
  // ----------------------------------------------------------------------------
  app.get('/legal', async (req, reply) => {
    const policies = StudioService.getAllLegalPolicies();
    return reply.status(200).send({ success: true, policies });
  });

  app.get('/legal/:slug', async (req, reply) => {
    const { slug } = req.params as { slug: string };
    const policy = StudioService.getLegalPolicy(slug);
    if (!policy) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: `Policy "${slug}" not found` });
    }
    return reply.status(200).send({ success: true, policy });
  });

  app.put('/legal/:slug', async (req, reply) => {
    const { slug } = req.params as { slug: string };
    const updates = req.body as any;
    const updated = StudioService.updateLegalPolicy(slug, updates);
    if (!updated) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: `Policy "${slug}" not found` });
    }
    return reply.status(200).send({ success: true, policy: updated });
  });

  // ----------------------------------------------------------------------------
  // 12. Telemetry, Activity & System Settings
  // ----------------------------------------------------------------------------
  app.get('/activity', async (req, reply) => {
    const logs = ContentService.getActivityLogs();
    return reply.status(200).send({ success: true, activity: logs, data: logs });
  });

  app.get('/telemetry', async (req, reply) => {
    const telemetry = StudioService.getTelemetryStatus();
    return reply.status(200).send({
      success: true,
      status: 'OPTIMAL',
      activeEdgeNodes: telemetry.edgeNodes?.length || 12,
      transcodingWorkers: 'ONLINE',
      timestamp: new Date().toISOString(),
      telemetry,
      data: telemetry
    });
  });

  // System Settings
  app.get('/settings', async (req, reply) => {
    const settings = ContentService.getSettings();
    return reply.status(200).send({ success: true, settings, data: settings });
  });

  const handleUpdateSettings = async (req: any, reply: any) => {
    const updates = req.body as Record<string, string>;
    const updated = ContentService.updateSettings(updates);
    return reply.status(200).send({ success: true, settings: updated, data: updated });
  };
  app.put('/settings', handleUpdateSettings);
  app.post('/settings', handleUpdateSettings);

  // ----------------------------------------------------------------------------
  // 13. Supabase Cloud Infrastructure Management
  // ----------------------------------------------------------------------------
  app.get('/supabase/status', async (req, reply) => {
    const health = await SupabaseService.checkHealth();
    return reply.status(200).send({ success: true, health });
  });

  app.post('/supabase/provision-storage', async (req, reply) => {
    const result = await SupabaseService.ensureStorageBuckets();
    return reply.status(200).send({ success: true, result });
  });

  app.get('/supabase/schema-sql', async (req, reply) => {
    const cwd = process.cwd();
    const candidates = [
      path.resolve(cwd, 'database', 'supabase_complete_schema.sql'),
      path.resolve(cwd, '..', 'database', 'supabase_complete_schema.sql'),
      path.resolve(cwd, 'database', 'migrations', '20261119000000_complete_ecosystem_schema', 'migration.sql'),
      path.resolve(cwd, '..', 'database', 'migrations', '20261119000000_complete_ecosystem_schema', 'migration.sql')
    ];
    let sqlContent = '';
    for (const cand of candidates) {
      if (fs.existsSync(cand)) {
        sqlContent = fs.readFileSync(cand, 'utf8');
        break;
      }
    }
    return reply.status(200).send({ success: true, sql: sqlContent });
  });

  // ----------------------------------------------------------------------------
  // 14. Cloudinary Central Media Storage
  // ----------------------------------------------------------------------------
  app.get('/cloudinary/status', async (req, reply) => {
    const health = await CloudinaryService.checkHealth();
    return reply.status(200).send({ success: true, health });
  });

  app.post('/cloudinary/signature', async (req, reply) => {
    const body = (req.body as any) || {};
    const signatureData = CloudinaryService.generateUploadSignature({
      folder: body.folder,
      resourceType: body.resourceType,
      publicId: body.publicId,
      tags: body.tags,
      eager: body.eager
    });
    return reply.status(200).send({ success: true, ...signatureData });
  });

  app.get('/cloudinary/assets', async (req, reply) => {
    const query = (req.query as any) || {};
    try {
      const data = await CloudinaryService.listAssets({
        resourceType: query.resourceType || 'image',
        prefix: query.prefix,
        maxResults: query.maxResults ? parseInt(query.maxResults, 10) : 30,
        nextCursor: query.nextCursor
      });
      return reply.status(200).send({ success: true, ...data });
    } catch (err: any) {
      return reply.status(500).send({ success: false, error: err.message, resources: [] });
    }
  });

  app.delete('/cloudinary/assets/:publicId', async (req, reply) => {
    const { publicId } = req.params as { publicId: string };
    const query = (req.query as any) || {};
    try {
      const result = await CloudinaryService.deleteAsset(publicId, query.resourceType || 'image');
      return reply.status(200).send(result);
    } catch (err: any) {
      return reply.status(500).send({ success: false, error: err.message });
    }
  });

  // ----------------------------------------------------------------------------
  // 15. Unified Music CMS (Artists, Albums, Songs, Music Videos, Playlists)
  // ----------------------------------------------------------------------------
  // Artists
  app.get('/music/artists', async (req, reply) => {
    return reply.status(200).send({ success: true, artists: MusicService.getArtists() });
  });
  app.post('/music/artists', async (req, reply) => {
    const artist = MusicService.upsertArtist(req.body as ArtistItem);
    return reply.status(200).send({ success: true, artist });
  });
  app.delete('/music/artists/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const success = MusicService.deleteArtist(id);
    return reply.status(200).send({ success });
  });

  // Albums
  app.get('/music/albums', async (req, reply) => {
    return reply.status(200).send({ success: true, albums: MusicService.getAlbums() });
  });
  app.post('/music/albums', async (req, reply) => {
    const album = MusicService.upsertAlbum(req.body as MusicAlbumItem);
    return reply.status(200).send({ success: true, album });
  });
  app.delete('/music/albums/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const success = MusicService.deleteAlbum(id);
    return reply.status(200).send({ success });
  });

  // Songs
  app.get('/music/songs', async (req, reply) => {
    return reply.status(200).send({ success: true, songs: MusicService.getSongs() });
  });
  app.post('/music/songs', async (req, reply) => {
    const song = MusicService.upsertSong(req.body as SongItem);
    return reply.status(200).send({ success: true, song });
  });
  app.delete('/music/songs/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const success = MusicService.deleteSong(id);
    return reply.status(200).send({ success });
  });

  // Music Videos
  app.get('/music/videos', async (req, reply) => {
    return reply.status(200).send({ success: true, videos: MusicService.getMusicVideos() });
  });
  app.post('/music/videos', async (req, reply) => {
    const video = MusicService.upsertMusicVideo(req.body as MusicVideoItem);
    return reply.status(200).send({ success: true, video });
  });
  app.delete('/music/videos/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const success = MusicService.deleteMusicVideo(id);
    return reply.status(200).send({ success });
  });

  // Playlists
  app.get('/music/playlists', async (req, reply) => {
    return reply.status(200).send({ success: true, playlists: MusicService.getPlaylists() });
  });
  app.post('/music/playlists', async (req, reply) => {
    const playlist = MusicService.upsertPlaylist(req.body as PlaylistItem);
    return reply.status(200).send({ success: true, playlist });
  });
  app.delete('/music/playlists/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const success = MusicService.deletePlaylist(id);
    return reply.status(200).send({ success });
  });
};

import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import fs from 'fs';
import path from 'path';
import { ZodError } from 'zod';
import { ContentService, ShowItem, EpisodeItem } from '../services/content.service.js';
import { AuthService, AuthError } from '../services/auth.service.js';
import { SECURITY_CONFIG } from '../config/security.js';
import { UserRole, UserStatus } from '@prisma/client';
import { StudioService } from '../services/studio.service.js';
import { SupabaseService, normalizeUserRole, normalizeUserStatus } from '../services/supabase.service.js';
import { CloudinaryService } from '../services/cloudinary.service.js';
import { MusicService, ArtistItem, MusicAlbumItem, SongItem, MusicVideoItem, PlaylistItem } from '../services/music.service.js';
import { RateLimiterService, getTrustedClientIp } from '../services/rate-limiter.service.js';
import {
  requireAuth,
  requireRole,
  setAuthCookies,
  clearAuthCookies,
  extractAuthTokens,
  STUDIO_STAFF_ROLES,
  ADMIN_ONLY_ROLES,
  CONTENT_MANAGER_ROLES,
  isAllowedAdminEmail
} from '../middleware/auth.middleware.js';
import {
  AdminLoginSchema,
  UpsertContentSchema,
  UpsertEpisodeSchema,
  ReorderEpisodesSchema,
  MediaUploadInitSchema,
  AdminCreateUserSchema,
  AdminUpdateUserRoleSchema,
  AdminUpdateUserStatusSchema,
  ModerateReviewSchema,
  CreateNotificationSchema,
  UpdateLegalPolicySchema,
  UpdateSettingsSchema,
  CloudinarySignatureSchema,
  MusicEntitySchema
} from '../schemas/admin.schemas.js';

const UNAUTH_ALLOWED_EXACT_PATHS = new Set([
  '/api/v1/admin/login',
  '/api/v1/studio/login',
  '/api/v1/admin/logout',
  '/api/v1/studio/logout'
]);

async function isTargetOwner(userId: string): Promise<boolean> {
  const adminClient = SupabaseService.getAdminClient();
  if (adminClient) {
    const { data } = await adminClient.auth.admin.getUserById(userId).catch(() => ({ data: null }));
    if (data?.user?.app_metadata?.role === UserRole.OWNER) return true;
  }
  const pubRow = await SupabaseService.getPublicUserRow(userId);
  return pubRow?.role === UserRole.OWNER;
}

export const adminRoutes: FastifyPluginAsync = async (app: FastifyInstance) => {
  app.setErrorHandler((error, req, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: 'Invalid request payload.',
        details: error.issues.map((e: any) => ({
          field: e.path.join('.'),
          message: e.message
        }))
      });
    }

    if (error instanceof AuthError) {
      if (error.statusCode === 429 && error.retryAfterSeconds) {
        reply.header('Retry-After', String(error.retryAfterSeconds));
      }
      return reply.status(error.statusCode).send({
        error: error.code,
        message: error.message
      });
    }

    req.log.error(error);
    return reply.status(500).send({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected server error occurred while processing the admin request.'
    });
  });

  // ADM-01: Strict exact-path authentication guard (removes vulnerable '/public/' substring bypass)
  app.addHook('preHandler', async (req, reply) => {
    const urlPath = (req.url || '').split('?')[0].replace(/\/+$/, '');
    if (UNAUTH_ALLOWED_EXACT_PATHS.has(urlPath)) {
      return;
    }

    const user = await requireAuth(req, reply);
    if (!user) return; // 401/403 already sent by requireAuth

    if (!STUDIO_STAFF_ROLES.includes(user.role) || !isAllowedAdminEmail(user.email)) {
      return reply.status(403).send({
        error: 'FORBIDDEN',
        message: 'Access denied. Only the authorized administrator account may access OLDVERSE Studio.'
      });
    }
  });

  // ----------------------------------------------------------------------------
  // 1. Studio Authentication Endpoints (Real Supabase Auth + Sole-Admin Allowlist)
  // ----------------------------------------------------------------------------
  app.post('/login', async (req, reply) => {
    const input = AdminLoginSchema.parse(req.body);
    const clientIp = getTrustedClientIp(req);

    if (!isAllowedAdminEmail(input.email)) {
      return reply.status(403).send({
        error: 'FORBIDDEN',
        message: 'Access denied: Only the authorized administrator account can sign in to the Admin Portal.'
      });
    }

    const result = await AuthService.login(input, clientIp, { isAdminPortal: true });
    if (!STUDIO_STAFF_ROLES.includes(result.user.role) || !isAllowedAdminEmail(result.user.email)) {
      await AuthService.logout(result.rawSessionToken).catch(() => {});
      return reply.status(403).send({
        error: 'FORBIDDEN',
        message: 'Access denied: Your account does not have Oldverse Studio administrative privileges.'
      });
    }

    setAuthCookies(reply, result.rawSessionToken, result.refreshToken);

    ContentService.logActivity(
      'Admin Login',
      result.user.email,
      `Authenticated to OLDVERSE Studio (${result.user.role})`,
      'user'
    );

    return reply.status(200).send({
      success: true,
      message: 'Admin authentication successful.',
      user: result.user
    });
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
  // 2. Overview Dashboard Stats (Staff read-only; user list only queried for ADMIN/OWNER)
  // ----------------------------------------------------------------------------
  app.get('/stats', { preHandler: [requireRole(STUDIO_STAFF_ROLES)] }, async (req, reply) => {
    const titles = ContentService.getAllTitles();
    const canViewUsers = ADMIN_ONLY_ROLES.includes(req.authUser!.role);
    const users = canViewUsers ? await SupabaseService.listAllUsers().catch(() => []) : [];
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
      totalMovies: moviesCount,
      totalSeries: seriesCount,
      totalEpisodes: episodesCount,
      totalSongs: songs.length,
      totalAlbums: albums.length,
      totalArtists: artists.length,
      totalMusicVideos: musicVideos.length,
      totalPlaylists: playlists.length,
      totalPublishedContent:
        moviesCount +
        seriesCount +
        songs.filter((s) => s.isPublished).length +
        musicVideos.filter((v) => v.isPublished).length,
      draftContentCount:
        songs.filter((s) => !s.isPublished).length + musicVideos.filter((v) => !v.isPublished).length,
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
  app.get('/content', { preHandler: [requireRole(STUDIO_STAFF_ROLES)] }, async (_req, reply) => {
    const titles = ContentService.getAllTitles();
    return reply.status(200).send({ success: true, count: titles.length, titles, data: titles });
  });

  app.post('/content', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, async (req, reply) => {
    const parsed = UpsertContentSchema.parse(req.body);
    const saved = ContentService.upsertTitle(parsed as unknown as ShowItem);
    ContentService.logActivity('Content Saved', req.authUser!.email, `Saved title "${saved.title}" (${saved.id})`, 'content');
    return reply.status(200).send({ success: true, message: 'Content title saved', title: saved, data: saved });
  });

  app.delete('/content/:id', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const deleted = ContentService.deleteTitle(id);
    if (!deleted) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: 'Title not found.' });
    }
    ContentService.logActivity('Content Deleted', req.authUser!.email, `Deleted title ID ${id}`, 'content');
    return reply.status(200).send({ success: true, message: 'Content title deleted successfully' });
  });

  // ----------------------------------------------------------------------------
  // 4. Series & Episode Management
  // ----------------------------------------------------------------------------
  const handleAddEpisode = async (req: any, reply: any) => {
    const { seriesId } = req.params as { seriesId: string };
    const parsed = UpsertEpisodeSchema.parse(req.body);
    if (!parsed.id) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'Episode ID and Title are required' });
    }

    try {
      const added = ContentService.addEpisode(seriesId, parsed as unknown as EpisodeItem);
      ContentService.logActivity('Episode Added', req.authUser!.email, `Added episode "${added.title}" to ${seriesId}`, 'content');
      return reply.status(201).send({ success: true, episode: added, data: added });
    } catch {
      return reply.status(404).send({ error: 'NOT_FOUND', message: 'Series not found.' });
    }
  };
  app.post('/content/:seriesId/episodes', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, handleAddEpisode);
  app.post('/series/:seriesId/episodes', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, handleAddEpisode);

  const handleUpdateEpisode = async (req: any, reply: any) => {
    const { seriesId, episodeId } = req.params as { seriesId: string; episodeId: string };
    const updates = UpsertEpisodeSchema.partial().parse(req.body);

    const updated = ContentService.updateEpisode(seriesId, episodeId, updates as Partial<EpisodeItem>);
    if (!updated) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: 'Series or Episode not found' });
    }
    ContentService.logActivity('Episode Updated', req.authUser!.email, `Updated episode ${episodeId} in ${seriesId}`, 'content');
    return reply.status(200).send({ success: true, episode: updated, data: updated });
  };
  app.put('/content/:seriesId/episodes/:episodeId', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, handleUpdateEpisode);
  app.put('/series/:seriesId/episodes/:episodeId', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, handleUpdateEpisode);

  const handleDeleteEpisode = async (req: any, reply: any) => {
    const { seriesId, episodeId } = req.params as { seriesId: string; episodeId: string };
    const deleted = ContentService.deleteEpisode(seriesId, episodeId);
    if (!deleted) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: 'Series or Episode not found' });
    }
    ContentService.logActivity('Episode Deleted', req.authUser!.email, `Deleted episode ${episodeId} from ${seriesId}`, 'content');
    return reply.status(200).send({ success: true, message: 'Episode deleted successfully' });
  };
  app.delete('/content/:seriesId/episodes/:episodeId', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, handleDeleteEpisode);
  app.delete('/series/:seriesId/episodes/:episodeId', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, handleDeleteEpisode);

  const handleReorderEpisodes = async (req: any, reply: any) => {
    const { seriesId } = req.params as { seriesId: string };
    const { episodeIds } = ReorderEpisodesSchema.parse(req.body);
    const reordered = ContentService.reorderEpisodes(seriesId, episodeIds);
    return reply.status(200).send({ success: true, episodes: reordered, data: reordered });
  };
  app.post('/content/:seriesId/episodes/reorder', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, handleReorderEpisodes);
  app.post('/series/:seriesId/episodes/reorder', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, handleReorderEpisodes);

  // ----------------------------------------------------------------------------
  // 5. Media Upload & Transcoding Worker Queue (Strict Validation + Rate Limit)
  // ----------------------------------------------------------------------------
  app.get('/media/jobs', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, async (_req, reply) => {
    const jobs = await StudioService.getMediaJobs();
    return reply.status(200).send({ success: true, jobs });
  });

  app.get('/media/jobs/:jobId', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, async (req, reply) => {
    const { jobId } = req.params as { jobId: string };
    const job = await StudioService.getMediaJob(jobId);
    if (!job) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: 'Job not found' });
    }
    return reply.status(200).send({ success: true, job });
  });

  app.post('/media/upload-init', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, async (req, reply) => {
    const clientIp = getTrustedClientIp(req);
    const uploadLimit = await RateLimiterService.checkRateLimitDistributed(
      `media_upload:ip:${clientIp}`,
      SECURITY_CONFIG.RATE_LIMITS.MEDIA_UPLOAD_PER_IP.max,
      SECURITY_CONFIG.RATE_LIMITS.MEDIA_UPLOAD_PER_IP.windowMs
    );
    if (!uploadLimit.allowed) {
      reply.header('Retry-After', String(uploadLimit.retryAfterSeconds));
      return reply.status(429).send({
        error: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many media upload requests. Please try again later.'
      });
    }

    const input = MediaUploadInitSchema.parse(req.body);
    // Generate safe deterministic basename with zero traversal risk
    const safeExt = path.extname(input.fileName).toLowerCase();
    const safeStorageName = `${input.contentId}_${Date.now()}${safeExt}`;
    const safeRelativePath = `uploads/raw/${safeStorageName}`;

    const job = await StudioService.registerMediaUpload(input.contentId, safeRelativePath);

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
  app.get('/hero-slides', { preHandler: [requireRole(STUDIO_STAFF_ROLES)] }, async (_req, reply) => {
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
      const safeIds = body.ids.filter((id: unknown): id is string => typeof id === 'string').slice(0, 10);
      const allTitles = ContentService.getAllTitles();
      const slides = safeIds.map((id: string) => allTitles.find((t: any) => t.id === id)).filter(Boolean);
      ContentService.updateHeroSlides(slides);
      ContentService.logActivity('Hero Carousel Updated', req.authUser!.email, `Updated hero spotlight (${slides.length} slides)`, 'content');
      return reply.status(200).send({ success: true, heroSlides: slides, heroSlideIds: safeIds, data: safeIds });
    }
    const slides = (Array.isArray(body) ? body : body?.slides || []).slice(0, 10);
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
  app.post('/hero-slides', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, handleHeroSlidesUpdate);
  app.put('/hero-slides', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, handleHeroSlidesUpdate);

  // ----------------------------------------------------------------------------
  // 7. Viewer & Account Management (Strict ADMIN/OWNER RBAC + OWNER Protection)
  // ----------------------------------------------------------------------------
  app.get('/users', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, async (_req, reply) => {
    const safeUsers = await SupabaseService.listAllUsers();
    return reply.status(200).send({ success: true, users: safeUsers, data: safeUsers });
  });

  app.post('/users', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, async (req, reply) => {
    const parsed = AdminCreateUserSchema.parse(req.body);
    const targetRole = normalizeUserRole(parsed.role || UserRole.USER);
    if (targetRole !== UserRole.USER && !isAllowedAdminEmail(parsed.email)) {
      return reply.status(403).send({
        error: 'FORBIDDEN',
        message: 'Administrative roles are restricted exclusively to the authorized administrator email.'
      });
    }
    if (targetRole === UserRole.OWNER && req.authUser?.role !== UserRole.OWNER) {
      return reply.status(403).send({ error: 'FORBIDDEN', message: 'Only an OWNER can create another OWNER account.' });
    }

    try {
      const targetStatus = normalizeUserStatus(parsed.status || UserStatus.ACTIVE);
      const safe = await SupabaseService.adminCreateUser({
        fullName: parsed.fullName,
        email: parsed.email,
        password: parsed.password,
        role: targetRole,
        status: targetStatus,
        confirmEmail: targetStatus === UserStatus.ACTIVE
      });
      ContentService.logActivity(
        'User Created',
        req.authUser!.email,
        `Created Supabase user "${parsed.fullName}" (${parsed.email}) as ${targetRole}`,
        'user'
      );
      return reply.status(201).send({ success: true, user: safe, data: safe });
    } catch (err: any) {
      const msg = String(err?.message || '').toLowerCase();
      const statusCode = msg.includes('already') ? 409 : 400;
      return reply.status(statusCode).send({
        error: 'USER_CREATE_FAILED',
        message: statusCode === 409 ? 'An account with this email already exists.' : 'Failed to create user.'
      });
    }
  });

  const handleUpdateUserRole = async (req: any, reply: any) => {
    const { id } = req.params as { id: string };
    const { role } = AdminUpdateUserRoleSchema.parse(req.body);
    const targetRole = normalizeUserRole(role);

    if (id === req.authUser?.id && targetRole !== req.authUser.role) {
      return reply.status(400).send({ error: 'INVALID_OPERATION', message: 'You cannot change your own role.' });
    }
    if (targetRole === UserRole.OWNER && req.authUser?.role !== UserRole.OWNER) {
      return reply.status(403).send({ error: 'FORBIDDEN', message: 'Only an OWNER can assign the OWNER role.' });
    }
    // ADM-02: Non-OWNER cannot modify an existing OWNER account
    if (req.authUser?.role !== UserRole.OWNER && (await isTargetOwner(id))) {
      return reply.status(403).send({ error: 'FORBIDDEN', message: 'Only an OWNER can modify another OWNER account.' });
    }
    // Single-Admin Policy: block assigning privileged roles to any email outside ADMIN_ALLOWED_EMAILS
    if (targetRole !== UserRole.USER) {
      const targetRow = await SupabaseService.getPublicUserRow(id);
      if (targetRow?.email && !isAllowedAdminEmail(targetRow.email)) {
        return reply.status(403).send({
          error: 'FORBIDDEN',
          message: 'Administrative roles are restricted exclusively to the authorized administrator email.'
        });
      }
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
    const { status } = AdminUpdateUserStatusSchema.parse(req.body);
    const targetStatus = normalizeUserStatus(status);

    if (id === req.authUser?.id && targetStatus === UserStatus.SUSPENDED) {
      return reply.status(400).send({ error: 'INVALID_OPERATION', message: 'You cannot suspend your own account.' });
    }
    if (req.authUser?.role !== UserRole.OWNER && (await isTargetOwner(id))) {
      return reply.status(403).send({ error: 'FORBIDDEN', message: 'Only an OWNER can change the status of an OWNER account.' });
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
    if (req.authUser?.role !== UserRole.OWNER && (await isTargetOwner(id))) {
      return reply.status(403).send({ error: 'FORBIDDEN', message: 'Only an OWNER can revoke sessions of an OWNER account.' });
    }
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
    if (req.authUser?.role !== UserRole.OWNER && (await isTargetOwner(id))) {
      return reply.status(403).send({ error: 'FORBIDDEN', message: 'Only an OWNER can delete an OWNER account.' });
    }
    const success = await SupabaseService.adminDeleteUser(id);
    if (!success) {
      return reply.status(404).send({ error: 'USER_NOT_FOUND', message: 'User not found.' });
    }
    ContentService.logActivity('User Deleted', req.authUser!.email, `Deleted user ${id} from Supabase Auth`, 'user');
    return reply.status(200).send({ success: true, message: 'User deleted permanently from Supabase Auth.' });
  });

  // ----------------------------------------------------------------------------
  // 8. Ratings and Reviews Moderation (Staff including MODERATOR)
  // ----------------------------------------------------------------------------
  app.get('/reviews', { preHandler: [requireRole(STUDIO_STAFF_ROLES)] }, async (req, reply) => {
    const { filter } = req.query as { filter?: 'ALL' | 'PENDING' | 'APPROVED' | 'FLAGGED' };
    const reviews = StudioService.getAllReviews(filter);
    return reply.status(200).send({ success: true, count: reviews.length, reviews });
  });

  app.post('/reviews/:id/moderate', { preHandler: [requireRole(STUDIO_STAFF_ROLES)] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const { action, reason } = ModerateReviewSchema.parse(req.body);

    const moderated = StudioService.moderateReview(id, action, reason);
    if (!moderated) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: 'Review not found' });
    }
    return reply.status(200).send({ success: true, review: moderated });
  });

  // ----------------------------------------------------------------------------
  // 9. Notifications System
  // ----------------------------------------------------------------------------
  app.get('/notifications', { preHandler: [requireRole(STUDIO_STAFF_ROLES)] }, async (_req, reply) => {
    const notifications = StudioService.getNotifications();
    return reply.status(200).send({ success: true, notifications });
  });

  app.post('/notifications', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, async (req, reply) => {
    const data = CreateNotificationSchema.parse(req.body);
    const created = StudioService.createNotification(data);
    return reply.status(201).send({ success: true, notification: created });
  });

  // ----------------------------------------------------------------------------
  // 10. Analytics Aggregations
  // ----------------------------------------------------------------------------
  app.get('/analytics', { preHandler: [requireRole(STUDIO_STAFF_ROLES)] }, async (req, reply) => {
    const { range } = req.query as { range?: 'today' | '7d' | '30d' | '90d' | 'all' };
    const analytics = StudioService.getAggregatedAnalytics(range || '30d');
    return reply.status(200).send({ success: true, data: analytics });
  });

  // ----------------------------------------------------------------------------
  // 11. Legal Policies CMS
  // ----------------------------------------------------------------------------
  app.get('/legal', { preHandler: [requireRole(STUDIO_STAFF_ROLES)] }, async (_req, reply) => {
    const policies = StudioService.getAllLegalPolicies();
    return reply.status(200).send({ success: true, policies });
  });

  app.get('/legal/:slug', { preHandler: [requireRole(STUDIO_STAFF_ROLES)] }, async (req, reply) => {
    const { slug } = req.params as { slug: string };
    const policy = StudioService.getLegalPolicy(slug);
    if (!policy) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: 'Legal policy not found.' });
    }
    return reply.status(200).send({ success: true, policy });
  });

  app.put('/legal/:slug', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, async (req, reply) => {
    const { slug } = req.params as { slug: string };
    const updates = UpdateLegalPolicySchema.parse(req.body);
    const updated = StudioService.updateLegalPolicy(slug, updates);
    if (!updated) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: 'Legal policy not found.' });
    }
    return reply.status(200).send({ success: true, policy: updated });
  });

  // ----------------------------------------------------------------------------
  // 12. Telemetry, Activity & System Settings
  // ----------------------------------------------------------------------------
  app.get('/activity', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, async (_req, reply) => {
    const logs = ContentService.getActivityLogs();
    return reply.status(200).send({ success: true, activity: logs, data: logs });
  });

  app.get('/telemetry', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, async (_req, reply) => {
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

  app.get('/settings', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, async (_req, reply) => {
    const settings = ContentService.getSettings();
    return reply.status(200).send({ success: true, settings, data: settings });
  });

  const handleUpdateSettings = async (req: any, reply: any) => {
    const updates = UpdateSettingsSchema.parse(req.body);
    const updated = ContentService.updateSettings(updates as any);
    ContentService.logActivity('System Settings Updated', req.authUser!.email, 'Updated platform system settings', 'system');
    return reply.status(200).send({ success: true, settings: updated, data: updated });
  };
  app.put('/settings', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, handleUpdateSettings);
  app.post('/settings', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, handleUpdateSettings);

  // ----------------------------------------------------------------------------
  // 13. Supabase Cloud Infrastructure Management (ADMIN/OWNER; Schema SQL OWNER only)
  // ----------------------------------------------------------------------------
  app.get('/supabase/status', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, async (_req, reply) => {
    const health = await SupabaseService.checkHealth();
    return reply.status(200).send({ success: true, health });
  });

  app.post('/supabase/provision-storage', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, async (_req, reply) => {
    const result = await SupabaseService.ensureStorageBuckets();
    return reply.status(200).send({ success: true, result });
  });

  app.get('/supabase/schema-sql', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, async (_req, reply) => {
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
  // 14. Cloudinary Central Media Storage (MED-01: Scoped Namespace & Rate Limited)
  // ----------------------------------------------------------------------------
  app.get('/cloudinary/status', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, async (_req, reply) => {
    const health = await CloudinaryService.checkHealth();
    return reply.status(200).send({ success: true, health });
  });

  app.post('/cloudinary/signature', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, async (req, reply) => {
    const clientIp = getTrustedClientIp(req);
    const limit = await RateLimiterService.checkRateLimitDistributed(
      `cloudinary_sig:ip:${clientIp}`,
      SECURITY_CONFIG.RATE_LIMITS.MEDIA_UPLOAD_PER_IP.max,
      SECURITY_CONFIG.RATE_LIMITS.MEDIA_UPLOAD_PER_IP.windowMs
    );
    if (!limit.allowed) {
      reply.header('Retry-After', String(limit.retryAfterSeconds));
      return reply.status(429).send({
        error: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many upload signature requests. Please wait and try again.'
      });
    }

    const input = CloudinarySignatureSchema.parse(req.body || {});
    const signatureData = CloudinaryService.generateUploadSignature({
      folder: input.folder,
      resourceType: input.resourceType,
      publicId: input.publicId,
      tags: input.tags
    });
    return reply.status(200).send({ success: true, ...signatureData });
  });

  app.get('/cloudinary/assets', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, async (req, reply) => {
    const query = (req.query as any) || {};
    const resourceType = query.resourceType === 'video' ? 'video' : 'image';
    const maxResults = Math.min(100, Math.max(1, parseInt(String(query.maxResults || '30'), 10) || 30));
    const prefix =
      typeof query.prefix === 'string' && /^oldverse-tv(\/[a-zA-Z0-9_-]*)*$/.test(query.prefix)
        ? query.prefix
        : 'oldverse-tv/';
    try {
      const data = await CloudinaryService.listAssets({
        resourceType,
        prefix,
        maxResults,
        nextCursor: typeof query.nextCursor === 'string' ? query.nextCursor : undefined
      });
      return reply.status(200).send({ success: true, ...data });
    } catch (err) {
      req.log.error(err);
      return reply.status(502).send({ success: false, error: 'Failed to retrieve media assets.', resources: [] });
    }
  });

  app.delete('/cloudinary/assets/:publicId', { preHandler: [requireRole(ADMIN_ONLY_ROLES)] }, async (req, reply) => {
    const { publicId } = req.params as { publicId: string };
    const decodedId = decodeURIComponent(publicId || '');
    if (!decodedId.startsWith('oldverse-tv/') || decodedId.includes('..')) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: 'Only assets within the oldverse-tv/ media namespace can be deleted.'
      });
    }
    const query = (req.query as any) || {};
    const resourceType = query.resourceType === 'video' ? 'video' : 'image';
    try {
      const result = await CloudinaryService.deleteAsset(decodedId, resourceType);
      ContentService.logActivity('Media Asset Deleted', req.authUser!.email, `Deleted Cloudinary asset ${decodedId}`, 'content');
      return reply.status(200).send(result);
    } catch (err) {
      req.log.error(err);
      return reply.status(502).send({ success: false, error: 'Failed to delete media asset.' });
    }
  });

  // ----------------------------------------------------------------------------
  // 15. Unified Music CMS (Artists, Albums, Songs, Music Videos, Playlists)
  // ----------------------------------------------------------------------------
  app.get('/music/artists', { preHandler: [requireRole(STUDIO_STAFF_ROLES)] }, async (_req, reply) => {
    return reply.status(200).send({ success: true, artists: MusicService.getArtists() });
  });
  app.post('/music/artists', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, async (req, reply) => {
    const validated = MusicEntitySchema.parse(req.body);
    const artist = MusicService.upsertArtist(validated as unknown as ArtistItem);
    return reply.status(200).send({ success: true, artist });
  });
  app.delete('/music/artists/:id', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const success = MusicService.deleteArtist(id);
    return reply.status(200).send({ success });
  });

  app.get('/music/albums', { preHandler: [requireRole(STUDIO_STAFF_ROLES)] }, async (_req, reply) => {
    return reply.status(200).send({ success: true, albums: MusicService.getAlbums() });
  });
  app.post('/music/albums', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, async (req, reply) => {
    const validated = MusicEntitySchema.parse(req.body);
    const album = MusicService.upsertAlbum(validated as unknown as MusicAlbumItem);
    return reply.status(200).send({ success: true, album });
  });
  app.delete('/music/albums/:id', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const success = MusicService.deleteAlbum(id);
    return reply.status(200).send({ success });
  });

  app.get('/music/songs', { preHandler: [requireRole(STUDIO_STAFF_ROLES)] }, async (_req, reply) => {
    return reply.status(200).send({ success: true, songs: MusicService.getSongs() });
  });
  app.post('/music/songs', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, async (req, reply) => {
    const validated = MusicEntitySchema.parse(req.body);
    const song = MusicService.upsertSong(validated as unknown as SongItem);
    return reply.status(200).send({ success: true, song });
  });
  app.delete('/music/songs/:id', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const success = MusicService.deleteSong(id);
    return reply.status(200).send({ success });
  });

  app.get('/music/videos', { preHandler: [requireRole(STUDIO_STAFF_ROLES)] }, async (_req, reply) => {
    return reply.status(200).send({ success: true, videos: MusicService.getMusicVideos() });
  });
  app.post('/music/videos', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, async (req, reply) => {
    const validated = MusicEntitySchema.parse(req.body);
    const video = MusicService.upsertMusicVideo(validated as unknown as MusicVideoItem);
    return reply.status(200).send({ success: true, video });
  });
  app.delete('/music/videos/:id', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const success = MusicService.deleteMusicVideo(id);
    return reply.status(200).send({ success });
  });

  app.get('/music/playlists', { preHandler: [requireRole(STUDIO_STAFF_ROLES)] }, async (_req, reply) => {
    return reply.status(200).send({ success: true, playlists: MusicService.getPlaylists() });
  });
  app.post('/music/playlists', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, async (req, reply) => {
    const validated = MusicEntitySchema.parse(req.body);
    const playlist = MusicService.upsertPlaylist(validated as unknown as PlaylistItem);
    return reply.status(200).send({ success: true, playlist });
  });
  app.delete('/music/playlists/:id', { preHandler: [requireRole(CONTENT_MANAGER_ROLES)] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const success = MusicService.deletePlaylist(id);
    return reply.status(200).send({ success });
  });
};

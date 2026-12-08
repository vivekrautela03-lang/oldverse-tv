import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app.js';
import { FastifyInstance } from 'fastify';

describe('OLDVERSE STUDIO API Endpoints (/api/v1/studio)', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  const adminHeaders = {
    'x-admin-key': 'oldverse-admin-secret'
  };

  it('GET /api/v1/studio/stats returns aggregated dashboard metrics', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/studio/stats',
      headers: adminHeaders
    });

    if (res.statusCode !== 200) {
      console.error('STATS FAILED WITH STATUS:', res.statusCode, res.body);
    }

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.success).toBe(true);
    expect(body.stats).toBeDefined();
    expect(body.stats.totalMovies).toBeGreaterThanOrEqual(1);
    expect(body.stats.totalSeries).toBeGreaterThanOrEqual(1);
    expect(body.stats.systemHealth.status).toBe('OPTIMAL');
  });

  it('GET /api/v1/studio/content returns all catalog items', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/studio/content',
      headers: adminHeaders
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.success).toBe(true);
    expect(Array.isArray(body.titles)).toBe(true);
    expect(body.titles.length).toBeGreaterThan(0);
  });

  it('POST /api/v1/studio/content creates or updates a production title', async () => {
    const newTitle = {
      id: 'test-studio-production',
      title: 'Echoes of the Valley',
      kicker: 'AN OLDVERSE ORIGINAL',
      backdrop: '/assets/ajnabee-hero-backdrop.jpg',
      matchScore: 98,
      maturity: 'U/A 16+',
      durationOrSeasons: '2h 15m',
      genres: ['Drama', 'Mystery'],
      description: 'An atmospheric indie investigation set in a secluded Himalayan hamlet.',
      videoUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
      streamType: 'application/x-mpegURL',
      isOriginal: true
    };

    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/studio/content',
      headers: adminHeaders,
      payload: newTitle
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.success).toBe(true);
    expect(body.title.id).toBe('test-studio-production');

    // Clean up
    await app.inject({
      method: 'DELETE',
      url: '/api/v1/studio/content/test-studio-production',
      headers: adminHeaders
    });
  });

  it('POST /api/v1/studio/media/upload-init registers job with media worker queue', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/studio/media/upload-init',
      headers: adminHeaders,
      payload: {
        contentId: 'studio-media-test',
        fileName: 'sample_raw_master.mp4',
        fileSizeBytes: 104857600
      }
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.success).toBe(true);
    expect(body.jobId).toBeDefined();
    expect(body.job.contentId).toBe('studio-media-test');
  });

  it('GET /api/v1/studio/legal returns the 10 seeded compliance policies', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/studio/legal',
      headers: adminHeaders
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.success).toBe(true);
    expect(body.policies.length).toBe(10);
  });

  it('GET & PUT /api/v1/studio/legal/:slug manages legal markdown policies', async () => {
    const getRes = await app.inject({
      method: 'GET',
      url: '/api/v1/studio/legal/terms-of-service',
      headers: adminHeaders
    });

    expect(getRes.statusCode).toBe(200);
    const getBody = JSON.parse(getRes.body);
    expect(getBody.policy.slug).toBe('terms-of-service');

    // Update
    const putRes = await app.inject({
      method: 'PUT',
      url: '/api/v1/studio/legal/terms-of-service',
      headers: adminHeaders,
      payload: {
        version: '2.2.0',
        contentMarkdown: '# UPDATED TERMS OF SERVICE\n\nVerified update.'
      }
    });

    expect(putRes.statusCode).toBe(200);
    const putBody = JSON.parse(putRes.body);
    expect(putBody.policy.version).toBe('2.2.0');
    expect(putBody.policy.contentMarkdown).toContain('UPDATED TERMS');
  });

  it('GET & POST /api/v1/studio/reviews manages moderation workflow', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/studio/reviews',
      headers: adminHeaders
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.success).toBe(true);
    expect(body.reviews.length).toBeGreaterThan(0);

    // Moderate review
    const modRes = await app.inject({
      method: 'POST',
      url: '/api/v1/studio/reviews/rev-3/moderate',
      headers: adminHeaders,
      payload: {
        action: 'APPROVE',
        reason: 'Constructive narrative critique'
      }
    });

    expect(modRes.statusCode).toBe(200);
    const modBody = JSON.parse(modRes.body);
    expect(modBody.review.status).toBe('APPROVED');
  });

  it('GET /api/v1/studio/analytics returns real calculated watch metrics', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/studio/analytics?range=30d',
      headers: adminHeaders
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.success).toBe(true);
    expect(body.data.totalQualifiedViews).toBeGreaterThanOrEqual(1);
    expect(body.data.deviceShare.desktopPercent).toBeGreaterThanOrEqual(0);
    expect(Array.isArray(body.data.topPerformingTitles)).toBe(true);
  });

  it('GET /api/v1/studio/telemetry returns node and edge health metrics', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/studio/telemetry'
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.success).toBe(true);
    expect(body.telemetry.status).toBe('HEALTHY');
    expect(body.telemetry.edgeNodes.length).toBe(3);
    expect(body.telemetry.mediaStorage.totalAllocatedGb).toBe(500);
  });
});

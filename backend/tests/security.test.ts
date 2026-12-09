import { describe, it, expect, beforeEach, afterEach, afterAll, vi } from 'vitest';
import { FastifyInstance } from 'fastify';
import { UserRole, UserStatus } from '@prisma/client';
import { buildApp, isOriginAllowed } from '../src/app.js';
import { parseEnv } from '../src/config/env.js';
import { SECURITY_CONFIG } from '../src/config/security.js';
import { AuthService, AuthError } from '../src/services/auth.service.js';
import { RateLimiterService } from '../src/services/rate-limiter.service.js';
import { SupabaseService } from '../src/services/supabase.service.js';
import { PlaybackService } from '../src/services/playback.service.js';
import { SafeUser } from '../src/db/repository.js';

const USER_A: SafeUser = {
  id: 'usr_a_1111',
  fullName: 'User Alpha',
  email: 'usera@example.com',
  emailVerified: true,
  status: UserStatus.ACTIVE,
  role: UserRole.USER,
  createdAt: new Date('2026-01-01T00:00:00Z')
};

const USER_B: SafeUser = {
  id: 'usr_b_2222',
  fullName: 'User Beta',
  email: 'userb@example.com',
  emailVerified: true,
  status: UserStatus.ACTIVE,
  role: UserRole.USER,
  createdAt: new Date('2026-01-02T00:00:00Z')
};

const ADMIN_USER: SafeUser = {
  id: 'usr_admin_3333',
  fullName: 'Vivek (Sole Admin)',
  email: 'vivekrautela03@gmail.com',
  emailVerified: true,
  status: UserStatus.ACTIVE,
  role: UserRole.ADMIN,
  createdAt: new Date('2026-01-01T00:00:00Z')
};

const UNAUTHORIZED_OTHER_ADMIN: SafeUser = {
  id: 'usr_other_admin_9999',
  fullName: 'Other Admin Attempt',
  email: 'other-admin@example.com',
  emailVerified: true,
  status: UserStatus.ACTIVE,
  role: UserRole.ADMIN,
  createdAt: new Date('2026-01-01T00:00:00Z')
};

const OWNER_USER: SafeUser = {
  id: 'usr_owner_4444',
  fullName: 'Vivek Owner',
  email: 'vivekrautela03@gmail.com',
  emailVerified: true,
  status: UserStatus.ACTIVE,
  role: UserRole.OWNER,
  createdAt: new Date('2026-01-01T00:00:00Z')
};

const VALID_CSRF = 'a'.repeat(64);
const TRUSTED_ORIGIN = 'https://oldverse-tv.vercel.app';

describe('Oldverse TV — Automated Security Verification Suite (Phase 11)', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    vi.restoreAllMocks();
    RateLimiterService.clear();
    RateLimiterService.setAdapter(null);
    app = buildApp();
    await app.ready();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    if (app) await app.close();
  });

  afterAll(() => {
    vi.restoreAllMocks();
  });

  // =========================================================================
  // TEST 1: Unauthorized user cannot access admin APIs (+ /public/ bypass fix)
  // =========================================================================
  it('1. rejects unauthenticated and standard USER access to admin/studio APIs including /public/ bypass', async () => {
    // Unauthenticated
    const unauthStats = await app.inject({ method: 'GET', url: '/api/v1/admin/stats' });
    expect(unauthStats.statusCode).toBe(401);

    // Crafted /public/ substring bypass attempt (ADM-01)
    const bypassAttempt = await app.inject({
      method: 'DELETE',
      url: '/api/v1/admin/cloudinary/assets/oldverse-tv%2Fpublic%2Fsecret',
      headers: { origin: TRUSTED_ORIGIN }
    });
    expect(bypassAttempt.statusCode).toBe(401);

    // Authenticated regular USER
    vi.spyOn(AuthService, 'authenticateSession').mockResolvedValue({
      user: USER_A,
      accessToken: 'tok_user_a',
      didRefresh: false
    });

    const userStats = await app.inject({
      method: 'GET',
      url: '/api/v1/studio/stats',
      headers: { authorization: 'Bearer tok_user_a' }
    });
    expect(userStats.statusCode).toBe(403);

    const userList = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/users',
      headers: { authorization: 'Bearer tok_user_a' }
    });
    expect(userList.statusCode).toBe(403);

    // Non-allowlisted email attempting admin portal login is blocked (403)
    const otherLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/login',
      headers: { origin: TRUSTED_ORIGIN },
      payload: { email: 'other-admin@example.com', password: 'SomePassword1!' }
    });
    expect(otherLogin.statusCode).toBe(403);

    // Even if another email somehow had ADMIN role, preHandler blocks it (403)
    vi.spyOn(AuthService, 'authenticateSession').mockResolvedValue({
      user: UNAUTHORIZED_OTHER_ADMIN,
      accessToken: 'tok_other_admin',
      didRefresh: false
    });
    const otherAdminAccess = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/stats',
      headers: { authorization: 'Bearer tok_other_admin' }
    });
    expect(otherAdminAccess.statusCode).toBe(403);
  });

  // =========================================================================
  // TEST 2: User A cannot access User B's private data (BOLA / IDOR)
  // =========================================================================
  it('2. enforces strict tenant isolation so User A cannot access User B playback history', async () => {
    vi.spyOn(SupabaseService, 'getAdminClient').mockReturnValue(null);
    await PlaybackService.saveProgress(USER_B.id, {
      titleId: 'secret-series-b',
      currentTime: 420,
      duration: 1800
    });

    vi.spyOn(AuthService, 'authenticateSession').mockResolvedValue({
      user: USER_A,
      accessToken: 'tok_user_a',
      didRefresh: false
    });

    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/playback/history',
      headers: { authorization: 'Bearer tok_user_a' }
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.items.some((item: any) => item.titleId === 'secret-series-b')).toBe(false);

    const directProgress = await app.inject({
      method: 'GET',
      url: '/api/v1/playback/progress/secret-series-b',
      headers: { authorization: 'Bearer tok_user_a' }
    });
    expect(directProgress.statusCode).toBe(200);
    expect(JSON.parse(directProgress.body).data).toBeNull();
  });

  // =========================================================================
  // TEST 3: User A cannot modify User B's watchlist
  // =========================================================================
  it('3. prevents User A from modifying User B watchlist via injected userId', async () => {
    vi.spyOn(AuthService, 'authenticateSession').mockResolvedValue({
      user: USER_A,
      accessToken: 'tok_user_a',
      didRefresh: false
    });

    const updateSpy = vi.spyOn(AuthService, 'updateProfile').mockResolvedValue(USER_A);

    const res = await app.inject({
      method: 'PATCH',
      url: '/api/v1/auth/profile',
      headers: {
        authorization: 'Bearer tok_user_a',
        origin: TRUSTED_ORIGIN
      },
      payload: {
        userId: USER_B.id, // Attacker tries mass-assigning victim userId
        id: USER_B.id,
        myListIds: ['hijacked-title']
      }
    });

    expect(res.statusCode).toBe(200);
    expect(updateSpy).toHaveBeenCalledTimes(1);
    // Must strictly target authenticated User A, never User B
    expect(updateSpy.mock.calls[0][0]).toBe(USER_A.id);
    expect((updateSpy.mock.calls[0][1] as any).userId).toBeUndefined();
    expect((updateSpy.mock.calls[0][1] as any).id).toBeUndefined();
  });

  // =========================================================================
  // TEST 4: Anonymous user cannot access private storage / upload signatures
  // =========================================================================
  it('4. blocks anonymous users from requesting Cloudinary upload signatures or media job status', async () => {
    const sigRes = await app.inject({
      method: 'POST',
      url: '/api/v1/studio/cloudinary/signature',
      headers: { origin: TRUSTED_ORIGIN },
      payload: { folder: 'oldverse-tv/movies', resourceType: 'video' }
    });
    expect(sigRes.statusCode).toBe(401);

    const jobsRes = await app.inject({
      method: 'GET',
      url: '/api/v1/studio/media/jobs'
    });
    expect(jobsRes.statusCode).toBe(401);
  });

  // =========================================================================
  // TEST 5 & 6: Expired and reused verification OTP tokens are rejected
  // =========================================================================
  it('5 & 6. rejects expired OTP tokens and enforces atomic single-use (blocks replay)', async () => {
    const tokenRows = new Map<string, { id: string; userId: string; expiresAt: string; usedAt: string | null }>();
    const expiredHash = 'expired';
    const validOtp = '654321';
    const { CryptoService } = await import('../src/services/crypto.service.js');
    const validHash = CryptoService.hashToken(`otp:victim@example.com:${validOtp}`);
    const expiredOtp = '111222';
    const expiredTokenHash = CryptoService.hashToken(`otp:victim@example.com:${expiredOtp}`);

    tokenRows.set(validHash, {
      id: 'tok_valid',
      userId: USER_A.id,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      usedAt: null
    });
    tokenRows.set(expiredTokenHash, {
      id: 'tok_expired',
      userId: USER_A.id,
      expiresAt: new Date(Date.now() - 60 * 1000).toISOString(),
      usedAt: null
    });
    expect(expiredHash).toBeDefined();

    // Mock Supabase adminClient atomic conditional update
    const mockAdminClient: any = {
      from: () => ({
        update: (patch: any) => {
          let filterHash = '';
          let filterGt = '';
          const chain: any = {
            eq: (_col: string, val: string) => {
              filterHash = val;
              return chain;
            },
            is: () => chain,
            gt: (_col: string, val: string) => {
              filterGt = val;
              return chain;
            },
            select: () => chain,
            limit: () => chain,
            maybeSingle: async () => {
              const row = tokenRows.get(filterHash);
              if (!row || row.usedAt !== null || row.expiresAt <= filterGt) {
                return { data: null, error: null };
              }
              row.usedAt = patch.usedAt; // Atomic consume
              return { data: { id: row.id, userId: row.userId }, error: null };
            }
          };
          return chain;
        }
      }),
      auth: {
        admin: {
          getUserById: async () => ({
            data: { user: { id: USER_A.id, email: 'victim@example.com', email_confirmed_at: null, app_metadata: {}, user_metadata: {} } },
            error: null
          }),
          updateUserById: async () => ({
            data: {
              user: {
                id: USER_A.id,
                email: 'victim@example.com',
                email_confirmed_at: new Date().toISOString(),
                app_metadata: { role: 'USER', status: 'ACTIVE' },
                user_metadata: {}
              }
            },
            error: null
          }),
          generateLink: async () => ({ data: { properties: {} }, error: null })
        }
      }
    };

    const mockPublicClient: any = {
      auth: {
        verifyOtp: async () => ({ data: null, error: { message: 'Token has expired or is invalid' } })
      }
    };

    vi.spyOn(SupabaseService, 'getAdminClient').mockReturnValue(mockAdminClient);
    vi.spyOn(SupabaseService, 'createPublicClient').mockReturnValue(mockPublicClient);
    vi.spyOn(SupabaseService, 'setAuthAppMetadata').mockResolvedValue(null);
    vi.spyOn(SupabaseService, 'syncProfileToPublicUsers').mockResolvedValue(USER_A);

    // 5. Expired OTP is rejected
    const expRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/verify-otp',
      headers: { origin: TRUSTED_ORIGIN },
      payload: { email: 'victim@example.com', otp: expiredOtp }
    });
    expect(expRes.statusCode).toBe(400);

    // First valid consumption succeeds
    const firstUse = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/verify-otp',
      headers: { origin: TRUSTED_ORIGIN },
      payload: { email: 'victim@example.com', otp: validOtp }
    });
    expect(firstUse.statusCode).toBe(200);

    // 6. Reused OTP token is rejected (single-use atomic enforcement)
    const replayRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/verify-otp',
      headers: { origin: TRUSTED_ORIGIN },
      payload: { email: 'victim@example.com', otp: validOtp }
    });
    expect(replayRes.statusCode).toBe(400);
  });

  // =========================================================================
  // TEST 7: Expired / revoked session is rejected
  // =========================================================================
  it('7. rejects expired or revoked sessions and clears auth cookies', async () => {
    vi.spyOn(AuthService, 'authenticateSession').mockRejectedValue(
      new AuthError('Invalid or expired session. Please sign in again.', 401, 'SESSION_EXPIRED')
    );

    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      cookies: { [SECURITY_CONFIG.SESSION_COOKIE_NAME]: 'expired.jwt.token' }
    });

    expect(res.statusCode).toBe(401);
    expect(JSON.parse(res.body).error).toBe('SESSION_EXPIRED');
    const setCookieHeader = String(res.headers['set-cookie'] || '');
    expect(setCookieHeader).toContain(SECURITY_CONFIG.SESSION_COOKIE_NAME);
  });

  // =========================================================================
  // TEST 8: Invalid or missing CSRF token / Origin is rejected (SEC-02)
  // =========================================================================
  it('8. rejects cookie-authenticated mutations with missing Origin or invalid CSRF token', async () => {
    vi.spyOn(AuthService, 'authenticateSession').mockResolvedValue({
      user: USER_A,
      accessToken: 'tok_user_a',
      didRefresh: false
    });

    // Missing Origin AND Referer on cookie-authenticated mutation
    const missingOrigin = await app.inject({
      method: 'PATCH',
      url: '/api/v1/auth/profile',
      cookies: {
        [SECURITY_CONFIG.SESSION_COOKIE_NAME]: 'tok_user_a',
        [SECURITY_CONFIG.CSRF_COOKIE_NAME]: VALID_CSRF
      },
      headers: { [SECURITY_CONFIG.CSRF_HEADER_NAME]: VALID_CSRF },
      payload: { fullName: 'CSRF Attacker' }
    });
    expect(missingOrigin.statusCode).toBe(403);
    expect(JSON.parse(missingOrigin.body).error).toBe('CSRF_ORIGIN_REQUIRED');

    // Valid Origin, wrong CSRF header
    const wrongCsrf = await app.inject({
      method: 'PATCH',
      url: '/api/v1/auth/profile',
      cookies: {
        [SECURITY_CONFIG.SESSION_COOKIE_NAME]: 'tok_user_a',
        [SECURITY_CONFIG.CSRF_COOKIE_NAME]: VALID_CSRF
      },
      headers: {
        origin: TRUSTED_ORIGIN,
        [SECURITY_CONFIG.CSRF_HEADER_NAME]: 'b'.repeat(64)
      },
      payload: { fullName: 'CSRF Attacker' }
    });
    expect(wrongCsrf.statusCode).toBe(403);
    expect(JSON.parse(wrongCsrf.body).error).toBe('CSRF_TOKEN_INVALID');

    // Valid Origin + matching double-submit CSRF cookie & header passes CSRF check
    vi.spyOn(AuthService, 'updateProfile').mockResolvedValue(USER_A);
    const validReq = await app.inject({
      method: 'PATCH',
      url: '/api/v1/auth/profile',
      cookies: {
        [SECURITY_CONFIG.SESSION_COOKIE_NAME]: 'tok_user_a',
        [SECURITY_CONFIG.CSRF_COOKIE_NAME]: VALID_CSRF
      },
      headers: {
        origin: TRUSTED_ORIGIN,
        [SECURITY_CONFIG.CSRF_HEADER_NAME]: VALID_CSRF
      },
      payload: { fullName: 'Valid User' }
    });
    expect(validReq.statusCode).toBe(200);
  });

  // =========================================================================
  // TEST 9: Untrusted origins are rejected (SEC-01)
  // =========================================================================
  it('9. rejects untrusted origins, arbitrary vercel previews, tunnels, and malformed origins', async () => {
    // Production allowlist validation
    expect(isOriginAllowed('https://oldverse-tv.vercel.app', 'production')).toBe(true);
    expect(isOriginAllowed('https://theoldverse.tv', 'production')).toBe(true);
    expect(isOriginAllowed('https://evil-attacker.vercel.app', 'production')).toBe(false);
    expect(isOriginAllowed('https://attacker.trycloudflare.com', 'production')).toBe(false);
    expect(isOriginAllowed('https://evil.ngrok-free.app', 'production')).toBe(false);
    expect(isOriginAllowed('http://localhost:3000', 'production')).toBe(false);
    expect(isOriginAllowed('http://192.168.1.50:3000', 'production')).toBe(false);
    expect(isOriginAllowed('not-a-valid-url:::', 'production')).toBe(false);

    // HTTP CORS + CSRF enforcement
    const forgedCors = await app.inject({
      method: 'GET',
      url: '/api/v1/content/catalog',
      headers: { origin: 'https://evil-attacker.vercel.app' }
    });
    expect(forgedCors.headers['access-control-allow-origin']).toBeUndefined();

    const forgedMutation = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout',
      headers: { origin: 'https://evil-attacker.vercel.app' }
    });
    expect(forgedMutation.statusCode).toBe(403);
    expect(JSON.parse(forgedMutation.body).error).toBe('CSRF_ORIGIN_REJECTED');
  });

  // =========================================================================
  // TEST 12 & 13: Invalid media types and oversized uploads are rejected
  // =========================================================================
  it('12 & 13. rejects invalid media extensions, MIME types, traversal filenames, and oversized uploads', async () => {
    vi.spyOn(AuthService, 'authenticateSession').mockResolvedValue({
      user: OWNER_USER,
      accessToken: 'tok_owner',
      didRefresh: false
    });

    // Invalid extension (.exe / .html)
    const badExt = await app.inject({
      method: 'POST',
      url: '/api/v1/studio/media/upload-init',
      headers: { authorization: 'Bearer tok_owner', origin: TRUSTED_ORIGIN },
      payload: { contentId: 'movie-1', fileName: 'payload.html', fileSizeBytes: 1024 }
    });
    expect(badExt.statusCode).toBe(400);

    // Path traversal filename
    const traversal = await app.inject({
      method: 'POST',
      url: '/api/v1/studio/media/upload-init',
      headers: { authorization: 'Bearer tok_owner', origin: TRUSTED_ORIGIN },
      payload: { contentId: 'movie-1', fileName: '../../etc/passwd.mp4', fileSizeBytes: 1024 }
    });
    expect(traversal.statusCode).toBe(400);

    // Invalid MIME type
    const badMime = await app.inject({
      method: 'POST',
      url: '/api/v1/studio/media/upload-init',
      headers: { authorization: 'Bearer tok_owner', origin: TRUSTED_ORIGIN },
      payload: { contentId: 'movie-1', fileName: 'clip.mp4', mimeType: 'text/html', fileSizeBytes: 1024 }
    });
    expect(badMime.statusCode).toBe(400);

    // Oversized upload (> 5 GB)
    const oversized = await app.inject({
      method: 'POST',
      url: '/api/v1/studio/media/upload-init',
      headers: { authorization: 'Bearer tok_owner', origin: TRUSTED_ORIGIN },
      payload: { contentId: 'movie-1', fileName: 'huge.mp4', fileSizeBytes: 6 * 1024 * 1024 * 1024 }
    });
    expect(oversized.statusCode).toBe(400);
  });

  // =========================================================================
  // TEST 14: Login brute-force attempts are rate-limited with Retry-After
  // =========================================================================
  it('14. rate-limits login brute-force attempts and sets Retry-After header', async () => {
    const mockPublicClient: any = {
      auth: {
        signInWithPassword: async () => ({ data: null, error: { message: 'Invalid login credentials' } })
      }
    };
    vi.spyOn(SupabaseService, 'getAdminClient').mockReturnValue({ auth: { admin: {} } } as any);
    vi.spyOn(SupabaseService, 'createPublicClient').mockReturnValue(mockPublicClient);

    let lastRes: any;
    for (let i = 0; i < SECURITY_CONFIG.RATE_LIMITS.LOGIN_PER_ACCOUNT.max + 1; i++) {
      lastRes = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        headers: { origin: TRUSTED_ORIGIN },
        payload: { email: 'bruteforce@example.com', password: 'WrongPassword1!' }
      });
    }

    expect(lastRes.statusCode).toBe(429);
    expect(Number(lastRes.headers['retry-after'])).toBeGreaterThan(0);
  });

  // =========================================================================
  // TEST 15: OTP abuse is rate-limited & resend blocked for verified users
  // =========================================================================
  it('15. rate-limits OTP verification abuse and refuses OTP issuance for verified accounts', async () => {
    const mockAdminClient: any = {
      from: () => ({
        update: () => ({
          eq: () => ({ is: () => ({ gt: () => ({ select: () => ({ limit: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) }) }) })
        })
      }),
      auth: {
        admin: {
          getUserById: async () => ({
            data: { user: { id: OWNER_USER.id, email: OWNER_USER.email, email_confirmed_at: '2026-01-01T00:00:00Z' } },
            error: null
          }),
          generateLink: vi.fn()
        }
      }
    };
    const mockPublicClient: any = {
      auth: { verifyOtp: async () => ({ data: null, error: { message: 'Invalid OTP' } }) }
    };
    vi.spyOn(SupabaseService, 'getAdminClient').mockReturnValue(mockAdminClient);
    vi.spyOn(SupabaseService, 'createPublicClient').mockReturnValue(mockPublicClient);
    vi.spyOn(SupabaseService, 'getPublicUserRow').mockResolvedValue({
      id: OWNER_USER.id,
      email: OWNER_USER.email,
      fullName: OWNER_USER.fullName,
      emailVerifiedAt: '2026-01-01T00:00:00Z',
      status: UserStatus.ACTIVE,
      role: UserRole.OWNER,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z'
    });

    // SEC-05A: Resending verification for an already-verified OWNER must NOT invoke generateLink
    const resendVerified = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/resend-verification',
      headers: { origin: TRUSTED_ORIGIN },
      payload: { email: OWNER_USER.email }
    });
    expect(resendVerified.statusCode).toBe(200);
    expect(mockAdminClient.auth.admin.generateLink).not.toHaveBeenCalled();

    // Brute-force /verify-otp triggers 429 + Retry-After
    let lastOtpRes: any;
    for (let i = 0; i < SECURITY_CONFIG.RATE_LIMITS.VERIFY_OTP_PER_ACCOUNT.max + 1; i++) {
      lastOtpRes = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/verify-otp',
        headers: { origin: TRUSTED_ORIGIN },
        payload: { email: 'otp-target@example.com', otp: String(100000 + i) }
      });
    }
    expect(lastOtpRes.statusCode).toBe(429);
    expect(Number(lastOtpRes.headers['retry-after'])).toBeGreaterThan(0);
  });

  // =========================================================================
  // TEST 16: Users cannot promote themselves to admin & ADMIN cannot alter OWNER
  // =========================================================================
  it('16. blocks self-promotion and prevents ADMIN from modifying/deleting an OWNER', async () => {
    // Regular user trying to pass role: 'OWNER' to PATCH /profile
    vi.spyOn(AuthService, 'authenticateSession').mockResolvedValue({
      user: USER_A,
      accessToken: 'tok_user_a',
      didRefresh: false
    });
    const updateProfileSpy = vi.spyOn(AuthService, 'updateProfile').mockResolvedValue(USER_A);

    const selfPromote = await app.inject({
      method: 'PATCH',
      url: '/api/v1/auth/profile',
      headers: { authorization: 'Bearer tok_user_a', origin: TRUSTED_ORIGIN },
      payload: { fullName: 'Hacker', role: 'OWNER' }
    });
    expect(selfPromote.statusCode).toBe(200);
    expect((updateProfileSpy.mock.calls[0][1] as any).role).toBeUndefined();

    // ADMIN trying to demote or delete an OWNER (ADM-02)
    vi.spyOn(AuthService, 'authenticateSession').mockResolvedValue({
      user: ADMIN_USER,
      accessToken: 'tok_admin',
      didRefresh: false
    });
    vi.spyOn(SupabaseService, 'getAdminClient').mockReturnValue({
      auth: {
        admin: {
          getUserById: async () => ({
            data: { user: { id: OWNER_USER.id, app_metadata: { role: UserRole.OWNER } } },
            error: null
          })
        }
      }
    } as any);

    const demoteOwner = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/users/${OWNER_USER.id}/role`,
      headers: { authorization: 'Bearer tok_admin', origin: TRUSTED_ORIGIN },
      payload: { role: 'USER' }
    });
    expect(demoteOwner.statusCode).toBe(403);

    const deleteOwner = await app.inject({
      method: 'DELETE',
      url: `/api/v1/admin/users/${OWNER_USER.id}`,
      headers: { authorization: 'Bearer tok_admin', origin: TRUSTED_ORIGIN }
    });
    expect(deleteOwner.statusCode).toBe(403);
  });

  // =========================================================================
  // TEST 17: Private API responses are not publicly cached
  // =========================================================================
  it('17. sets Cache-Control: no-store on all private API routes', async () => {
    vi.spyOn(AuthService, 'authenticateSession').mockResolvedValue({
      user: USER_A,
      accessToken: 'tok_user_a',
      didRefresh: false
    });
    vi.spyOn(SupabaseService, 'getAdminClient').mockReturnValue(null);

    const authMe = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { authorization: 'Bearer tok_user_a' }
    });
    expect(String(authMe.headers['cache-control'])).toContain('no-store');
    expect(String(authMe.headers['cache-control'])).toContain('private');

    const playbackHist = await app.inject({
      method: 'GET',
      url: '/api/v1/playback/history',
      headers: { authorization: 'Bearer tok_user_a' }
    });
    expect(String(playbackHist.headers['cache-control'])).toContain('no-store');
  });

  // =========================================================================
  // TEST 18: Missing or weak production secrets prevent startup (SEC-03)
  // =========================================================================
  it('18. prevents startup in production when SESSION_SECRET is missing, short, or hardcoded fallback', () => {
    // Missing SESSION_SECRET in production
    expect(() => parseEnv({ NODE_ENV: 'production' })).toThrow(/SESSION_SECRET/);

    // Hardcoded legacy fallback rejected in production
    expect(() =>
      parseEnv({
        NODE_ENV: 'production',
        SESSION_SECRET: 'c94d0e9f1a8b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d'
      })
    ).toThrow(/forbidden/i);

    // Low-entropy secret rejected
    expect(() =>
      parseEnv({
        NODE_ENV: 'production',
        SESSION_SECRET: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
      })
    ).toThrow(/entropy/i);

    // Strong random secret succeeds AND enforces prod email verification + disables dev email adapter
    const validProd = parseEnv({
      NODE_ENV: 'production',
      SESSION_SECRET: '9f8e7d6c5b4a39281726354453627180abcdef1234567890fedcba0987654321',
      ENABLE_DEV_EMAIL_ADAPTER: 'true',
      REQUIRE_EMAIL_VERIFICATION: 'false'
    });
    expect(validProd.ENABLE_DEV_EMAIL_ADAPTER).toBe(false);
    expect(validProd.REQUIRE_EMAIL_VERIFICATION).toBe(true);
  });

  // =========================================================================
  // TEST 19: Malicious input (XSS/traversal/invalid URLs/Cloudinary namespace) safely rejected
  // =========================================================================
  it('19. safely rejects malicious input payloads (javascript: URLs, Cloudinary namespace escape, bad handles)', async () => {
    vi.spyOn(AuthService, 'authenticateSession').mockResolvedValue({
      user: OWNER_USER,
      accessToken: 'tok_owner',
      didRefresh: false
    });

    // Malicious javascript: videoUrl rejected by Zod
    const xssContent = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/content',
      headers: { authorization: 'Bearer tok_owner', origin: TRUSTED_ORIGIN },
      payload: {
        id: 'safe-id',
        title: 'Test Movie',
        videoUrl: 'javascript:alert(1)'
      }
    });
    expect(xssContent.statusCode).toBe(400);

    // Cloudinary folder outside oldverse-tv/ namespace rejected (MED-01)
    const badFolder = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/cloudinary/signature',
      headers: { authorization: 'Bearer tok_owner', origin: TRUSTED_ORIGIN },
      payload: { folder: '../other-tenant/private', resourceType: 'raw' }
    });
    expect(badFolder.statusCode).toBe(400);

    // XSS in user handle rejected
    const badHandle = await app.inject({
      method: 'PATCH',
      url: '/api/v1/auth/profile',
      headers: { authorization: 'Bearer tok_owner', origin: TRUSTED_ORIGIN },
      payload: { handle: '<script>alert(1)</script>' }
    });
    expect(badHandle.statusCode).toBe(400);
  });

  // =========================================================================
  // TEST 20: Unauthorized playback requests are rejected
  // =========================================================================
  it('20. rejects unauthenticated playback requests across all playback endpoints', async () => {
    const cw = await app.inject({ method: 'GET', url: '/api/v1/playback/continue-watching' });
    expect(cw.statusCode).toBe(401);

    const save = await app.inject({
      method: 'POST',
      url: '/api/v1/playback/progress',
      headers: { origin: TRUSTED_ORIGIN },
      payload: { titleId: 'ajnabee-series', currentTime: 60, duration: 1200 }
    });
    expect(save.statusCode).toBe(401);

    const del = await app.inject({
      method: 'DELETE',
      url: '/api/v1/playback/progress',
      headers: { origin: TRUSTED_ORIGIN }
    });
    expect(del.statusCode).toBe(401);
  });
});

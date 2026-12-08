import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { SECURITY_CONFIG } from '../src/config/security.js';
import { setAuthRepository, InMemoryAuthRepository } from '../src/db/repository.js';
import { CryptoService } from '../src/services/crypto.service.js';
import { RateLimiterService } from '../src/services/rate-limiter.service.js';
import { DevEmailAdapter } from '../src/services/email.service.js';

describe('TheOldverse OTT - Production Authentication Test Suite', () => {
  let app: FastifyInstance;
  let repo: InMemoryAuthRepository;

  beforeEach(async () => {
    repo = new InMemoryAuthRepository();
    setAuthRepository(repo);
    RateLimiterService.clear();
    DevEmailAdapter.clear();

    app = buildApp();
    await app.ready();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  // =========================================================================
  // 1. Successful Registration
  // =========================================================================
  it('1. should register a user successfully and generate verification email', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: 'Bruce Wayne',
        email: 'bruce@wayneenterprises.com',
        password: 'Password123!@#'
      }
    });

    expect(res.statusCode).toBe(201);
    const body = JSON.parse(res.body);

    expect(body.user).toBeDefined();
    expect(body.user.fullName).toBe('Bruce Wayne');
    expect(body.user.email).toBe('bruce@wayneenterprises.com');
    expect(body.user.passwordHash).toBeUndefined(); // NEVER leaks password hash
    expect(body.user.emailVerified).toBe(false);

    // Verify email delivery via adapter
    const sentMails = DevEmailAdapter.getSentMails();
    expect(sentMails.length).toBe(1);
    expect(sentMails[0].to).toBe('bruce@wayneenterprises.com');
  });

  // =========================================================================
  // 2. Duplicate Email Registration
  // =========================================================================
  it('2. should reject duplicate email registration safely', async () => {
    // Register first user
    await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: 'Clark Kent',
        email: 'clark@dailyplanet.com',
        password: 'Password123!@#'
      }
    });

    // Attempt second registration with same email (case-insensitive)
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: 'Superman',
        email: 'CLARK@DAILYPLANET.COM',
        password: 'Password123!@#'
      }
    });

    expect(res.statusCode).toBe(409);
    const body = JSON.parse(res.body);
    expect(body.error).toBe('EMAIL_UNAVAILABLE');
  });

  // =========================================================================
  // 3. Invalid Input Validation
  // =========================================================================
  it('3. should reject invalid input violating password policy or schema', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: 'A', // Too short (min 2)
        email: 'not-an-email',
        password: 'weak' // Violates min length and complexity
      }
    });

    expect(res.statusCode).toBe(400);
    const body = JSON.parse(res.body);
    expect(body.error).toBe('VALIDATION_ERROR');
    expect(body.details.length).toBeGreaterThanOrEqual(3);
  });

  // =========================================================================
  // 4. Password Hashing with Argon2id
  // =========================================================================
  it('4. should securely hash passwords using Argon2id with recommended params', async () => {
    const rawPassword = 'SecretP@ssword2026!';
    const hash = await CryptoService.hashPassword(rawPassword);

    // Verify hash prefix is $argon2id$
    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(hash).toContain('m=19456');

    // Verify correct password matches
    const isValid = await CryptoService.verifyPassword(hash, rawPassword);
    expect(isValid).toBe(true);

    // Verify incorrect password fails
    const isInvalid = await CryptoService.verifyPassword(hash, 'WrongP@ssword2026!');
    expect(isInvalid).toBe(false);
  });

  // =========================================================================
  // 5. Successful Login
  // =========================================================================
  it('5. should login successfully and set secure HttpOnly session cookie', async () => {
    // Register
    await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: 'Diana Prince',
        email: 'diana@themyscira.gov',
        password: 'ShieldP@ssword123!'
      }
    });

    // Login
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email: 'diana@themyscira.gov',
        password: 'ShieldP@ssword123!'
      }
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.user.email).toBe('diana@themyscira.gov');

    // Verify Set-Cookie header contains session cookie with HttpOnly & SameSite=Lax
    const cookieHeader = res.headers['set-cookie'];
    expect(cookieHeader).toBeDefined();
    const cookieStr = Array.isArray(cookieHeader) ? cookieHeader[0] : (cookieHeader as string);
    expect(cookieStr).toContain(`${SECURITY_CONFIG.SESSION_COOKIE_NAME}=`);
    expect(cookieStr.toLowerCase()).toContain('httponly');
    expect(cookieStr.toLowerCase()).toContain('samesite=lax');
  });

  // =========================================================================
  // 6. Incorrect Password
  // =========================================================================
  it('6. should reject login with generic error for incorrect password', async () => {
    await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: 'Barry Allen',
        email: 'barry@centralcity.org',
        password: 'SpeedForce123!@#'
      }
    });

    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email: 'barry@centralcity.org',
        password: 'WrongPassword123!'
      }
    });

    expect(res.statusCode).toBe(401);
    const body = JSON.parse(res.body);
    expect(body.error).toBe('INVALID_CREDENTIALS');
    expect(body.message).toBe('Invalid email or password.');
  });

  // =========================================================================
  // 7. Missing Session
  // =========================================================================
  it('7. should return 401 when accessing /api/v1/auth/me without session cookie', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me'
    });

    expect(res.statusCode).toBe(401);
    const body = JSON.parse(res.body);
    expect(body.error).toBe('UNAUTHORIZED');
  });

  // =========================================================================
  // 8. Expired Session
  // =========================================================================
  it('8. should reject expired sessions and delete them', async () => {
    // Register & Login
    await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: 'Arthur Curry',
        email: 'arthur@atlantis.ocean',
        password: 'TridentPower123!@#'
      }
    });

    const loginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email: 'arthur@atlantis.ocean',
        password: 'TridentPower123!@#'
      }
    });

    const cookieStr = loginRes.headers['set-cookie'] as string;
    const rawToken = cookieStr.split(';')[0].split('=')[1];
    const tokenHash = CryptoService.hashToken(rawToken);

    // Manually expire session in DB
    const sessionRecord = await repo.findSessionByTokenHash(tokenHash);
    expect(sessionRecord).toBeDefined();
    sessionRecord!.expiresAt = new Date(Date.now() - 10000); // 10s in the past

    // Attempt /me with expired session cookie
    const meRes = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: {
        cookie: `${SECURITY_CONFIG.SESSION_COOKIE_NAME}=${rawToken}`
      }
    });

    expect(meRes.statusCode).toBe(401);
    const body = JSON.parse(meRes.body);
    expect(body.error).toBe('SESSION_EXPIRED');

    // Confirm session was purged from store
    const checkSession = await repo.findSessionByTokenHash(tokenHash);
    expect(checkSession).toBeNull();
  });

  // =========================================================================
  // 9. Logout and Session Invalidation
  // =========================================================================
  it('9. should invalidate session on logout and clear session cookie', async () => {
    await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: 'Victor Stone',
        email: 'victor@star-labs.tech',
        password: 'CyborgArmor123!@#'
      }
    });

    const loginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email: 'victor@star-labs.tech',
        password: 'CyborgArmor123!@#'
      }
    });

    const cookieStr = loginRes.headers['set-cookie'] as string;
    const rawToken = cookieStr.split(';')[0].split('=')[1];

    // Logout
    const logoutRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout',
      headers: {
        cookie: `${SECURITY_CONFIG.SESSION_COOKIE_NAME}=${rawToken}`
      }
    });

    expect(logoutRes.statusCode).toBe(200);

    // Check cookie clearing
    const clearCookieHeader = logoutRes.headers['set-cookie'] as string;
    expect(clearCookieHeader.toLowerCase()).toContain('max-age=0');

    // Subsequent /me must fail
    const meRes = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: {
        cookie: `${SECURITY_CONFIG.SESSION_COOKIE_NAME}=${rawToken}`
      }
    });

    expect(meRes.statusCode).toBe(401);
  });

  // =========================================================================
  // 10. Email Verification
  // =========================================================================
  it('10. should verify email using valid single-use token', async () => {
    await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: 'Hal Jordan',
        email: 'hal@greenlantern.corps',
        password: 'WillpowerRing123!@#'
      }
    });

    const sentMails = DevEmailAdapter.getSentMails();
    const token = sentMails[0].meta?.token as string;
    expect(token).toBeDefined();

    const verifyRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/verify-email',
      payload: { token }
    });

    expect(verifyRes.statusCode).toBe(200);
    const body = JSON.parse(verifyRes.body);
    expect(body.user.emailVerified).toBe(true);
    expect(body.user.status).toBe('ACTIVE');
  });

  // =========================================================================
  // 11. Expired Verification Token
  // =========================================================================
  it('11. should reject expired verification token', async () => {
    await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: 'Oliver Queen',
        email: 'oliver@queen-ind.com',
        password: 'GreenArrow123!@#'
      }
    });

    const sentMails = DevEmailAdapter.getSentMails();
    const token = sentMails[0].meta?.token as string;
    const tokenHash = CryptoService.hashToken(token);

    // Expire token in DB
    const tokenRecord = await repo.findVerificationToken(tokenHash);
    tokenRecord!.expiresAt = new Date(Date.now() - 5000);

    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/verify-email',
      payload: { token }
    });

    expect(res.statusCode).toBe(400);
    const body = JSON.parse(res.body);
    expect(body.error).toBe('TOKEN_EXPIRED');
  });

  // =========================================================================
  // 12. Password Reset Flow
  // =========================================================================
  it('12. should request password reset and reset password successfully', async () => {
    await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: 'John Stewart',
        email: 'john@architects.org',
        password: 'OldPassword123!@#'
      }
    });

    // Request reset
    const forgotRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/forgot-password',
      payload: { email: 'john@architects.org' }
    });
    expect(forgotRes.statusCode).toBe(200);

    const sentMails = DevEmailAdapter.getSentMails();
    const resetMail = sentMails.find((m) => m.meta?.type === 'password-reset');
    expect(resetMail).toBeDefined();
    const resetToken = resetMail!.meta?.token as string;

    // Reset password with new valid password
    const resetRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/reset-password',
      payload: {
        token: resetToken,
        newPassword: 'BrandNewPassword2026!@#'
      }
    });

    expect(resetRes.statusCode).toBe(200);

    // Old password should now fail
    const oldLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email: 'john@architects.org',
        password: 'OldPassword123!@#'
      }
    });
    expect(oldLogin.statusCode).toBe(401);

    // New password should succeed
    const newLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email: 'john@architects.org',
        password: 'BrandNewPassword2026!@#'
      }
    });
    expect(newLogin.statusCode).toBe(200);
  });

  // =========================================================================
  // 13. Reused Reset Token
  // =========================================================================
  it('13. should reject already used password reset token', async () => {
    await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: 'Wally West',
        email: 'wally@keystone.city',
        password: 'KidFlash123!@#'
      }
    });

    await app.inject({
      method: 'POST',
      url: '/api/v1/auth/forgot-password',
      payload: { email: 'wally@keystone.city' }
    });

    const resetMail = DevEmailAdapter.getLatestMail();
    const token = resetMail!.meta?.token as string;

    // First use: Success
    await app.inject({
      method: 'POST',
      url: '/api/v1/auth/reset-password',
      payload: {
        token,
        newPassword: 'NewP@ssword12345!'
      }
    });

    // Replay attempt: Must fail
    const replayRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/reset-password',
      payload: {
        token,
        newPassword: 'AnotherP@ssword12345!'
      }
    });

    expect(replayRes.statusCode).toBe(400);
    const body = JSON.parse(replayRes.body);
    expect(body.error).toBe('TOKEN_ALREADY_USED');
  });

  // =========================================================================
  // 14. Session Revocation After Password Reset
  // =========================================================================
  it('14. should revoke all existing active sessions when password is reset', async () => {
    await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: 'Selina Kyle',
        email: 'selina@catburglar.net',
        password: 'GothamNight123!@#'
      }
    });

    // Create active session
    const loginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email: 'selina@catburglar.net',
        password: 'GothamNight123!@#'
      }
    });

    const cookieStr = loginRes.headers['set-cookie'] as string;
    const rawSessionToken = cookieStr.split(';')[0].split('=')[1];

    // Trigger reset
    await app.inject({
      method: 'POST',
      url: '/api/v1/auth/forgot-password',
      payload: { email: 'selina@catburglar.net' }
    });

    const resetToken = DevEmailAdapter.getLatestMail()!.meta?.token as string;

    await app.inject({
      method: 'POST',
      url: '/api/v1/auth/reset-password',
      payload: {
        token: resetToken,
        newPassword: 'UpdatedCatP@ssword123!'
      }
    });

    // Prior session MUST be revoked
    const meRes = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: {
        cookie: `${SECURITY_CONFIG.SESSION_COOKIE_NAME}=${rawSessionToken}`
      }
    });

    expect(meRes.statusCode).toBe(401);
  });

  // =========================================================================
  // 15. Rate Limiting
  // =========================================================================
  it('15. should enforce rate limiting after repeated login failures', async () => {
    const email = 'victim@defense.gov';

    // Send 10 consecutive failed logins from same IP
    for (let i = 0; i < SECURITY_CONFIG.RATE_LIMITS.LOGIN_PER_ACCOUNT.max; i++) {
      await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: {
          email,
          password: 'WrongPassword999!'
        }
      });
    }

    // 6th attempt should be blocked by rate limiter
    const blockedRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email,
        password: 'WrongPassword999!'
      }
    });

    expect(blockedRes.statusCode).toBe(429);
    const body = JSON.parse(blockedRes.body);
    expect(body.error).toContain('LOCKED_TEMPORARILY');
  });

  // =========================================================================
  // 16. Unauthorized Protected Route Access
  // =========================================================================
  it('16. should reject forged, malformed, or fake session tokens', async () => {
    const fakeToken = 'forged_fake_token_attempt_1234567890';

    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: {
        cookie: `${SECURITY_CONFIG.SESSION_COOKIE_NAME}=${fakeToken}`
      }
    });

    expect(res.statusCode).toBe(401);
    const body = JSON.parse(res.body);
    expect(body.error).toBe('UNAUTHORIZED');
  });
});

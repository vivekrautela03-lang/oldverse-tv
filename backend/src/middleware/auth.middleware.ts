import crypto from 'node:crypto';
import { FastifyReply, FastifyRequest } from 'fastify';
import { UserRole } from '@prisma/client';
import { env } from '../config/env.js';
import { SECURITY_CONFIG } from '../config/security.js';
import { SafeUser } from '../db/repository.js';
import { AuthService, AuthError } from '../services/auth.service.js';

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: SafeUser;
    authAccessToken?: string;
    authRefreshToken?: string;
  }
}

export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function setCsrfCookie(reply: FastifyReply, token?: string): string {
  const isProd = env.NODE_ENV === 'production';
  const csrfToken = token || generateCsrfToken();

  // Readable by same-origin JS for double-submit X-CSRF-Token header
  reply.setCookie(SECURITY_CONFIG.CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: SECURITY_CONFIG.SESSION_DURATION_SECONDS
  });

  return csrfToken;
}

export function clearCsrfCookie(reply: FastifyReply) {
  const isProd = env.NODE_ENV === 'production';
  reply.clearCookie(SECURITY_CONFIG.CSRF_COOKIE_NAME, {
    httpOnly: false,
    secure: isProd,
    sameSite: 'lax',
    path: '/'
  });
}

export function setAuthCookies(
  reply: FastifyReply,
  accessToken: string,
  refreshToken?: string
) {
  const isProd = env.NODE_ENV === 'production';

  reply.setCookie(SECURITY_CONFIG.SESSION_COOKIE_NAME, accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: SECURITY_CONFIG.SESSION_DURATION_SECONDS
  });

  if (refreshToken) {
    reply.setCookie(SECURITY_CONFIG.REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: SECURITY_CONFIG.REFRESH_DURATION_SECONDS
    });
  }

  // Rotate CSRF token whenever authentication cookies are issued or rotated (SEC-02)
  setCsrfCookie(reply);
}

export function clearAuthCookies(reply: FastifyReply) {
  const isProd = env.NODE_ENV === 'production';

  reply.clearCookie(SECURITY_CONFIG.SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/'
  });

  reply.clearCookie(SECURITY_CONFIG.REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/'
  });

  clearCsrfCookie(reply);
}

export function extractAuthTokens(req: FastifyRequest): {
  accessToken?: string;
  refreshToken?: string;
} {
  let accessToken: string | undefined;

  // 1. Authorization: Bearer <token> takes precedence for API clients
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) accessToken = token;
  }

  // 2. HttpOnly cookies for web clients
  if (!accessToken) {
    accessToken = req.cookies?.[SECURITY_CONFIG.SESSION_COOKIE_NAME];
  }

  const refreshToken = req.cookies?.[SECURITY_CONFIG.REFRESH_COOKIE_NAME];
  return { accessToken, refreshToken };
}

/**
 * Strictly requires a valid authenticated Supabase session.
 * Automatically rotates HttpOnly cookies when the access token is refreshed.
 */
export async function requireAuth(req: FastifyRequest, reply: FastifyReply): Promise<SafeUser | undefined> {
  const { accessToken, refreshToken } = extractAuthTokens(req);

  try {
    const session = await AuthService.authenticateSession(accessToken, refreshToken);

    if (session.didRefresh) {
      setAuthCookies(reply, session.accessToken, session.refreshToken);
    }

    req.authUser = session.user;
    req.authAccessToken = session.accessToken;
    req.authRefreshToken = session.refreshToken;
    return session.user;
  } catch (err: any) {
    if (err instanceof AuthError) {
      if (err.statusCode === 401 || err.code === 'ACCOUNT_SUSPENDED') {
        clearAuthCookies(reply);
      }
      reply.status(err.statusCode).send({
        error: err.code,
        message: err.message
      });
      return undefined;
    }

    reply.status(401).send({
      error: 'UNAUTHORIZED',
      message: 'Authentication required.'
    });
    return undefined;
  }
}

/**
 * Optionally resolves an authenticated Supabase user without failing unauthenticated requests.
 */
export async function optionalAuth(req: FastifyRequest, reply: FastifyReply): Promise<SafeUser | null> {
  const { accessToken, refreshToken } = extractAuthTokens(req);
  if (!accessToken && !refreshToken) return null;

  try {
    const session = await AuthService.authenticateSession(accessToken, refreshToken);
    if (session.didRefresh) {
      setAuthCookies(reply, session.accessToken, session.refreshToken);
    }
    req.authUser = session.user;
    req.authAccessToken = session.accessToken;
    req.authRefreshToken = session.refreshToken;
    return session.user;
  } catch {
    return null;
  }
}

/**
 * Strictly enforces Role-Based Access Control (RBAC).
 */
export function requireRole(allowedRoles: UserRole[]) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    const user = req.authUser || (await requireAuth(req, reply));
    if (!user) return; // reply already sent by requireAuth

    if (!allowedRoles.includes(user.role)) {
      return reply.status(403).send({
        error: 'FORBIDDEN',
        message: 'Access denied. You do not have permission to perform this action.'
      });
    }
  };
}

export const STUDIO_STAFF_ROLES: UserRole[] = [
  UserRole.OWNER,
  UserRole.ADMIN,
  UserRole.EDITOR,
  UserRole.MODERATOR
];

export const CONTENT_MANAGER_ROLES: UserRole[] = [
  UserRole.OWNER,
  UserRole.ADMIN,
  UserRole.EDITOR
];

export const ADMIN_ONLY_ROLES: UserRole[] = [
  UserRole.OWNER,
  UserRole.ADMIN
];

export const OWNER_ONLY_ROLES: UserRole[] = [
  UserRole.OWNER
];

/**
 * Strict Admin Portal Email Allowlist.
 * Only explicitly allowlisted administrator email(s) may log into or access
 * /api/v1/admin/* and /api/v1/studio/* endpoints.
 */
export function getAllowedAdminEmails(): Set<string> {
  const raw = env.ADMIN_ALLOWED_EMAILS || 'vivekrautela03@gmail.com';
  return new Set(
    raw
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  );
}

export function isAllowedAdminEmail(email?: string | null): boolean {
  if (!email || typeof email !== 'string') return false;
  return getAllowedAdminEmails().has(email.trim().toLowerCase());
}

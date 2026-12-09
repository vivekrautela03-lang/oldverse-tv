import crypto from 'node:crypto';
import { UserStatus, UserRole } from '@prisma/client';
import { User as SupabaseAuthUser } from '@supabase/supabase-js';
import { env } from '../config/env.js';
import { SECURITY_CONFIG } from '../config/security.js';
import { SafeUser } from '../db/repository.js';
import { CryptoService } from './crypto.service.js';
import { EmailService } from './email.service.js';
import { RateLimiterService } from './rate-limiter.service.js';
import { SupabaseService } from './supabase.service.js';
import {
  RegisterInput,
  LoginInput,
  VerifyEmailInput,
  ResendVerificationInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  UpdateProfileInput
} from '../schemas/auth.schemas.js';

export class AuthError extends Error {
  constructor(
    message: string,
    public statusCode: number = 400,
    public code: string = 'AUTH_ERROR',
    public retryAfterSeconds?: number
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export interface AuthenticatedSessionResult {
  user: SafeUser;
  accessToken: string;
  refreshToken?: string;
  didRefresh: boolean;
}

function assertSupabaseReady() {
  const adminClient = SupabaseService.getAdminClient();
  const publicClient = SupabaseService.createPublicClient();
  if (!adminClient || !publicClient) {
    throw new AuthError(
      'Supabase Authentication is not configured on the server. Please set SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY.',
      503,
      'SUPABASE_NOT_CONFIGURED'
    );
  }
  return { adminClient, publicClient };
}

function mapSupabaseAuthError(err: any, fallbackMessage: string, fallbackStatus = 400, fallbackCode = 'AUTH_ERROR'): AuthError {
  const rawMsg = String(err?.message || '');
  const lower = rawMsg.toLowerCase();

  if (err?.status === 429 || lower.includes('rate limit') || lower.includes('too many requests') || lower.includes('for security purposes')) {
    return new AuthError(
      'Too many authentication emails or attempts. Please wait a minute and try again.',
      429,
      'RATE_LIMIT_EXCEEDED'
    );
  }

  if (lower.includes('email not confirmed')) {
    return new AuthError(
      'Please verify your email address before signing in. Check your inbox (and spam folder) for the confirmation email.',
      403,
      'EMAIL_NOT_VERIFIED'
    );
  }

  if (lower.includes('user is banned') || lower.includes('banned')) {
    return new AuthError(
      'This account has been suspended. Please contact support.',
      403,
      'ACCOUNT_SUSPENDED'
    );
  }

  if (lower.includes('invalid login credentials')) {
    return new AuthError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  if (lower.includes('already registered') || lower.includes('already exists') || lower.includes('user already registered')) {
    return new AuthError('An account with this email address already exists.', 409, 'EMAIL_UNAVAILABLE');
  }

  if (lower.includes('expired') || lower.includes('otp_expired')) {
    return new AuthError('This verification or reset link has expired. Please request a new one.', 400, 'TOKEN_EXPIRED');
  }

  if (lower.includes('invalid') && (lower.includes('token') || lower.includes('otp') || lower.includes('code'))) {
    return new AuthError('Invalid or already-used verification link.', 400, 'INVALID_TOKEN');
  }

  return new AuthError(rawMsg || fallbackMessage, fallbackStatus, fallbackCode);
}

export class AuthService {
  /**
   * Generate a cryptographically secure 6-digit OTP, store its SHA-256 hash in
   * public.email_verification_tokens (15-min expiry), and invalidate older unused codes.
   */
  private static async issueSixDigitOtp(userId: string, normalizedEmail: string): Promise<string> {
    const adminClient = SupabaseService.getAdminClient();
    const otp = crypto.randomInt(100000, 1000000).toString();

    if (adminClient) {
      const nowIso = new Date().toISOString();
      const expiresIso = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      const tokenHash = CryptoService.hashToken(`otp:${normalizedEmail}:${otp}`);

      await adminClient
        .from('email_verification_tokens')
        .update({ usedAt: nowIso })
        .eq('userId', userId)
        .is('usedAt', null);

      const { error: insertErr } = await adminClient.from('email_verification_tokens').insert({
        id: crypto.randomUUID(),
        userId,
        tokenHash,
        expiresAt: expiresIso,
        createdAt: nowIso
      });

      if (insertErr) {
        console.error('[AuthService] Failed to store 6-digit OTP token:', insertErr.message);
      }
    }

    return otp;
  }

  /**
   * Atomically verify and consume a single-use 6-digit OTP from public.email_verification_tokens.
   * Uses a conditional UPDATE ... WHERE usedAt IS NULL AND expiresAt > now RETURNING ...
   * to prevent TOCTOU replay races under concurrent requests.
   */
  private static async consumeSixDigitOtp(normalizedEmail: string, otp: string): Promise<string | null> {
    const adminClient = SupabaseService.getAdminClient();
    if (!adminClient || !/^\d{6}$/.test(otp)) return null;

    const tokenHash = CryptoService.hashToken(`otp:${normalizedEmail}:${otp}`);
    const nowIso = new Date().toISOString();

    const { data, error } = await adminClient
      .from('email_verification_tokens')
      .update({ usedAt: nowIso })
      .eq('tokenHash', tokenHash)
      .is('usedAt', null)
      .gt('expiresAt', nowIso)
      .select('id, userId')
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return data.userId;
  }

  /**
   * Register a real user account in Supabase Auth + public.users and deliver a real 6-digit OTP email.
   * - If Custom SMTP is configured in backend/.env, uses Supabase admin.generateLink({ type: 'signup' })
   *   and sends the real Supabase 8-digit OTP & link via Nodemailer (bypassing Supabase's restricted default mailer).
   * - Otherwise uses Supabase's native signUp() mailer, and in development gracefully falls back to
   *   admin.generateLink() if Supabase's default mailer returns HTTP 500 ("Error sending confirmation email")
   *   so the real user account is still created in Supabase and verifiable with the real Supabase OTP.
   */
  static async register(input: RegisterInput, clientIp: string) {
    const ipLimit = await RateLimiterService.checkRateLimitDistributed(
      `register:ip:${clientIp}`,
      SECURITY_CONFIG.RATE_LIMITS.REGISTER_PER_IP.max,
      SECURITY_CONFIG.RATE_LIMITS.REGISTER_PER_IP.windowMs
    );
    if (!ipLimit.allowed) {
      throw new AuthError(
        `Too many registration attempts. Please try again in ${ipLimit.retryAfterSeconds} seconds.`,
        429,
        'RATE_LIMIT_EXCEEDED',
        ipLimit.retryAfterSeconds
      );
    }

    const { adminClient, publicClient } = assertSupabaseReady();
    const normalizedEmail = CryptoService.normalizeEmail(input.email);
    const trimmedName = input.fullName.trim();
    const emailRedirectTo = `${env.WEB_ORIGIN.replace(/\/$/, '')}/verify-email`;

    let createdAuthUser: SupabaseAuthUser | null = null;
    let rawSessionToken: string | undefined;
    let refreshToken: string | undefined;
    let emailSent = false;
    let emailProvider = 'supabase-auth';
    let emailDeliveryWarning: string | undefined;
    let otpLength = 6;

    const provisionViaAdminLink = async (fallbackReason?: string) => {
      let linkData: any = null;
      let linkErr: any = null;

      const signupRes = await adminClient.auth.admin.generateLink({
        type: 'signup',
        email: normalizedEmail,
        password: input.password,
        options: {
          redirectTo: emailRedirectTo,
          data: {
            full_name: trimmedName,
            fullName: trimmedName
          }
        }
      });
      linkData = signupRes.data;
      linkErr = signupRes.error;

      // If the email already exists in Supabase Auth but is STILL UNVERIFIED,
      // update their password & name and issue a fresh real OTP instead of blocking signup.
      if (linkErr && String(linkErr.message || '').toLowerCase().includes('already')) {
        const publicRow = await SupabaseService.getPublicUserRow('', normalizedEmail);
        let existingAuthUser: SupabaseAuthUser | null = null;

        if (publicRow?.id) {
          const { data: byId } = await adminClient.auth.admin.getUserById(publicRow.id);
          existingAuthUser = byId?.user || null;
        }
        if (!existingAuthUser) {
          const { data: pageData } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 200 });
          existingAuthUser =
            (pageData?.users || []).find((u) => (u.email || '').toLowerCase() === normalizedEmail) || null;
        }

        if (existingAuthUser && !existingAuthUser.email_confirmed_at) {
          await adminClient.auth.admin.updateUserById(existingAuthUser.id, {
            password: input.password,
            user_metadata: {
              ...(existingAuthUser.user_metadata || {}),
              full_name: trimmedName,
              fullName: trimmedName
            }
          });

          const magicRes = await adminClient.auth.admin.generateLink({
            type: 'magiclink',
            email: normalizedEmail,
            options: { redirectTo: emailRedirectTo }
          });
          linkData = magicRes.data;
          linkErr = magicRes.error;
        }
      }

      if (linkErr || !linkData?.user) {
        throw mapSupabaseAuthError(
          linkErr,
          'Could not create user account in Supabase Auth.',
          linkErr?.message?.toLowerCase().includes('already') ? 409 : 400
        );
      }

      const authUser: SupabaseAuthUser = linkData.user;
      createdAuthUser = authUser;
      const actionLink = linkData.properties?.action_link;

      // Ensure public.users row exists before storing the hashed 6-digit OTP token
      await SupabaseService.syncProfileToPublicUsers(authUser, {
        fullName: trimmedName,
        role: UserRole.USER,
        status: UserStatus.PENDING_VERIFICATION
      });

      const realOtp = await this.issueSixDigitOtp(authUser.id, normalizedEmail);
      otpLength = 6;

      if (EmailService.isSmtpConfigured()) {
        const sendResult = await EmailService.sendSupabaseOtpEmail({
          to: normalizedEmail,
          fullName: trimmedName,
          otp: realOtp,
          actionLink
        });
        if (!sendResult.sent) {
          throw new AuthError(
            `Account created, but email delivery failed: ${sendResult.error || 'Check Brevo/SMTP credentials.'}`,
            502,
            'EMAIL_DELIVERY_FAILED'
          );
        }
        emailSent = true;
        emailProvider = sendResult.provider === 'brevo' ? 'brevo-api' : 'custom-smtp';
      } else {
        emailSent = false;
        emailProvider = 'supabase-dev-fallback';
        emailDeliveryWarning =
          fallbackReason ||
          'Supabase built-in mailer could not deliver to this email. Add SMTP_HOST, SMTP_USER, and SMTP_PASSWORD in backend/.env (or configure Custom SMTP in Supabase Dashboard) to deliver real emails to external inboxes. In local dev, the real Supabase OTP was printed in the backend terminal.';

        if (env.NODE_ENV !== 'production' && env.ENABLE_DEV_EMAIL_ADAPTER) {
          console.log('\n======================================================');
          console.log('[SUPABASE REAL-TIME OTP — CUSTOM SMTP NOT CONFIGURED]');
          console.log(`Email: ${normalizedEmail}`);
          console.log(`Real Supabase OTP: ${realOtp}`);
          if (actionLink) console.log(`Confirmation Link: ${actionLink}`);
          console.log('Tip: Set SMTP_HOST, SMTP_USER, SMTP_PASSWORD in backend/.env to deliver to real inboxes.');
          console.log('======================================================\n');
        }
      }
    };

    if (EmailService.isSmtpConfigured()) {
      // Custom SMTP configured in backend/.env — create real Supabase user & send real OTP via Nodemailer
      await provisionViaAdminLink();
    } else {
      // Try Supabase's native mailer first
      const { data, error } = await publicClient.auth.signUp({
        email: normalizedEmail,
        password: input.password,
        options: {
          emailRedirectTo,
          data: {
            full_name: trimmedName,
            fullName: trimmedName
          }
        }
      });

      const isSupabaseMailerError =
        Boolean(error) &&
        (String(error?.message || '').toLowerCase().includes('error sending confirmation email') ||
          String(error?.message || '').toLowerCase().includes('error sending confirmation mail') ||
          (error as any)?.status === 500);

      if (isSupabaseMailerError) {
        if (env.NODE_ENV === 'production') {
          throw new AuthError(
            'Supabase email delivery failed. Please configure Custom SMTP in Supabase Dashboard or backend/.env.',
            502,
            'EMAIL_DELIVERY_FAILED'
          );
        }
        console.warn('[AuthService] Supabase default mailer returned 500 — falling back to Supabase Admin generateLink in development.');
        await provisionViaAdminLink(
          'Your account was created in Supabase, but Supabase’s built-in email sender returned an error (external emails require Custom SMTP). Configure Custom SMTP in backend/.env or Supabase Dashboard for real inbox delivery; for local testing, your real Supabase OTP is printed in the backend terminal.'
        );
      } else if (error) {
        throw mapSupabaseAuthError(error, 'Registration failed. Please check your details and try again.');
      } else {
        if (!data?.user) {
          throw new AuthError('Could not create user account in Supabase Auth.', 500, 'REGISTRATION_FAILED');
        }

        // Supabase returns identities: [] when the email is already registered and confirmed
        if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          throw new AuthError(
            'An account with this email address already exists. Please sign in or reset your password.',
            409,
            'EMAIL_UNAVAILABLE'
          );
        }

        createdAuthUser = data.user;
        emailSent = !Boolean(data.user.email_confirmed_at);
        emailProvider = 'supabase-auth';
        if (data.user.email_confirmed_at && data.session?.access_token) {
          rawSessionToken = data.session.access_token;
          refreshToken = data.session.refresh_token;
        }
      }
    }

    if (!createdAuthUser) {
      throw new AuthError('Could not create user account in Supabase Auth.', 500, 'REGISTRATION_FAILED');
    }

    const isConfirmed = Boolean(createdAuthUser.email_confirmed_at);
    const initialStatus = isConfirmed ? UserStatus.ACTIVE : UserStatus.PENDING_VERIFICATION;

    // Set server-authoritative role & status in app_metadata (user cannot modify app_metadata)
    const updatedAuthUser =
      (await SupabaseService.setAuthAppMetadata(createdAuthUser.id, {
        role: UserRole.USER,
        status: initialStatus
      })) || createdAuthUser;

    // Mirror user profile into Supabase Postgres public.users table immediately
    const safeUser = await SupabaseService.syncProfileToPublicUsers(updatedAuthUser, {
      fullName: trimmedName,
      role: UserRole.USER,
      status: initialStatus
    });

    return {
      user: safeUser,
      accountCreatedInDatabase: true,
      emailSent,
      emailProvider,
      emailDeliveryWarning,
      requiresEmailVerification: !isConfirmed,
      otpLength,
      rawSessionToken,
      refreshToken
    };
  }

  /**
   * Resend real Supabase verification email + OTP strictly for UNVERIFIED accounts only.
   * SEC-05A: Never issues an OTP or magiclink for an already-verified account (prevents ATO),
   * and returns a generic response to prevent account enumeration.
   */
  static async resendVerification(input: ResendVerificationInput, clientIp: string) {
    const normalizedEmail = CryptoService.normalizeEmail(input.email);

    const ipLimit = await RateLimiterService.checkRateLimitDistributed(
      `resend_verify:ip:${clientIp}`,
      SECURITY_CONFIG.RATE_LIMITS.RESEND_VERIFY_PER_IP.max,
      SECURITY_CONFIG.RATE_LIMITS.RESEND_VERIFY_PER_IP.windowMs
    );
    if (!ipLimit.allowed) {
      throw new AuthError(
        `Too many resend requests. Please wait ${ipLimit.retryAfterSeconds} seconds.`,
        429,
        'RATE_LIMIT_EXCEEDED',
        ipLimit.retryAfterSeconds
      );
    }

    const accountLimit = await RateLimiterService.checkRateLimitDistributed(
      `resend_verify:account:${normalizedEmail}`,
      SECURITY_CONFIG.RATE_LIMITS.RESEND_VERIFY_PER_ACCOUNT.max,
      SECURITY_CONFIG.RATE_LIMITS.RESEND_VERIFY_PER_ACCOUNT.windowMs
    );
    if (!accountLimit.allowed) {
      throw new AuthError(
        `Too many verification emails requested for this address. Please wait ${accountLimit.retryAfterSeconds} seconds.`,
        429,
        'RATE_LIMIT_EXCEEDED',
        accountLimit.retryAfterSeconds
      );
    }

    const { adminClient, publicClient } = assertSupabaseReady();
    const emailRedirectTo = `${env.WEB_ORIGIN.replace(/\/$/, '')}/verify-email`;

    const genericSuccess = {
      success: true,
      emailSent: true,
      message: 'If an unverified account exists for this email address, a new verification code has been sent.'
    };

    // Guard: check if the account exists and is actually unverified BEFORE issuing any OTP
    const publicRow = await SupabaseService.getPublicUserRow('', normalizedEmail);
    let targetAuthUser: SupabaseAuthUser | null = null;
    if (publicRow?.id) {
      const { data: byId } = await adminClient.auth.admin.getUserById(publicRow.id);
      targetAuthUser = byId?.user || null;
    }
    if (!targetAuthUser) {
      const { data: pageData } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 200 });
      targetAuthUser =
        (pageData?.users || []).find((u) => (u.email || '').toLowerCase() === normalizedEmail) || null;
    }

    if (!targetAuthUser || Boolean(targetAuthUser.email_confirmed_at)) {
      return genericSuccess;
    }

    const resendViaAdminLink = async () => {
      const { data: linkData, error: linkErr } = await adminClient.auth.admin.generateLink({
        type: 'magiclink',
        email: normalizedEmail,
        options: { redirectTo: emailRedirectTo }
      });

      if (linkErr || !linkData?.user) {
        return genericSuccess;
      }

      const actionLink = linkData.properties?.action_link;
      const fullName =
        (linkData.user.user_metadata?.full_name as string) ||
        (linkData.user.user_metadata?.fullName as string) ||
        normalizedEmail.split('@')[0];

      await SupabaseService.syncProfileToPublicUsers(linkData.user, { fullName });
      const realOtp = await this.issueSixDigitOtp(linkData.user.id, normalizedEmail);

      if (EmailService.isSmtpConfigured()) {
        const smtpResult = await EmailService.sendSupabaseOtpEmail({
          to: normalizedEmail,
          fullName,
          otp: realOtp,
          actionLink
        });
        if (!smtpResult.sent) {
          throw new AuthError(
            'Failed to send verification email. Please try again later.',
            502,
            'EMAIL_DELIVERY_FAILED'
          );
        }
        return genericSuccess;
      }

      if (env.NODE_ENV !== 'production' && env.ENABLE_DEV_EMAIL_ADAPTER) {
        console.log('\n======================================================');
        console.log('[SUPABASE REAL-TIME RESEND OTP — CUSTOM SMTP NOT CONFIGURED]');
        console.log(`Email: ${normalizedEmail}`);
        console.log(`Real Supabase OTP: ${realOtp}`);
        if (actionLink) console.log(`Confirmation Link: ${actionLink}`);
        console.log('======================================================\n');
      }

      return {
        success: true,
        emailSent: false,
        emailDeliveryWarning:
          'New real Supabase OTP generated, but Custom SMTP is not configured yet.',
        message: 'A new verification code was generated.'
      };
    };

    if (EmailService.isSmtpConfigured()) {
      return resendViaAdminLink();
    }

    const { error } = await publicClient.auth.resend({
      type: 'signup',
      email: normalizedEmail,
      options: {
        emailRedirectTo
      }
    });

    const isSupabaseMailerError =
      Boolean(error) &&
      (String(error?.message || '').toLowerCase().includes('error sending') ||
        (error as any)?.status === 500);

    if (isSupabaseMailerError && env.NODE_ENV !== 'production') {
      return resendViaAdminLink();
    }

    if (error) {
      throw mapSupabaseAuthError(error, 'Could not resend verification email right now.');
    }

    return genericSuccess;
  }

  /**
   * Authenticate with real Supabase Auth email + password credentials.
   * Supports stricter rate-limit bucket for admin/studio login portal.
   */
  static async login(input: LoginInput, clientIp: string, options?: { isAdminPortal?: boolean }) {
    const normalizedEmail = CryptoService.normalizeEmail(input.email);
    const isAdminPortal = Boolean(options?.isAdminPortal);
    const ipPrefix = isAdminPortal ? 'admin_login:ip:' : 'login:ip:';
    const acctPrefix = isAdminPortal ? 'admin_login:account:' : 'login:account:';
    const ipRule = isAdminPortal ? SECURITY_CONFIG.RATE_LIMITS.ADMIN_LOGIN_PER_IP : SECURITY_CONFIG.RATE_LIMITS.LOGIN_PER_IP;
    const acctRule = isAdminPortal ? SECURITY_CONFIG.RATE_LIMITS.ADMIN_LOGIN_PER_ACCOUNT : SECURITY_CONFIG.RATE_LIMITS.LOGIN_PER_ACCOUNT;

    const ipLimit = await RateLimiterService.checkRateLimitDistributed(
      `${ipPrefix}${clientIp}`,
      ipRule.max,
      ipRule.windowMs
    );
    if (!ipLimit.allowed) {
      throw new AuthError(
        `Too many login attempts. Please try again in ${ipLimit.retryAfterSeconds} seconds.`,
        429,
        'RATE_LIMIT_EXCEEDED',
        ipLimit.retryAfterSeconds
      );
    }

    const accountLimit = await RateLimiterService.checkRateLimitDistributed(
      `${acctPrefix}${normalizedEmail}`,
      acctRule.max,
      acctRule.windowMs
    );
    if (!accountLimit.allowed) {
      throw new AuthError(
        `Too many failed attempts for this account. Please try again in ${accountLimit.retryAfterSeconds} seconds.`,
        429,
        'ACCOUNT_LOCKED_TEMPORARILY',
        accountLimit.retryAfterSeconds
      );
    }

    const { adminClient, publicClient } = assertSupabaseReady();

    const { data, error } = await publicClient.auth.signInWithPassword({
      email: normalizedEmail,
      password: input.password
    });

    if (error || !data?.user || !data?.session) {
      throw mapSupabaseAuthError(error, 'Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    // Sync profile & read authoritative role/status
    const safeUser = await SupabaseService.syncProfileToPublicUsers(data.user);

    if (safeUser.status === UserStatus.SUSPENDED) {
      await adminClient.auth.admin.signOut(data.session.access_token, 'local').catch(() => {});
      throw new AuthError('This account is suspended. Please contact support.', 403, 'ACCOUNT_SUSPENDED');
    }

    if (env.REQUIRE_EMAIL_VERIFICATION && !safeUser.emailVerified) {
      await adminClient.auth.admin.signOut(data.session.access_token, 'local').catch(() => {});
      throw new AuthError(
        'Please verify your email address before signing in. Check your inbox for the verification link.',
        403,
        'EMAIL_NOT_VERIFIED'
      );
    }

    // Ensure app_metadata has synced authoritative role if it was missing
    if (!data.user.app_metadata?.role || data.user.app_metadata?.status !== safeUser.status) {
      await SupabaseService.setAuthAppMetadata(data.user.id, {
        role: safeUser.role,
        status: safeUser.status
      }).catch(() => {});
    }

    RateLimiterService.reset(`${acctPrefix}${normalizedEmail}`);

    const expiresAt = data.session.expires_at
      ? new Date(data.session.expires_at * 1000)
      : new Date(Date.now() + SECURITY_CONFIG.SESSION_DURATION_SECONDS * 1000);

    return {
      rawSessionToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      user: safeUser,
      expiresAt
    };
  }

  /**
   * Validate a Supabase JWT access token (with automatic refresh token rotation if expired).
   */
  static async authenticateSession(
    accessToken?: string,
    refreshToken?: string
  ): Promise<AuthenticatedSessionResult> {
    if (!accessToken && !refreshToken) {
      throw new AuthError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const { adminClient, publicClient } = assertSupabaseReady();

    let supabaseUser: SupabaseAuthUser | null = null;
    let activeAccessToken = accessToken || '';
    let activeRefreshToken = refreshToken;
    let didRefresh = false;

    // 1. Try verifying the access token directly with Supabase GoTrue
    if (accessToken) {
      const { data, error } = await adminClient.auth.getUser(accessToken);
      if (!error && data?.user) {
        supabaseUser = data.user;
      }
    }

    // 2. If access token expired/missing and refresh token is available, rotate session via Supabase
    if (!supabaseUser && refreshToken) {
      const { data, error } = await publicClient.auth.refreshSession({
        refresh_token: refreshToken
      });
      if (!error && data?.user && data?.session?.access_token) {
        supabaseUser = data.user;
        activeAccessToken = data.session.access_token;
        activeRefreshToken = data.session.refresh_token || refreshToken;
        didRefresh = true;
      }
    }

    if (!supabaseUser || !activeAccessToken) {
      throw new AuthError('Invalid or expired session. Please sign in again.', 401, 'SESSION_EXPIRED');
    }

    // 3. Enforce instant global session revocation (via app_metadata.sessionRevokedAt)
    const revokedAt = Number(supabaseUser.app_metadata?.sessionRevokedAt || 0);
    if (revokedAt > 0) {
      const issuedAtMs = SupabaseService.getJwtIssuedAtMs(activeAccessToken);
      if (issuedAtMs && issuedAtMs < revokedAt - 2000) {
        throw new AuthError('Session has been revoked. Please sign in again.', 401, 'SESSION_EXPIRED');
      }
    }

    const publicRow = await SupabaseService.getPublicUserRow(supabaseUser.id, supabaseUser.email);
    const safeUser = SupabaseService.toSafeUser(supabaseUser, publicRow);

    if (safeUser.status === UserStatus.SUSPENDED) {
      await adminClient.auth.admin.signOut(activeAccessToken, 'local').catch(() => {});
      throw new AuthError('Account is suspended. Please contact support.', 403, 'ACCOUNT_SUSPENDED');
    }

    if (env.REQUIRE_EMAIL_VERIFICATION && !safeUser.emailVerified) {
      throw new AuthError('Please verify your email address before continuing.', 403, 'EMAIL_NOT_VERIFIED');
    }

    return {
      user: safeUser,
      accessToken: activeAccessToken,
      refreshToken: activeRefreshToken,
      didRefresh
    };
  }

  /**
   * Convenience helper returning just SafeUser.
   */
  static async getCurrentUser(accessToken?: string, refreshToken?: string): Promise<SafeUser> {
    const result = await this.authenticateSession(accessToken, refreshToken);
    return result.user;
  }

  /**
   * Complete email verification from real Supabase confirmation links (hash tokens, token_hash, PKCE code, or OTP).
   * SEC-05A: Strictly rate-limited per IP and per account email, atomic single-use OTP consumption,
   * and never grants passwordless auto-login to already-verified accounts.
   */
  static async verifyEmail(input: VerifyEmailInput, clientIp: string = '127.0.0.1') {
    const ipLimit = await RateLimiterService.checkRateLimitDistributed(
      `verify_otp:ip:${clientIp}`,
      SECURITY_CONFIG.RATE_LIMITS.VERIFY_OTP_PER_IP.max,
      SECURITY_CONFIG.RATE_LIMITS.VERIFY_OTP_PER_IP.windowMs
    );
    if (!ipLimit.allowed) {
      throw new AuthError(
        `Too many verification attempts. Please wait ${ipLimit.retryAfterSeconds} seconds and try again.`,
        429,
        'RATE_LIMIT_EXCEEDED',
        ipLimit.retryAfterSeconds
      );
    }

    const normalizedInputEmail = input.email ? CryptoService.normalizeEmail(input.email) : undefined;
    if (normalizedInputEmail) {
      const acctLimit = await RateLimiterService.checkRateLimitDistributed(
        `verify_otp:account:${normalizedInputEmail}`,
        SECURITY_CONFIG.RATE_LIMITS.VERIFY_OTP_PER_ACCOUNT.max,
        SECURITY_CONFIG.RATE_LIMITS.VERIFY_OTP_PER_ACCOUNT.windowMs
      );
      if (!acctLimit.allowed) {
        throw new AuthError(
          `Too many invalid verification attempts for this account. Please wait ${acctLimit.retryAfterSeconds} seconds or request a new code.`,
          429,
          'OTP_ATTEMPTS_EXCEEDED',
          acctLimit.retryAfterSeconds
        );
      }
    }

    const { adminClient, publicClient } = assertSupabaseReady();

    let supabaseUser: SupabaseAuthUser | null = null;
    let accessToken: string | undefined = input.accessToken;
    let refreshToken: string | undefined = input.refreshToken;

    if (input.accessToken) {
      const { data, error } = await adminClient.auth.getUser(input.accessToken);
      if (error || !data?.user) {
        throw mapSupabaseAuthError(error, 'Invalid or expired verification link.');
      }
      supabaseUser = data.user;
    } else if (input.tokenHash) {
      const otpType = (input.type || 'signup') as 'signup' | 'email' | 'magiclink' | 'invite' | 'email_change' | 'recovery';
      const { data, error } = await publicClient.auth.verifyOtp({
        token_hash: input.tokenHash,
        type: otpType
      });
      if (error || !data?.user) {
        throw mapSupabaseAuthError(error, 'Invalid or expired verification link.');
      }
      supabaseUser = data.user;
      accessToken = data.session?.access_token;
      refreshToken = data.session?.refresh_token;
    } else if (input.code) {
      const { data, error } = await publicClient.auth.exchangeCodeForSession(input.code);
      if (error || !data?.user) {
        throw mapSupabaseAuthError(error, 'Invalid or expired verification code.');
      }
      supabaseUser = data.user;
      accessToken = data.session?.access_token;
      refreshToken = data.session?.refresh_token;
    } else if (input.email && input.token) {
      const normalizedEmail = CryptoService.normalizeEmail(input.email);
      const cleanToken = input.token.replace(/\s+/g, '');

      // 1. Check our cryptographically hashed single-use 6-digit OTP in public.email_verification_tokens first
      const matchedUserId = await this.consumeSixDigitOtp(normalizedEmail, cleanToken);
      if (matchedUserId) {
        const { data: existingBeforeConfirm } = await adminClient.auth.admin.getUserById(matchedUserId);
        const wasAlreadyConfirmed = Boolean(existingBeforeConfirm?.user?.email_confirmed_at);

        const { data: confirmedData, error: confirmErr } = await adminClient.auth.admin.updateUserById(
          matchedUserId,
          { email_confirm: true }
        );
        if (confirmErr || !confirmedData?.user) {
          throw mapSupabaseAuthError(confirmErr, 'Failed to confirm account email. Please try again.');
        }
        supabaseUser = confirmedData.user;

        // Only issue auto-login session when transitioning an unverified signup account to verified
        if (!wasAlreadyConfirmed) {
          const { data: sessionLink } = await adminClient.auth.admin.generateLink({
            type: 'magiclink',
            email: normalizedEmail
          });
          const hashedToken = sessionLink?.properties?.hashed_token;
          if (hashedToken) {
            const { data: sessionRes } = await publicClient.auth.verifyOtp({
              token_hash: hashedToken,
              type: 'magiclink'
            });
            accessToken = sessionRes?.session?.access_token;
            refreshToken = sessionRes?.session?.refresh_token;
          }
        }
      } else {
        // 2. Fallback: verify native Supabase OTP types ('signup', 'email', 'magiclink')
        const otpTypes: Array<'signup' | 'email' | 'magiclink'> =
          input.type === 'email'
            ? ['email', 'signup', 'magiclink']
            : input.type === 'magiclink'
            ? ['magiclink', 'email', 'signup']
            : ['signup', 'email', 'magiclink'];

        let otpResult: { data: any; error: any } = { data: null, error: null };
        for (const otpType of otpTypes) {
          otpResult = await publicClient.auth.verifyOtp({
            email: normalizedEmail,
            token: cleanToken,
            type: otpType
          });
          if (!otpResult.error && otpResult.data?.user) {
            break;
          }
        }

        if (otpResult.error || !otpResult.data?.user) {
          throw mapSupabaseAuthError(
            otpResult.error,
            'Invalid or expired OTP code. Please check your email or request a new code.'
          );
        }
        supabaseUser = otpResult.data.user;
        accessToken = otpResult.data.session?.access_token;
        refreshToken = otpResult.data.session?.refresh_token;
      }
    } else if (input.token) {
      const { data, error } = await publicClient.auth.verifyOtp({
        token_hash: input.token,
        type: (input.type || 'signup') as 'signup' | 'email'
      });
      if (error || !data?.user) {
        throw mapSupabaseAuthError(error, 'Invalid or expired verification token.');
      }
      supabaseUser = data.user;
      accessToken = data.session?.access_token;
      refreshToken = data.session?.refresh_token;
    }

    if (!supabaseUser) {
      throw new AuthError('Invalid or missing verification credentials.', 400, 'INVALID_TOKEN');
    }

    if (!supabaseUser.email_confirmed_at) {
      throw new AuthError('Email address is not yet confirmed.', 400, 'EMAIL_NOT_VERIFIED');
    }

    // Activate account in app_metadata and public.users
    const updatedAuthUser =
      (await SupabaseService.setAuthAppMetadata(supabaseUser.id, {
        status: UserStatus.ACTIVE
      })) || supabaseUser;

    const safeUser = await SupabaseService.syncProfileToPublicUsers(updatedAuthUser, {
      status: UserStatus.ACTIVE
    });

    if (normalizedInputEmail) {
      RateLimiterService.reset(`verify_otp:account:${normalizedInputEmail}`);
    }

    return {
      success: true,
      user: safeUser,
      accessToken,
      refreshToken
    };
  }

  /**
   * Logout current session in Supabase Auth.
   */
  static async logout(accessToken?: string): Promise<boolean> {
    if (!accessToken) return false;
    const adminClient = SupabaseService.getAdminClient();
    if (!adminClient) return false;

    const { error } = await adminClient.auth.admin.signOut(accessToken, 'local');
    return !error;
  }

  /**
   * Invalidate ALL active sessions across all devices for the authenticated user.
   */
  static async logoutAll(accessToken?: string, userId?: string): Promise<boolean> {
    const adminClient = SupabaseService.getAdminClient();
    if (!adminClient) return false;

    let resolvedUserId = userId;
    if (!resolvedUserId && accessToken) {
      const { data } = await adminClient.auth.getUser(accessToken);
      resolvedUserId = data?.user?.id;
    }

    if (accessToken) {
      await adminClient.auth.admin.signOut(accessToken, 'global').catch(() => {});
    }

    if (resolvedUserId) {
      await SupabaseService.adminRevokeUserSessions(resolvedUserId);
      return true;
    }

    return false;
  }

  /**
   * Send a REAL password reset email via Supabase Auth.
   */
  static async forgotPassword(input: ForgotPasswordInput, clientIp: string) {
    const ipLimit = await RateLimiterService.checkRateLimitDistributed(
      `forgot_pwd:ip:${clientIp}`,
      SECURITY_CONFIG.RATE_LIMITS.FORGOT_PASSWORD_PER_IP.max,
      SECURITY_CONFIG.RATE_LIMITS.FORGOT_PASSWORD_PER_IP.windowMs
    );
    if (!ipLimit.allowed) {
      throw new AuthError(
        `Too many password reset requests. Please try again in ${ipLimit.retryAfterSeconds} seconds.`,
        429,
        'RATE_LIMIT_EXCEEDED',
        ipLimit.retryAfterSeconds
      );
    }

    const { adminClient, publicClient } = assertSupabaseReady();
    const normalizedEmail = CryptoService.normalizeEmail(input.email);
    const redirectTo = `${env.WEB_ORIGIN.replace(/\/$/, '')}/reset-password`;

    if (EmailService.isSmtpConfigured()) {
      const { data: linkData, error: linkErr } = await adminClient.auth.admin.generateLink({
        type: 'recovery',
        email: normalizedEmail,
        options: { redirectTo }
      });

      if (!linkErr && linkData?.properties?.action_link) {
        const fullName =
          (linkData.user?.user_metadata?.full_name as string) ||
          (linkData.user?.user_metadata?.fullName as string) ||
          normalizedEmail.split('@')[0];
        await EmailService.sendSupabaseRecoveryEmail({
          to: normalizedEmail,
          fullName,
          actionLink: linkData.properties.action_link
        });
      }

      return {
        message: 'If an account with that email address exists, a password reset link has been sent to your inbox.'
      };
    }

    const { error } = await publicClient.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo
    });

    if (error) {
      const lower = String(error.message || '').toLowerCase();
      if (error.status === 429 || lower.includes('rate limit') || lower.includes('for security purposes')) {
        throw mapSupabaseAuthError(error, 'Too many reset requests. Please wait a minute.');
      }
      // Avoid enumerating whether an email exists on other errors
      console.warn('[AuthService] forgotPassword warning:', error.message);
    }

    return {
      message: 'If an account with that email address exists, a password reset link has been sent to your inbox.'
    };
  }

  /**
   * Reset password using real Supabase recovery token (accessToken from redirect hash or token_hash)
   * and revoke all active sessions globally.
   */
  static async resetPassword(input: ResetPasswordInput, clientIp: string) {
    const ipLimit = await RateLimiterService.checkRateLimitDistributed(
      `reset_pwd:ip:${clientIp}`,
      SECURITY_CONFIG.RATE_LIMITS.RESET_PASSWORD_PER_IP.max,
      SECURITY_CONFIG.RATE_LIMITS.RESET_PASSWORD_PER_IP.windowMs
    );
    if (!ipLimit.allowed) {
      throw new AuthError(
        `Too many reset attempts. Please try again in ${ipLimit.retryAfterSeconds} seconds.`,
        429,
        'RATE_LIMIT_EXCEEDED',
        ipLimit.retryAfterSeconds
      );
    }

    const { adminClient, publicClient } = assertSupabaseReady();

    let targetUser: SupabaseAuthUser | null = null;
    let recoveryJwt: string | undefined = input.accessToken;

    if (input.accessToken) {
      const { data, error } = await adminClient.auth.getUser(input.accessToken);
      if (error || !data?.user) {
        throw mapSupabaseAuthError(error, 'Invalid or expired password reset link.');
      }
      targetUser = data.user;
    } else if (input.tokenHash || input.token) {
      const tokenHash = input.tokenHash || input.token!;
      const { data, error } = await publicClient.auth.verifyOtp({
        token_hash: tokenHash,
        type: 'recovery'
      });
      if (error || !data?.user) {
        throw mapSupabaseAuthError(error, 'Invalid or expired password reset link.');
      }
      targetUser = data.user;
      recoveryJwt = data.session?.access_token;
    }

    if (!targetUser) {
      throw new AuthError('Invalid or missing password reset token.', 400, 'INVALID_TOKEN');
    }

    const mergedAppMeta = {
      ...(targetUser.app_metadata || {}),
      sessionRevokedAt: Date.now()
    };

    const { error: updateErr } = await adminClient.auth.admin.updateUserById(targetUser.id, {
      password: input.newPassword,
      app_metadata: mergedAppMeta
    });

    if (updateErr) {
      throw mapSupabaseAuthError(updateErr, 'Failed to update password. Please try again.');
    }

    if (recoveryJwt) {
      await adminClient.auth.admin.signOut(recoveryJwt, 'global').catch(() => {});
    }

    return {
      success: true,
      message: 'Your password has been successfully reset and all previous sessions have been revoked. Please sign in with your new password.'
    };
  }

  /**
   * Update authenticated user profile & OTT preferences in Supabase Auth user_metadata & public.users.
   */
  static async updateProfile(userId: string, data: UpdateProfileInput): Promise<SafeUser> {
    const { adminClient } = assertSupabaseReady();

    const { data: existing, error: getErr } = await adminClient.auth.admin.getUserById(userId);
    if (getErr || !existing?.user) {
      throw new AuthError('User not found.', 404, 'USER_NOT_FOUND');
    }

    const existingUser = existing.user;
    const existingMeta = (existingUser.user_metadata || {}) as Record<string, any>;
    const existingPrefs = (existingMeta.oldverse_prefs && typeof existingMeta.oldverse_prefs === 'object'
      ? existingMeta.oldverse_prefs
      : {}) as Record<string, any>;

    let nextFullName: string | undefined;
    if (typeof data.fullName === 'string') {
      const trimmed = data.fullName.trim();
      if (trimmed.length < 2) {
        throw new AuthError('Full name must be at least 2 characters long.', 400, 'INVALID_NAME');
      }
      nextFullName = trimmed;
    }

    const nextPrefs: Record<string, any> = {
      ...existingPrefs,
      ...(data.avatarId !== undefined ? { avatarId: data.avatarId } : {}),
      ...(data.bio !== undefined ? { bio: data.bio } : {}),
      ...(data.handle !== undefined ? { handle: data.handle } : {}),
      ...(data.displayLanguage !== undefined ? { displayLanguage: data.displayLanguage } : {}),
      ...(data.maturityRating !== undefined ? { maturityRating: data.maturityRating } : {}),
      ...(data.kidsMode !== undefined ? { kidsMode: data.kidsMode } : {}),
      ...(data.favoriteGenres !== undefined ? { favoriteGenres: data.favoriteGenres } : {}),
      ...(data.profiles !== undefined ? { profiles: data.profiles } : {}),
      ...(data.activeProfileId !== undefined ? { activeProfileId: data.activeProfileId } : {}),
      ...(data.myListIds !== undefined ? { myListIds: data.myListIds } : {}),
      ...(data.playback !== undefined
        ? { playback: { ...(existingPrefs.playback || {}), ...data.playback } }
        : {}),
      ...(data.notifications !== undefined
        ? { notifications: { ...(existingPrefs.notifications || {}), ...data.notifications } }
        : {})
    };

    const nextUserMeta: Record<string, any> = {
      ...existingMeta,
      oldverse_prefs: nextPrefs
    };

    if (nextFullName) {
      nextUserMeta.full_name = nextFullName;
      nextUserMeta.fullName = nextFullName;
    }

    const { data: updated, error: updateErr } = await adminClient.auth.admin.updateUserById(userId, {
      user_metadata: nextUserMeta
    });

    if (updateErr || !updated?.user) {
      throw mapSupabaseAuthError(updateErr, 'Failed to update profile.');
    }

    return SupabaseService.syncProfileToPublicUsers(
      updated.user,
      nextFullName ? { fullName: nextFullName } : undefined
    );
  }

  /**
   * Change password for an authenticated user after verifying current password against Supabase Auth.
   * SEC-05C: Globally revokes all prior sessions and rotates to a fresh session token.
   */
  static async changePassword(
    user: SafeUser,
    data: { currentPassword: string; newPassword: string },
    currentAccessToken?: string
  ): Promise<{ success: boolean; message: string; accessToken?: string; refreshToken?: string }> {
    const acctLimit = await RateLimiterService.checkRateLimitDistributed(
      `change_pwd:account:${user.id}`,
      SECURITY_CONFIG.RATE_LIMITS.CHANGE_PASSWORD_PER_ACCOUNT.max,
      SECURITY_CONFIG.RATE_LIMITS.CHANGE_PASSWORD_PER_ACCOUNT.windowMs
    );
    if (!acctLimit.allowed) {
      throw new AuthError(
        `Too many password change attempts. Please try again in ${acctLimit.retryAfterSeconds} seconds.`,
        429,
        'RATE_LIMIT_EXCEEDED',
        acctLimit.retryAfterSeconds
      );
    }

    const { adminClient, publicClient } = assertSupabaseReady();

    // 1. Verify current password directly with Supabase Auth
    const { data: verifyData, error: verifyErr } = await publicClient.auth.signInWithPassword({
      email: user.email,
      password: data.currentPassword
    });

    if (verifyErr || !verifyData?.user) {
      throw new AuthError('Current password is incorrect.', 400, 'INVALID_PASSWORD');
    }

    // 2. Update password & stamp sessionRevokedAt in app_metadata to invalidate all prior sessions
    const revokedAt = Date.now();
    const mergedAppMeta = {
      ...(verifyData.user.app_metadata || {}),
      sessionRevokedAt: revokedAt
    };

    const { error: updateErr } = await adminClient.auth.admin.updateUserById(user.id, {
      password: data.newPassword,
      app_metadata: mergedAppMeta
    });

    if (updateErr) {
      throw mapSupabaseAuthError(updateErr, 'Failed to update password.');
    }

    // 3. Sign out prior sessions globally
    if (verifyData.session?.access_token) {
      await adminClient.auth.admin.signOut(verifyData.session.access_token, 'global').catch(() => {});
    }
    if (currentAccessToken) {
      await adminClient.auth.admin.signOut(currentAccessToken, 'global').catch(() => {});
    }

    // 4. Issue a fresh rotated session for the active caller
    const { data: rotated } = await publicClient.auth.signInWithPassword({
      email: user.email,
      password: data.newPassword
    });

    return {
      success: true,
      message: 'Password updated successfully and all other sessions have been signed out.',
      accessToken: rotated?.session?.access_token,
      refreshToken: rotated?.session?.refresh_token
    };
  }
}

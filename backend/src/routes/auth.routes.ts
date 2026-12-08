import { FastifyInstance, FastifyPluginAsync, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { AuthService, AuthError } from '../services/auth.service.js';
import {
  RegisterSchema,
  LoginSchema,
  VerifyEmailSchema,
  VerifyOtpSchema,
  ResendVerificationSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
  UpdateProfileSchema,
  ChangePasswordSchema
} from '../schemas/auth.schemas.js';
import {
  setAuthCookies,
  clearAuthCookies,
  extractAuthTokens,
  requireAuth
} from '../middleware/auth.middleware.js';

function getClientIp(req: FastifyRequest): string {
  if (env.TRUST_PROXY) {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string') {
      const clientIp = forwarded.split(',')[0].trim();
      if (clientIp) return clientIp;
    }
  }
  return req.ip || '127.0.0.1';
}

export const authRoutes: FastifyPluginAsync = async (app: FastifyInstance) => {
  app.setErrorHandler((error, req, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: 'Invalid input data',
        details: error.issues.map((e: any) => ({
          field: e.path.join('.'),
          message: e.message
        }))
      });
    }

    if (error instanceof AuthError) {
      return reply.status(error.statusCode).send({
        error: error.code,
        message: error.message
      });
    }

    req.log.error(error);
    return reply.status(500).send({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected authentication error occurred. Please try again later.'
    });
  });

  /**
   * User Registration (Real Supabase Auth + Real Confirmation Email)
   * POST /api/v1/auth/register
   */
  app.post('/register', async (req, reply) => {
    const input = RegisterSchema.parse(req.body);
    const clientIp = getClientIp(req);

    const result = await AuthService.register(input, clientIp);

    if (result.rawSessionToken) {
      setAuthCookies(reply, result.rawSessionToken, result.refreshToken);
    }

    return reply.status(201).send({
      message: result.rawSessionToken
        ? 'Registration successful. You are now logged in.'
        : result.emailSent
        ? 'Account created in database! A real-time verification email & OTP has been sent to your inbox.'
        : 'Account created in database! Enter your real-time Supabase OTP below to activate your account.',
      user: result.user,
      accountCreatedInDatabase: result.accountCreatedInDatabase,
      emailSent: result.emailSent,
      emailProvider: result.emailProvider,
      emailDeliveryWarning: result.emailDeliveryWarning,
      requiresEmailVerification: result.requiresEmailVerification,
      otpLength: result.otpLength,
      autoLogin: Boolean(result.rawSessionToken)
    });
  });

  /**
   * Resend Real Verification Email via Supabase Auth
   * POST /api/v1/auth/resend-verification
   */
  app.post('/resend-verification', async (req, reply) => {
    const input = ResendVerificationSchema.parse(req.body);
    const clientIp = getClientIp(req);

    const result = await AuthService.resendVerification(input, clientIp);
    return reply.status(200).send(result);
  });

  /**
   * User Login (Real Supabase Auth Credentials)
   * POST /api/v1/auth/login
   */
  app.post('/login', async (req, reply) => {
    const input = LoginSchema.parse(req.body);
    const clientIp = getClientIp(req);

    const result = await AuthService.login(input, clientIp);

    setAuthCookies(reply, result.rawSessionToken, result.refreshToken);

    return reply.status(200).send({
      message: 'Login successful.',
      user: result.user
    });
  });

  /**
   * Get Current Authenticated User Profile (with automatic Supabase JWT refresh)
   * GET /api/v1/auth/me
   */
  app.get('/me', { preHandler: [requireAuth] }, async (req, reply) => {
    return reply.status(200).send({
      user: req.authUser
    });
  });

  /**
   * Logout Current Session
   * POST /api/v1/auth/logout
   */
  app.post('/logout', async (req, reply) => {
    const { accessToken } = extractAuthTokens(req);
    await AuthService.logout(accessToken);

    clearAuthCookies(reply);

    return reply.status(200).send({
      message: 'Logged out successfully.'
    });
  });

  /**
   * Invalidate All Sessions Across All Devices
   * POST /api/v1/auth/logout-all
   */
  app.post('/logout-all', { preHandler: [requireAuth] }, async (req, reply) => {
    await AuthService.logoutAll(req.authAccessToken, req.authUser?.id);

    clearAuthCookies(reply);

    return reply.status(200).send({
      message: 'All active sessions across all devices have been signed out.'
    });
  });

  /**
   * Real-Time Email OTP Verification (verifies 6-to-8 digit Supabase OTP & signs user in)
   * POST /api/v1/auth/verify-otp
   */
  app.post('/verify-otp', async (req, reply) => {
    const input = VerifyOtpSchema.parse(req.body);
    const result = await AuthService.verifyEmail({
      email: input.email,
      token: input.otp,
      type: 'signup'
    });

    if (result.accessToken) {
      setAuthCookies(reply, result.accessToken, result.refreshToken);
    }

    return reply.status(200).send({
      success: true,
      message: 'OTP verified! Your account is now active and you are signed in.',
      user: result.user,
      autoLogin: Boolean(result.accessToken)
    });
  });

  /**
   * Email Verification Callback Completion (Supabase hash tokens, token_hash, PKCE code, or OTP)
   * POST /api/v1/auth/verify-email
   */
  app.post('/verify-email', async (req, reply) => {
    const input = VerifyEmailSchema.parse(req.body);
    const result = await AuthService.verifyEmail(input);

    if (result.accessToken) {
      setAuthCookies(reply, result.accessToken, result.refreshToken);
    }

    return reply.status(200).send({
      message: 'Email verified successfully! Your account is now active.',
      user: result.user,
      autoLogin: Boolean(result.accessToken)
    });
  });

  /**
   * Forgot Password Request (Sends Real Supabase Password Reset Email)
   * POST /api/v1/auth/forgot-password
   */
  app.post('/forgot-password', async (req, reply) => {
    const input = ForgotPasswordSchema.parse(req.body);
    const clientIp = getClientIp(req);

    const result = await AuthService.forgotPassword(input, clientIp);

    return reply.status(200).send(result);
  });

  /**
   * Reset Password (Verifies Real Supabase Recovery Token & Revokes All Sessions)
   * POST /api/v1/auth/reset-password
   */
  app.post('/reset-password', async (req, reply) => {
    const input = ResetPasswordSchema.parse(req.body);
    const clientIp = getClientIp(req);

    const result = await AuthService.resetPassword(input, clientIp);

    clearAuthCookies(reply);

    return reply.status(200).send(result);
  });

  /**
   * Update Authenticated User Profile
   * PATCH /api/v1/auth/profile
   */
  app.patch('/profile', { preHandler: [requireAuth] }, async (req, reply) => {
    const input = UpdateProfileSchema.parse(req.body);
    const user = await AuthService.updateProfile(req.authUser!.id, { fullName: input.fullName });

    return reply.status(200).send({
      message: 'Profile updated successfully.',
      user
    });
  });

  /**
   * Change Password for Authenticated User
   * POST /api/v1/auth/change-password
   */
  app.post('/change-password', { preHandler: [requireAuth] }, async (req, reply) => {
    const input = ChangePasswordSchema.parse(req.body);
    const result = await AuthService.changePassword(req.authUser!, {
      currentPassword: input.currentPassword,
      newPassword: input.newPassword
    });

    return reply.status(200).send(result);
  });
};

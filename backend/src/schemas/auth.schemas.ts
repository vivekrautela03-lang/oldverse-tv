import { z } from 'zod';
import { SECURITY_CONFIG } from '../config/security.js';

export const RegisterSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must contain at least 2 characters')
    .max(100, 'Full name cannot exceed 100 characters'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address')
    .max(255, 'Email cannot exceed 255 characters'),
  password: z
    .string()
    .min(
      SECURITY_CONFIG.PASSWORD_POLICY.MIN_LENGTH,
      `Password must be at least ${SECURITY_CONFIG.PASSWORD_POLICY.MIN_LENGTH} characters long`
    )
    .max(
      SECURITY_CONFIG.PASSWORD_POLICY.MAX_LENGTH,
      `Password cannot exceed ${SECURITY_CONFIG.PASSWORD_POLICY.MAX_LENGTH} characters`
    )
    .regex(SECURITY_CONFIG.PASSWORD_POLICY.REGEX, SECURITY_CONFIG.PASSWORD_POLICY.DESCRIPTION)
});

export type RegisterInput = z.infer<typeof RegisterSchema>;

export const LoginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address'),
  password: z
    .string()
    .min(1, 'Password is required')
});

export type LoginInput = z.infer<typeof LoginSchema>;

export const VerifyEmailSchema = z
  .object({
    accessToken: z.string().trim().min(10).optional(),
    refreshToken: z.string().trim().min(4).optional(),
    tokenHash: z.string().trim().min(10).optional(),
    type: z.enum(['signup', 'email', 'magiclink', 'invite', 'email_change', 'recovery']).optional(),
    code: z.string().trim().min(6).optional(),
    email: z.string().trim().toLowerCase().email().optional(),
    token: z.string().trim().min(6).optional()
  })
  .refine(
    (d) => Boolean(d.accessToken || d.tokenHash || d.code || d.token),
    'A valid verification token, tokenHash, code, or accessToken is required'
  );

export type VerifyEmailInput = z.infer<typeof VerifyEmailSchema>;

export const ResendVerificationSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address')
});

export type ResendVerificationInput = z.infer<typeof ResendVerificationSchema>;

export const VerifyOtpSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address'),
  otp: z
    .string()
    .trim()
    .transform((v) => v.replace(/\s+/g, ''))
    .refine((v) => /^\d{6,10}$/.test(v), 'Please enter the 6 to 8 digit numeric OTP sent to your email')
});

export type VerifyOtpInput = z.infer<typeof VerifyOtpSchema>;

export const ForgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address')
});

export type ForgotPasswordInput = z.infer<typeof ForgotPasswordSchema>;

export const ResetPasswordSchema = z
  .object({
    accessToken: z.string().trim().min(10).optional(),
    refreshToken: z.string().trim().min(4).optional(),
    tokenHash: z.string().trim().min(10).optional(),
    token: z.string().trim().min(10).optional(),
    newPassword: z
      .string()
      .min(
        SECURITY_CONFIG.PASSWORD_POLICY.MIN_LENGTH,
        `Password must be at least ${SECURITY_CONFIG.PASSWORD_POLICY.MIN_LENGTH} characters long`
      )
      .max(
        SECURITY_CONFIG.PASSWORD_POLICY.MAX_LENGTH,
        `Password cannot exceed ${SECURITY_CONFIG.PASSWORD_POLICY.MAX_LENGTH} characters`
      )
      .regex(SECURITY_CONFIG.PASSWORD_POLICY.REGEX, SECURITY_CONFIG.PASSWORD_POLICY.DESCRIPTION)
  })
  .refine(
    (d) => Boolean(d.accessToken || d.tokenHash || d.token),
    'Invalid or missing password reset token'
  );

export type ResetPasswordInput = z.infer<typeof ResetPasswordSchema>;

export const UpdateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must contain at least 2 characters')
    .max(100, 'Full name cannot exceed 100 characters')
});

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(
      SECURITY_CONFIG.PASSWORD_POLICY.MIN_LENGTH,
      `Password must be at least ${SECURITY_CONFIG.PASSWORD_POLICY.MIN_LENGTH} characters long`
    )
    .max(
      SECURITY_CONFIG.PASSWORD_POLICY.MAX_LENGTH,
      `Password cannot exceed ${SECURITY_CONFIG.PASSWORD_POLICY.MAX_LENGTH} characters`
    )
    .regex(SECURITY_CONFIG.PASSWORD_POLICY.REGEX, SECURITY_CONFIG.PASSWORD_POLICY.DESCRIPTION)
});

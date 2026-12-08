/**
 * Security & Password Policy Configuration for TheOldverse OTT
 */

export const SECURITY_CONFIG = {
  // Session Configuration
  SESSION_COOKIE_NAME: 'theoldverse_session',
  REFRESH_COOKIE_NAME: 'theoldverse_refresh',
  SESSION_DURATION_DAYS: 7,
  SESSION_DURATION_SECONDS: 7 * 24 * 60 * 60, // 604,800 seconds
  REFRESH_DURATION_SECONDS: 30 * 24 * 60 * 60, // 30 days
  SESSION_TOKEN_BYTES: 32, // 256 bits of cryptographic entropy

  // Token Lifetimes
  EMAIL_VERIFICATION_EXPIRATION_HOURS: 24,
  PASSWORD_RESET_EXPIRATION_MINUTES: 15,

  // Password Policy:
  // - Minimum 8 characters, maximum 128 characters
  // - At least one uppercase English letter (A-Z)
  // - At least one lowercase English letter (a-z)
  // - At least one digit (0-9)
  // - At least one special symbol (!@#$%^&*()_+-=[]{}|;:,.<>?)
  PASSWORD_POLICY: {
    MIN_LENGTH: 8,
    MAX_LENGTH: 128,
    REGEX: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{}|;:,.<>?])/,
    DESCRIPTION:
      'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character.'
  },

  // Rate Limiting Rules (generous in development to prevent developer lockouts)
  RATE_LIMITS: {
    LOGIN_PER_IP: { max: process.env.NODE_ENV === 'development' ? 500 : 10, windowMs: 15 * 60 * 1000 },
    LOGIN_PER_ACCOUNT: { max: process.env.NODE_ENV === 'development' ? 500 : 5, windowMs: 15 * 60 * 1000 },
    REGISTER_PER_IP: { max: process.env.NODE_ENV === 'development' ? 500 : 6, windowMs: 60 * 60 * 1000 },
    FORGOT_PASSWORD_PER_IP: { max: process.env.NODE_ENV === 'development' ? 500 : 5, windowMs: 15 * 60 * 1000 },
    RESET_PASSWORD_PER_IP: { max: process.env.NODE_ENV === 'development' ? 500 : 5, windowMs: 15 * 60 * 1000 }
  },

  // Sensitive Field Names Redacted from Logs
  REDACTED_FIELDS: [
    'password',
    'confirmPassword',
    'newPassword',
    'currentPassword',
    'token',
    'tokenHash',
    'passwordHash',
    'cookie',
    'authorization'
  ]
} as const;

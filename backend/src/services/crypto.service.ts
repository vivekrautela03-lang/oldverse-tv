import crypto from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import { SECURITY_CONFIG } from '../config/security.js';

/**
 * Production Cryptographic Service for TheOldverse OTT
 * Uses established standards: Argon2id for password hashing, SHA-256 for token hashing,
 * and crypto.randomBytes for token generation.
 */
export class CryptoService {
  /**
   * Hashes a password using Argon2id with memory-hard parameters.
   */
  static async hashPassword(password: string): Promise<string> {
    // Argon2id with recommended OWASP/RFC parameters:
    // memoryCost: 19456 KiB (~19MB), timeCost: 2 iterations, parallelism: 1
    return hash(password, {
      memoryCost: 19456,
      timeCost: 2,
      outputLen: 32,
      parallelism: 1
    });
  }

  /**
   * Verifies a plaintext password against an Argon2id hash in constant time.
   */
  static async verifyPassword(storedHash: string, passwordAttempt: string): Promise<boolean> {
    try {
      return await verify(storedHash, passwordAttempt);
    } catch {
      // In case of malformed hash format, reject safely
      return false;
    }
  }

  /**
   * Generates a cryptographically random, URL-safe base64 string.
   */
  static generateSecureToken(byteLength = SECURITY_CONFIG.SESSION_TOKEN_BYTES): string {
    return crypto.randomBytes(byteLength).toString('base64url');
  }

  /**
   * Hashes a token using SHA-256 before storage in PostgreSQL.
   * This ensures raw tokens are NEVER stored in the database.
   */
  static hashToken(token: string): string {
    return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
  }

  /**
   * Compares two strings in constant time to prevent timing attacks.
   */
  static constantTimeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');

    if (bufA.length !== bufB.length) {
      return false;
    }

    return crypto.timingSafeEqual(bufA, bufB);
  }

  /**
   * Normalizes an email address according to RFC standards:
   * trims whitespace, converts to lowercase.
   */
  static normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }
}

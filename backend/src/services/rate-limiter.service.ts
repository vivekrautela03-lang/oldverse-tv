/**
 * In-Memory Sliding Window Rate Limiter
 * Provides per-IP and per-account rate limiting with generic throttling errors.
 */

interface RateLimitRecord {
  timestamps: number[];
}

export class RateLimiterService {
  private static store = new Map<string, RateLimitRecord>();
  private static cleanupInterval: NodeJS.Timeout | null = null;

  private static ensureCleanupStarted() {
    if (!this.cleanupInterval) {
      // Run garbage collection every 5 minutes to prevent memory leaks
      this.cleanupInterval = setInterval(() => {
        const now = Date.now();
        for (const [key, record] of this.store.entries()) {
          // Remove timestamps older than 1 hour
          record.timestamps = record.timestamps.filter((ts) => now - ts < 3600000);
          if (record.timestamps.length === 0) {
            this.store.delete(key);
          }
        }
      }, 300000);

      // Allow Node process to exit even if interval is active
      if (this.cleanupInterval.unref) {
        this.cleanupInterval.unref();
      }
    }
  }

  /**
   * Evaluates if a request is permitted under the sliding-window threshold.
   */
  static checkRateLimit(
    key: string,
    maxAttempts: number,
    windowMs: number
  ): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
    this.ensureCleanupStarted();

    const now = Date.now();
    const windowStart = now - windowMs;

    let record = this.store.get(key);
    if (!record) {
      record = { timestamps: [] };
      this.store.set(key, record);
    }

    // Filter timestamps within current sliding window
    record.timestamps = record.timestamps.filter((ts) => ts > windowStart);

    if (record.timestamps.length >= maxAttempts) {
      const oldestInWindow = record.timestamps[0];
      const retryAfterMs = oldestInWindow + windowMs - now;
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(Math.max(0, retryAfterMs) / 1000)
      };
    }

    // Register this attempt
    record.timestamps.push(now);

    return {
      allowed: true,
      remaining: Math.max(0, maxAttempts - record.timestamps.length),
      retryAfterSeconds: 0
    };
  }

  /**
   * Resets rate limit for a specific key (e.g., upon successful login).
   */
  static reset(key: string): void {
    this.store.delete(key);
  }

  /**
   * Clears the entire store (for testing purposes).
   */
  static clear(): void {
    this.store.clear();
  }
}

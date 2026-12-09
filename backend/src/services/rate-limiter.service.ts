/**
 * Distributed-Ready Sliding Window Rate Limiter (SEC-06)
 *
 * - When UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN are configured,
 *   uses atomic Redis counters shared across all serverless/container replicas.
 * - Falls back safely to an in-memory sliding window store if Redis is not configured
 *   or temporarily unreachable (fail-safe degradation without crashing requests).
 */

import { FastifyRequest } from 'fastify';
import { env } from '../config/env.js';

interface RateLimitRecord {
  timestamps: number[];
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  retryAfterSeconds: number;
  store: 'redis' | 'memory';
}

export interface DistributedRateLimitAdapter {
  increment(key: string, maxAttempts: number, windowMs: number): Promise<RateLimitResult>;
  reset(key: string): Promise<void>;
}

class UpstashRedisAdapter implements DistributedRateLimitAdapter {
  constructor(
    private readonly restUrl: string,
    private readonly restToken: string
  ) {}

  async increment(key: string, maxAttempts: number, windowMs: number): Promise<RateLimitResult> {
    const namespacedKey = `otv:rl:${key}`;
    const windowSec = Math.max(1, Math.ceil(windowMs / 1000));

    // Atomic pipeline: INCR key + EXPIRE key windowSec NX + TTL key
    const res = await fetch(`${this.restUrl.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.restToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify([
        ['INCR', namespacedKey],
        ['EXPIRE', namespacedKey, String(windowSec), 'NX'],
        ['TTL', namespacedKey]
      ]),
      signal: AbortSignal.timeout(1500)
    });

    if (!res.ok) {
      throw new Error(`Upstash Redis responded with HTTP ${res.status}`);
    }

    const body = (await res.json()) as Array<{ result?: number }>;
    const count = Number(body?.[0]?.result ?? 1);
    const ttl = Number(body?.[2]?.result ?? windowSec);
    const retryAfterSeconds = count > maxAttempts ? Math.max(1, ttl > 0 ? ttl : windowSec) : 0;

    return {
      allowed: count <= maxAttempts,
      remaining: Math.max(0, maxAttempts - count),
      limit: maxAttempts,
      retryAfterSeconds,
      store: 'redis'
    };
  }

  async reset(key: string): Promise<void> {
    const namespacedKey = `otv:rl:${key}`;
    await fetch(`${this.restUrl.replace(/\/$/, '')}/del/${encodeURIComponent(namespacedKey)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.restToken}` },
      signal: AbortSignal.timeout(1500)
    }).catch(() => {});
  }
}

/**
 * Extracts a trusted client IP address resistant to casual X-Forwarded-For spoofing.
 * On Vercel, prefers `x-vercel-forwarded-for` (set by Vercel Edge and stripped from untrusted client headers),
 * otherwise relies on Fastify's proxy-aware `req.ip` (bounded by TRUST_PROXY_HOPS).
 */
export function getTrustedClientIp(req: FastifyRequest): string {
  const vercelIp = req.headers['x-vercel-forwarded-for'];
  if (typeof vercelIp === 'string' && vercelIp.trim()) {
    const first = vercelIp.split(',')[0].trim();
    if (first && first.length <= 64) return first;
  }

  const cfIp = req.headers['cf-connecting-ip'];
  if (env.TRUST_PROXY && typeof cfIp === 'string' && cfIp.trim() && cfIp.trim().length <= 64) {
    return cfIp.trim();
  }

  return req.ip || '127.0.0.1';
}

export class RateLimiterService {
  private static store = new Map<string, RateLimitRecord>();
  private static cleanupInterval: NodeJS.Timeout | null = null;
  private static externalAdapter: DistributedRateLimitAdapter | null = null;
  private static adapterInitialized = false;

  private static getExternalAdapter(): DistributedRateLimitAdapter | null {
    if (!this.adapterInitialized) {
      this.adapterInitialized = true;
      if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
        this.externalAdapter = new UpstashRedisAdapter(
          env.UPSTASH_REDIS_REST_URL,
          env.UPSTASH_REDIS_REST_TOKEN
        );
      }
    }
    return this.externalAdapter;
  }

  /**
   * Allows injecting a custom distributed adapter (e.g., Redis mock in tests).
   */
  static setAdapter(adapter: DistributedRateLimitAdapter | null): void {
    this.externalAdapter = adapter;
    this.adapterInitialized = true;
  }

  private static ensureCleanupStarted() {
    if (!this.cleanupInterval) {
      this.cleanupInterval = setInterval(() => {
        const now = Date.now();
        for (const [key, record] of this.store.entries()) {
          record.timestamps = record.timestamps.filter((ts) => now - ts < 3600000);
          if (record.timestamps.length === 0) {
            this.store.delete(key);
          }
        }
      }, 300000);

      if (this.cleanupInterval.unref) {
        this.cleanupInterval.unref();
      }
    }
  }

  /**
   * Synchronous in-memory sliding window check (used as fast fallback and in unit tests).
   */
  static checkRateLimit(
    key: string,
    maxAttempts: number,
    windowMs: number
  ): RateLimitResult {
    this.ensureCleanupStarted();

    const now = Date.now();
    const windowStart = now - windowMs;

    let record = this.store.get(key);
    if (!record) {
      record = { timestamps: [] };
      this.store.set(key, record);
    }

    record.timestamps = record.timestamps.filter((ts) => ts > windowStart);

    if (record.timestamps.length >= maxAttempts) {
      const oldestInWindow = record.timestamps[0];
      const retryAfterMs = oldestInWindow + windowMs - now;
      return {
        allowed: false,
        remaining: 0,
        limit: maxAttempts,
        retryAfterSeconds: Math.max(1, Math.ceil(Math.max(0, retryAfterMs) / 1000)),
        store: 'memory'
      };
    }

    record.timestamps.push(now);

    return {
      allowed: true,
      remaining: Math.max(0, maxAttempts - record.timestamps.length),
      limit: maxAttempts,
      retryAfterSeconds: 0,
      store: 'memory'
    };
  }

  /**
   * Distributed-aware rate limit check with safe failover to in-memory limiter if external store is unavailable.
   */
  static async checkRateLimitDistributed(
    key: string,
    maxAttempts: number,
    windowMs: number
  ): Promise<RateLimitResult> {
    const adapter = this.getExternalAdapter();
    if (adapter) {
      try {
        return await adapter.increment(key, maxAttempts, windowMs);
      } catch (err: any) {
        console.warn('[RateLimiter] Distributed store unavailable, falling back to local sliding window:', err?.message);
      }
    }
    return this.checkRateLimit(key, maxAttempts, windowMs);
  }

  static reset(key: string): void {
    this.store.delete(key);
    const adapter = this.getExternalAdapter();
    if (adapter) {
      void adapter.reset(key).catch(() => {});
    }
  }

  static clear(): void {
    this.store.clear();
  }
}

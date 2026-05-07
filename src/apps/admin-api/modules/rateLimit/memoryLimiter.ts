// admin-api/modules/rateLimit/memoryLimiter.ts — depth: src/apps/admin-api/modules/rateLimit
//
// In-process token bucket per (scope, userId). Replicates the behaviour of
// the legacy `userRateLimit.ts` but behind the new `RateLimiter` interface
// so the AI proxy can swap implementations without changing call sites.

import type { RateLimiter, RateLimitResult, ScopeConfig } from './types.js';

interface TokenBucket {
  tokens: number;
  lastRefillMs: number;
}

interface ScopeState {
  config: ScopeConfig;
  buckets: Map<string, TokenBucket>;
}

export interface MemoryRateLimiterOptions {
  scopes: Record<string, ScopeConfig>;
  /** Override clock for deterministic tests. */
  now?: () => number;
}

function refill(bucket: TokenBucket, capacity: number, refillPerSecond: number, nowMs: number) {
  const elapsedSec = (nowMs - bucket.lastRefillMs) / 1000;
  if (elapsedSec <= 0) return;
  bucket.tokens = Math.min(capacity, bucket.tokens + elapsedSec * refillPerSecond);
  bucket.lastRefillMs = nowMs;
}

export function createMemoryRateLimiter(opts: MemoryRateLimiterOptions): RateLimiter {
  const now = opts.now ?? (() => Date.now());
  const scopes = new Map<string, ScopeState>();
  for (const [scope, config] of Object.entries(opts.scopes)) {
    scopes.set(scope, { config, buckets: new Map() });
  }

  return {
    mode: 'memory',
    async tryConsume(scope, userId, tokens = 1): Promise<RateLimitResult> {
      const state = scopes.get(scope);
      if (!state) {
        throw new Error(`unknown rate-limit scope: ${scope}`);
      }
      const { capacity, refillPerSecond } = state.config;
      const nowMs = now();
      let bucket = state.buckets.get(userId);
      if (!bucket) {
        bucket = { tokens: capacity, lastRefillMs: nowMs };
        state.buckets.set(userId, bucket);
      }
      refill(bucket, capacity, refillPerSecond, nowMs);

      if (bucket.tokens >= tokens) {
        bucket.tokens -= tokens;
        return { ok: true, remaining: Math.floor(bucket.tokens), retryAfterMs: 0 };
      }
      const needed = tokens - bucket.tokens;
      const retryAfterMs = Math.ceil((needed / refillPerSecond) * 1000);
      return { ok: false, remaining: Math.floor(bucket.tokens), retryAfterMs };
    },
    async close() {
      // nothing to release
    },
  };
}

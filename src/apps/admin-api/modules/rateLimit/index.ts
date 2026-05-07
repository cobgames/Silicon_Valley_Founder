// admin-api/modules/rateLimit/index.ts — depth: src/apps/admin-api/modules/rateLimit

export type { RateLimiter, RateLimitResult, ScopeConfig } from './types.js';
export { createMemoryRateLimiter } from './memoryLimiter.js';
export { createRedisRateLimiter, TOKEN_BUCKET_LUA } from './redisLimiter.js';

import { Redis } from 'ioredis';
import type { RateLimiter, ScopeConfig } from './types.js';
import { createMemoryRateLimiter } from './memoryLimiter.js';
import { createRedisRateLimiter } from './redisLimiter.js';

/**
 * Default AI-proxy rate-limit scopes. Keep numbers in sync with
 * `aiProxy.ts` AI_SPARK_COST + the `RATE_LIMIT_*` env overrides.
 */
export const DEFAULT_AI_SCOPES: Record<string, ScopeConfig> = {
  'ai:text': { capacity: 30, refillPerSecond: 30 / 60 },
  'ai:image': { capacity: 10, refillPerSecond: 10 / 60 },
};

export interface CreateAiRateLimiterArgs {
  scopes?: Record<string, ScopeConfig>;
  redisUrl?: string;
  namespace?: string;
}

/**
 * Pick the right backend automatically: when a Redis URL is configured,
 * lazy-connect a dedicated client and run the Lua token bucket on it
 * (multi-process safe). Otherwise fall back to the in-process map.
 *
 * The Redis client is owned by the limiter — `close()` quits it.
 */
export function createAiRateLimiter(args: CreateAiRateLimiterArgs = {}): RateLimiter {
  const scopes = args.scopes ?? DEFAULT_AI_SCOPES;
  const redisUrl = (args.redisUrl ?? String(process.env.REDIS_URL || '')).trim();
  const namespace = args.namespace ?? String(process.env.REDIS_NAMESPACE || 'sanctuary').trim();
  if (!redisUrl) {
    return createMemoryRateLimiter({ scopes });
  }
  const redis = new Redis(redisUrl, {
    maxRetriesPerRequest: 2,
    enableReadyCheck: true,
    lazyConnect: true,
  });
  redis.on('error', (error: Error) => {
    console.error('[ratelimit:redis]', error.message);
  });
  const inner = createRedisRateLimiter({ redis, scopes, namespace });
  return {
    mode: 'redis',
    async tryConsume(scope, userId, tokens) {
      return inner.tryConsume(scope, userId, tokens);
    },
    async close() {
      try {
        if (redis.status !== 'end') {
          await redis.quit().catch(() => redis.disconnect());
        }
      } catch {
        // best-effort
      }
      await inner.close();
    },
  };
}

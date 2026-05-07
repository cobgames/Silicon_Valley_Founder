// admin-api/modules/rateLimit/redisLimiter.ts — depth: src/apps/admin-api/modules/rateLimit
//
// Redis-backed token bucket (ADR-0011 §D3). Multi-process safe — the bucket
// state lives in a single Redis HASH per (scope, userId), and the
// refill+consume logic runs as one atomic Lua script so two admin-api
// instances cannot oversubscribe a user's quota.
//
// Storage layout:
//   key = `${namespace}:rl:${scope}:${userId}`   -- HASH
//     tokens  -> float (current bucket tokens)
//     lastMs  -> int   (last refill timestamp, ms)
//   TTL = 1 hour (renewed on every consume so idle users garbage-collect).
//
// Returns from Lua: { ok (0|1), remaining (int), retryAfterMs (int) }.

import type { Redis } from 'ioredis';
import type { RateLimiter, RateLimitResult, ScopeConfig } from './types.js';

export const TOKEN_BUCKET_LUA = `
local capacity = tonumber(ARGV[1])
local refill   = tonumber(ARGV[2])
local cost     = tonumber(ARGV[3])
local nowMs    = tonumber(ARGV[4])
local ttl      = tonumber(ARGV[5])

local data   = redis.call('HMGET', KEYS[1], 'tokens', 'lastMs')
local tokens = tonumber(data[1])
local lastMs = tonumber(data[2])
if tokens == nil then
  tokens = capacity
  lastMs = nowMs
end

local elapsedSec = (nowMs - lastMs) / 1000
if elapsedSec > 0 then
  tokens = math.min(capacity, tokens + elapsedSec * refill)
end

local ok = 0
local retryAfterMs = 0
if tokens >= cost then
  tokens = tokens - cost
  ok = 1
else
  local needed = cost - tokens
  retryAfterMs = math.ceil((needed / refill) * 1000)
end

redis.call('HMSET', KEYS[1], 'tokens', tokens, 'lastMs', nowMs)
redis.call('EXPIRE', KEYS[1], ttl)
return { ok, math.floor(tokens), retryAfterMs }
`;

export interface RedisRateLimiterOptions {
  redis: Redis;
  scopes: Record<string, ScopeConfig>;
  namespace?: string;
  ttlSeconds?: number;
  now?: () => number;
}

function bucketKey(namespace: string, scope: string, userId: string): string {
  return `${namespace}:rl:${scope}:${userId}`;
}

export function createRedisRateLimiter(opts: RedisRateLimiterOptions): RateLimiter {
  const { redis } = opts;
  const namespace = opts.namespace ?? 'sanctuary';
  const ttl = opts.ttlSeconds ?? 3600;
  const now = opts.now ?? (() => Date.now());
  const scopes = opts.scopes;

  return {
    mode: 'redis',
    async tryConsume(scope, userId, tokens = 1): Promise<RateLimitResult> {
      const config = scopes[scope];
      if (!config) {
        throw new Error(`unknown rate-limit scope: ${scope}`);
      }
      const key = bucketKey(namespace, scope, userId);
      const result = (await redis.eval(
        TOKEN_BUCKET_LUA,
        1,
        key,
        String(config.capacity),
        String(config.refillPerSecond),
        String(tokens),
        String(now()),
        String(ttl),
      )) as [number, number, number];
      const ok = result[0] === 1;
      const remaining = Number(result[1]);
      const retryAfterMs = Number(result[2]);
      return { ok, remaining, retryAfterMs };
    },
    async close() {
      // Redis lifetime is owned by the caller; nothing to do here.
    },
  };
}

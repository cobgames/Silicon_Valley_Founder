// admin-api/modules/userRateLimit.ts — depth: src/apps/admin-api/modules
//
// Legacy in-memory token bucket. Superseded by `modules/rateLimit/` in
// ADR-0011 §D3 (RateLimiter interface + Redis-backed implementation).
// New call sites should use `createAiRateLimiter()`; this module is kept
// only because `aiProxy.ts` still calls `getRegistry()` for backwards
// compatibility while the public API stabilises.

interface TokenBucket {
  tokens: number;
  capacity: number;
  refillPerSecond: number;
  lastRefillMs: number;
}

interface BucketRegistry {
  buckets: Map<string, TokenBucket>;
  capacity: number;
  refillPerSecond: number;
}

const registries = new Map<string, BucketRegistry>();

/**
 * Get-or-create a per-user bucket registry. Each "scope" (e.g. `ai:text`,
 * `ai:image`) has independent settings + bucket map.
 */
export function getRegistry(
  scope: string,
  capacity: number,
  refillPerSecond: number,
): BucketRegistry {
  const existing = registries.get(scope);
  if (existing) return existing;
  const created: BucketRegistry = {
    buckets: new Map(),
    capacity,
    refillPerSecond,
  };
  registries.set(scope, created);
  return created;
}

function refill(bucket: TokenBucket, nowMs: number): void {
  const elapsedSec = (nowMs - bucket.lastRefillMs) / 1000;
  if (elapsedSec <= 0) return;
  const refilled = elapsedSec * bucket.refillPerSecond;
  bucket.tokens = Math.min(bucket.capacity, bucket.tokens + refilled);
  bucket.lastRefillMs = nowMs;
}

/**
 * Try to consume `tokens` from the user's bucket. Returns
 *   `{ ok: true, remaining }` on success;
 *   `{ ok: false, retryAfterMs, remaining }` on rate limit.
 */
export function tryConsume(
  registry: BucketRegistry,
  userId: string,
  tokens = 1,
): { ok: true; remaining: number } | { ok: false; retryAfterMs: number; remaining: number } {
  const nowMs = Date.now();
  let bucket = registry.buckets.get(userId);
  if (!bucket) {
    bucket = {
      tokens: registry.capacity,
      capacity: registry.capacity,
      refillPerSecond: registry.refillPerSecond,
      lastRefillMs: nowMs,
    };
    registry.buckets.set(userId, bucket);
  }
  refill(bucket, nowMs);

  if (bucket.tokens >= tokens) {
    bucket.tokens -= tokens;
    return { ok: true, remaining: Math.floor(bucket.tokens) };
  }

  const needed = tokens - bucket.tokens;
  const retryAfterMs = Math.ceil((needed / bucket.refillPerSecond) * 1000);
  return { ok: false, retryAfterMs, remaining: Math.floor(bucket.tokens) };
}

/** For testing: clear all registries. */
export function _resetForTests(): void {
  registries.clear();
}

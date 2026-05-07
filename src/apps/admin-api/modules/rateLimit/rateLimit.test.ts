// admin-api/modules/rateLimit/rateLimit.test.ts
//
// Algorithm + transport coverage for the rate limiter (ADR-0011 §D3).
// memoryLimiter: deterministic clock proves capacity / refill / wait math.
// redisLimiter: fake ioredis records the eval call so we pin down the Lua
// script + arg order.

import { describe, expect, it } from 'vitest';
import { createMemoryRateLimiter } from './memoryLimiter.js';
import { createRedisRateLimiter, TOKEN_BUCKET_LUA } from './redisLimiter.js';

describe('memoryLimiter token bucket', () => {
  it('allows requests up to capacity then 429s with retryAfterMs', async () => {
    const now = 1_000_000;
    const limiter = createMemoryRateLimiter({
      scopes: { 'ai:text': { capacity: 3, refillPerSecond: 1 } },
      now: () => now,
    });
    const r1 = await limiter.tryConsume('ai:text', 'u');
    const r2 = await limiter.tryConsume('ai:text', 'u');
    const r3 = await limiter.tryConsume('ai:text', 'u');
    const r4 = await limiter.tryConsume('ai:text', 'u');
    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(true);
    expect(r3.ok).toBe(true);
    expect(r4.ok).toBe(false);
    expect(r4.remaining).toBe(0);
    expect(r4.retryAfterMs).toBeGreaterThan(0);
  });

  it('refills tokens based on elapsed time', async () => {
    let now = 1_000_000;
    const limiter = createMemoryRateLimiter({
      scopes: { 'ai:text': { capacity: 2, refillPerSecond: 1 } },
      now: () => now,
    });
    await limiter.tryConsume('ai:text', 'u');
    await limiter.tryConsume('ai:text', 'u');
    const drained = await limiter.tryConsume('ai:text', 'u');
    expect(drained.ok).toBe(false);
    now += 1500; // 1.5s → +1.5 tokens
    const after = await limiter.tryConsume('ai:text', 'u');
    expect(after.ok).toBe(true);
    expect(after.remaining).toBe(0); // 1.5 - 1 = 0.5 → floor = 0
  });

  it('keeps separate buckets per user and per scope', async () => {
    const limiter = createMemoryRateLimiter({
      scopes: {
        'ai:text': { capacity: 1, refillPerSecond: 0.1 },
        'ai:image': { capacity: 1, refillPerSecond: 0.1 },
      },
    });
    expect((await limiter.tryConsume('ai:text', 'alice')).ok).toBe(true);
    expect((await limiter.tryConsume('ai:text', 'alice')).ok).toBe(false);
    expect((await limiter.tryConsume('ai:text', 'bob')).ok).toBe(true);
    expect((await limiter.tryConsume('ai:image', 'alice')).ok).toBe(true);
  });

  it('rejects unknown scope', async () => {
    const limiter = createMemoryRateLimiter({
      scopes: { 'ai:text': { capacity: 1, refillPerSecond: 1 } },
    });
    await expect(limiter.tryConsume('not-a-scope', 'u')).rejects.toThrow(/unknown rate-limit/);
  });
});

describe('redisLimiter Lua call', () => {
  function makeFakeRedis(returnValue: [number, number, number]) {
    const calls: any[] = [];
    return {
      calls,
      redis: {
        async eval(...args: unknown[]) {
          calls.push(args);
          return returnValue;
        },
      } as any,
    };
  }

  it('passes the token-bucket Lua script with the right keys/args', async () => {
    const fake = makeFakeRedis([1, 5, 0]);
    const limiter = createRedisRateLimiter({
      redis: fake.redis,
      scopes: { 'ai:text': { capacity: 30, refillPerSecond: 0.5 } },
      namespace: 'sanctuary',
      ttlSeconds: 3600,
      now: () => 1_700_000_000_000,
    });
    const result = await limiter.tryConsume('ai:text', 'user_alice', 1);
    expect(result).toEqual({ ok: true, remaining: 5, retryAfterMs: 0 });

    expect(fake.calls).toHaveLength(1);
    const [script, numKeys, key, capacity, refill, cost, nowMs, ttl] = fake.calls[0];
    expect(script).toBe(TOKEN_BUCKET_LUA);
    expect(numKeys).toBe(1);
    expect(key).toBe('sanctuary:rl:ai:text:user_alice');
    expect(capacity).toBe('30');
    expect(refill).toBe('0.5');
    expect(cost).toBe('1');
    expect(nowMs).toBe('1700000000000');
    expect(ttl).toBe('3600');
  });

  it('maps Lua tuple `[0, remaining, retryAfter]` to a 429 result', async () => {
    const fake = makeFakeRedis([0, 0, 1234]);
    const limiter = createRedisRateLimiter({
      redis: fake.redis,
      scopes: { 'ai:image': { capacity: 10, refillPerSecond: 0.166 } },
    });
    const result = await limiter.tryConsume('ai:image', 'u');
    expect(result).toEqual({ ok: false, remaining: 0, retryAfterMs: 1234 });
  });

  it('throws on unknown scope before touching redis', async () => {
    const fake = makeFakeRedis([1, 0, 0]);
    const limiter = createRedisRateLimiter({
      redis: fake.redis,
      scopes: { 'ai:text': { capacity: 1, refillPerSecond: 1 } },
    });
    await expect(limiter.tryConsume('ai:image', 'u')).rejects.toThrow(/unknown rate-limit/);
    expect(fake.calls).toHaveLength(0);
  });

  it('reports its mode as redis', async () => {
    const fake = makeFakeRedis([1, 1, 0]);
    const limiter = createRedisRateLimiter({
      redis: fake.redis,
      scopes: { 'ai:text': { capacity: 1, refillPerSecond: 1 } },
    });
    expect(limiter.mode).toBe('redis');
  });
});

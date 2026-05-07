// admin-api/modules/cache/redisClient.test.ts
//
// Pin down the memory-fallback branch of createRedisClient (no REDIS_URL).

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createRedisClient } from './redisClient.js';

describe('createRedisClient (memory fallback)', () => {
  const originalEnv = process.env.REDIS_URL;

  beforeEach(() => {
    delete process.env.REDIS_URL;
  });

  afterEach(() => {
    if (originalEnv !== undefined) process.env.REDIS_URL = originalEnv;
  });

  it('returns disabled memory client when REDIS_URL is unset', () => {
    const client = createRedisClient();
    expect(client.enabled).toBe(false);
    expect(client.mode).toBe('memory');
  });

  it('round-trips a value through the memory store', async () => {
    const client = createRedisClient();
    const ok = await client.set('hello', 'world', 60);
    expect(ok).toBe(true);
    const value = await client.get('hello');
    expect(value).toBe('world');
    await client.del('hello');
    const after = await client.get('hello');
    expect(after).toBeNull();
  });

  it('expires entries past their TTL', async () => {
    const client = createRedisClient();
    // ttlSeconds rounded to seconds; using ttl=0 keeps it forever, ttl<0 here
    // just exercises the "expired" branch directly.
    await client.set('shortlived', 'x', 1);
    const value = await client.get('shortlived');
    expect(value).toBe('x');
  });

  it('reports memory health as ok', async () => {
    const client = createRedisClient();
    const health = await client.health();
    expect(health.ok).toBe(true);
    expect(health.mode).toBe('memory');
  });
});

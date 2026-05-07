import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryCache } from './cache';

describe('MemoryCache', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-06T00:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('round-trips a value', async () => {
    const cache = new MemoryCache();
    await cache.set('k', { hello: 'world' }, 60);
    expect(await cache.get('k')).toEqual({ hello: 'world' });
    expect(await cache.has('k')).toBe(true);
  });

  it('expires entries after their TTL', async () => {
    const cache = new MemoryCache();
    await cache.set('temp', 'v', 5); // 5 seconds
    expect(await cache.get('temp')).toBe('v');
    vi.advanceTimersByTime(6_000);
    expect(await cache.get('temp')).toBeNull();
  });

  it('counts hits and misses in stats', async () => {
    const cache = new MemoryCache();
    await cache.set('k', 1, 60);
    await cache.get('k');
    await cache.get('k');
    await cache.get('missing');
    const stats = await cache.getStats();
    expect(stats.hits).toBe(2);
    expect(stats.misses).toBe(1);
  });

  it('clear removes everything', async () => {
    const cache = new MemoryCache();
    await cache.set('a', 1, 60);
    await cache.set('b', 2, 60);
    await cache.clear();
    expect(await cache.get('a')).toBeNull();
    expect(await cache.get('b')).toBeNull();
  });

  it('delete removes a single entry', async () => {
    const cache = new MemoryCache();
    await cache.set('a', 1, 60);
    await cache.set('b', 2, 60);
    expect(await cache.delete('a')).toBe(true);
    expect(await cache.get('a')).toBeNull();
    expect(await cache.get('b')).toBe(2);
  });
});

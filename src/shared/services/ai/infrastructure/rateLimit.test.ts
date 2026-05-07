import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TokenBucket } from './rateLimit';

describe('TokenBucket', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-06T00:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts full and lets requests through up to capacity', () => {
    const bucket = new TokenBucket(3, 1); // capacity 3, 1 token/sec
    expect(bucket.tryConsume()).toBe(true);
    expect(bucket.tryConsume()).toBe(true);
    expect(bucket.tryConsume()).toBe(true);
    expect(bucket.tryConsume()).toBe(false);
  });

  it('refills tokens over time', () => {
    const bucket = new TokenBucket(2, 2); // 2 capacity, 2 tokens/sec
    bucket.tryConsume();
    bucket.tryConsume();
    expect(bucket.tryConsume()).toBe(false);
    vi.setSystemTime(new Date('2026-05-06T00:00:01Z')); // +1s → +2 tokens
    expect(bucket.tryConsume()).toBe(true);
    expect(bucket.tryConsume()).toBe(true);
    expect(bucket.tryConsume()).toBe(false);
  });

  it('caps at capacity even after long idle', () => {
    const bucket = new TokenBucket(2, 5);
    vi.setSystemTime(new Date('2026-05-06T00:01:00Z')); // +60s would be 300 tokens unbounded
    expect(bucket.tryConsume()).toBe(true);
    expect(bucket.tryConsume()).toBe(true);
    expect(bucket.tryConsume()).toBe(false); // capped at 2
  });

  it('reports getAvailableTokens correctly after consume', () => {
    const bucket = new TokenBucket(5, 1);
    expect(bucket.getAvailableTokens()).toBe(5);
    bucket.tryConsume(2);
    expect(bucket.getAvailableTokens()).toBe(3);
  });

  it('reset restores full capacity', () => {
    const bucket = new TokenBucket(3, 1);
    bucket.tryConsume();
    bucket.tryConsume();
    bucket.reset();
    expect(bucket.getAvailableTokens()).toBe(3);
  });
});

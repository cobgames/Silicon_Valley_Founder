import { describe, expect, it, vi } from 'vitest';
import { withRetry } from './retry';

const alwaysRetryable = () => true;

describe('withRetry', () => {
  it('returns the value on first success', async () => {
    const fn = vi.fn().mockResolvedValue(42);
    const result = await withRetry(fn, {
      maxAttempts: 3,
      backoffMs: 1,
      backoffMultiplier: 1,
      shouldRetry: alwaysRetryable,
    });
    expect(result).toBe(42);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('retries until success', async () => {
    const fn = vi
      .fn<() => Promise<number>>()
      .mockRejectedValueOnce(new Error('flaky 1'))
      .mockRejectedValueOnce(new Error('flaky 2'))
      .mockResolvedValueOnce(7);

    const result = await withRetry(fn, {
      maxAttempts: 5,
      backoffMs: 1,
      backoffMultiplier: 1,
      shouldRetry: alwaysRetryable,
    });
    expect(result).toBe(7);
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('throws the last error after exhausting attempts', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('always fails'));
    await expect(
      withRetry(fn, {
        maxAttempts: 2,
        backoffMs: 1,
        backoffMultiplier: 1,
        shouldRetry: alwaysRetryable,
      }),
    ).rejects.toThrow('always fails');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('stops early when shouldRetry returns false', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('non-retryable'));
    await expect(
      withRetry(fn, {
        maxAttempts: 5,
        backoffMs: 1,
        backoffMultiplier: 1,
        shouldRetry: () => false,
      }),
    ).rejects.toThrow('non-retryable');
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

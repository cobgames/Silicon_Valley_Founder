/**
 * Base provider class with common functionality
 */

import type { ProviderConfig, RetryOptions, CacheOptions } from '../types';
import {
  AIServiceError,
  normalizeError,
  isRetryableError,
  getRetryDelay,
} from '../infrastructure/errors';

export abstract class BaseProvider {
  constructor(protected config: ProviderConfig) {}

  /**
   * Execute function with retry logic
   */
  protected async withRetry<T>(
    fn: () => Promise<T>,
    options?: RetryOptions
  ): Promise<T> {
    const maxAttempts = options?.maxAttempts ?? 3;
    const backoffMs = options?.backoffMs ?? 1000;
    const backoffMultiplier = options?.backoffMultiplier ?? 2;
    const shouldRetry = options?.shouldRetry ?? isRetryableError;

    let lastError: any;
    let delay = backoffMs;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error;

        // Don't retry on last attempt
        if (attempt === maxAttempts) {
          break;
        }

        // Check if error is retryable
        if (!shouldRetry(error)) {
          break;
        }

        // Get retry delay from error if available
        const errorDelay = getRetryDelay(error);
        const waitTime = errorDelay ?? delay;

        // Wait before retrying
        await this.sleep(waitTime);

        // Increase delay for next attempt
        delay *= backoffMultiplier;
      }
    }

    throw normalizeError(lastError, this.getProviderName());
  }

  /**
   * Execute function with caching
   */
  protected async withCache<T>(
    key: string,
    fn: () => Promise<T>,
    options?: CacheOptions
  ): Promise<T> {
    const { getCache } = await import('../infrastructure/cache');
    const cache = getCache();

    // 尝试从缓存获取
    const cached = await cache.get<T>(key);
    if (cached !== null) {
      console.log(`[${this.getProviderName()}] Cache hit: ${key}`);
      return cached;
    }

    // 执行函数并缓存结果
    console.log(`[${this.getProviderName()}] Cache miss: ${key}`);
    const result = await fn();

    const ttl = options?.ttl ?? 3600;
    await cache.set(key, result, ttl);

    return result;
  }

  /**
   * Handle and normalize errors
   */
  protected handleError(error: any): never {
    throw normalizeError(error, this.getProviderName());
  }

  /**
   * Sleep utility
   */
  protected sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get provider name (to be implemented by subclasses)
   */
  protected abstract getProviderName(): string;

  /**
   * Validate configuration (to be implemented by subclasses)
   */
  abstract validateConfig(): Promise<boolean>;
}

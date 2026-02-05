/**
 * 重试机制实现
 * 提供可配置的重试逻辑
 */

import type { RetryOptions } from '../types';
import { isRetryableError, getRetryDelay } from './errors';

// ============================================================================
// 重试执行器
// ============================================================================

export class RetryExecutor {
  constructor(private defaultOptions: RetryOptions = {}) {
    this.defaultOptions = {
      maxAttempts: 3,
      backoffMs: 1000,
      backoffMultiplier: 2,
      ...defaultOptions,
    };
  }

  /**
   * 执行带重试的函数
   */
  async execute<T>(
    fn: () => Promise<T>,
    options?: RetryOptions
  ): Promise<T> {
    const opts = { ...this.defaultOptions, ...options };
    const maxAttempts = opts.maxAttempts ?? 3;
    const backoffMs = opts.backoffMs ?? 1000;
    const backoffMultiplier = opts.backoffMultiplier ?? 2;
    const shouldRetry = opts.shouldRetry ?? isRetryableError;

    let lastError: any;
    let delay = backoffMs;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        console.log(`[RetryExecutor] Attempt ${attempt}/${maxAttempts}`);
        return await fn();
      } catch (error) {
        lastError = error;

        // 最后一次尝试，不再重试
        if (attempt === maxAttempts) {
          console.error(`[RetryExecutor] All attempts failed`);
          break;
        }

        // 检查是否应该重试
        if (!shouldRetry(error)) {
          console.log(`[RetryExecutor] Error not retryable, stopping`);
          break;
        }

        // 获取错误指定的重试延迟
        const errorDelay = getRetryDelay(error);
        const waitTime = errorDelay ?? delay;

        console.log(`[RetryExecutor] Retrying in ${waitTime}ms...`);
        await this.sleep(waitTime);

        // 增加下次的延迟时间
        delay *= backoffMultiplier;
      }
    }

    throw lastError;
  }

  /**
   * 批量执行带重试的函数
   */
  async executeBatch<T>(
    fns: Array<() => Promise<T>>,
    options?: RetryOptions
  ): Promise<T[]> {
    return Promise.all(fns.map(fn => this.execute(fn, options)));
  }

  /**
   * 睡眠工具
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// ============================================================================
// 全局重试执行器
// ============================================================================

let globalRetryExecutor: RetryExecutor | null = null;

export function getRetryExecutor(options?: RetryOptions): RetryExecutor {
  if (!globalRetryExecutor) {
    globalRetryExecutor = new RetryExecutor(options);
  }
  return globalRetryExecutor;
}

export function setRetryExecutor(executor: RetryExecutor): void {
  globalRetryExecutor = executor;
}

// ============================================================================
// 便捷函数
// ============================================================================

/**
 * 执行带重试的函数
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options?: RetryOptions
): Promise<T> {
  const executor = getRetryExecutor();
  return executor.execute(fn, options);
}

/**
 * 批量执行带重试的函数
 */
export async function withRetryBatch<T>(
  fns: Array<() => Promise<T>>,
  options?: RetryOptions
): Promise<T[]> {
  const executor = getRetryExecutor();
  return executor.executeBatch(fns, options);
}

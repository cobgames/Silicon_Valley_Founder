/**
 * 速率限制实现
 * 使用令牌桶算法控制 API 请求频率
 */

import type { RateLimitConfig, RateLimitStatus } from '../types';

// ============================================================================
// 令牌桶算法实现
// ============================================================================

export class TokenBucket {
  private tokens: number;
  private lastRefill: number;

  constructor(
    private capacity: number,
    private refillRate: number, // tokens per second
    private refillInterval: number = 1000 // ms
  ) {
    this.tokens = capacity;
    this.lastRefill = Date.now();
  }

  /**
   * 尝试消费令牌
   */
  tryConsume(tokens: number = 1): boolean {
    this.refill();

    if (this.tokens >= tokens) {
      this.tokens -= tokens;
      return true;
    }

    return false;
  }

  /**
   * 等待直到有足够的令牌
   */
  async waitForTokens(tokens: number = 1): Promise<void> {
    while (!this.tryConsume(tokens)) {
      const waitTime = this.getWaitTime(tokens);
      await this.sleep(waitTime);
    }
  }

  /**
   * 获取需要等待的时间（毫秒）
   */
  getWaitTime(tokens: number = 1): number {
    this.refill();

    if (this.tokens >= tokens) {
      return 0;
    }

    const needed = tokens - this.tokens;
    return Math.ceil((needed / this.refillRate) * 1000);
  }

  /**
   * 获取当前可用令牌数
   */
  getAvailableTokens(): number {
    this.refill();
    return Math.floor(this.tokens);
  }

  /**
   * 重置令牌桶
   */
  reset(): void {
    this.tokens = this.capacity;
    this.lastRefill = Date.now();
  }

  /**
   * 补充令牌
   */
  private refill(): void {
    const now = Date.now();
    const elapsed = now - this.lastRefill;

    if (elapsed >= this.refillInterval) {
      const tokensToAdd = (elapsed / 1000) * this.refillRate;
      this.tokens = Math.min(this.capacity, this.tokens + tokensToAdd);
      this.lastRefill = now;
    }
  }

  /**
   * 睡眠工具
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// ============================================================================
// 速率限制器
// ============================================================================

export class RateLimiter {
  private buckets = new Map<string, TokenBucket>();

  constructor(private config: RateLimitConfig) {}

  /**
   * 检查是否可以执行请求
   */
  async checkLimit(key: string): Promise<RateLimitStatus> {
    const bucket = this.getBucket(key);
    const available = bucket.getAvailableTokens();
    const canProceed = bucket.tryConsume(1);

    return {
      remaining: available,
      resetAt: Date.now() + bucket.getWaitTime(1),
      isLimited: !canProceed,
    };
  }

  /**
   * 等待直到可以执行请求
   */
  async waitForLimit(key: string): Promise<void> {
    const bucket = this.getBucket(key);
    await bucket.waitForTokens(1);
  }

  /**
   * 执行带速率限制的函数
   */
  async execute<T>(key: string, fn: () => Promise<T>): Promise<T> {
    await this.waitForLimit(key);
    return fn();
  }

  /**
   * 重置特定键的限制
   */
  reset(key: string): void {
    const bucket = this.buckets.get(key);
    if (bucket) {
      bucket.reset();
    }
  }

  /**
   * 清除所有限制
   */
  clear(): void {
    this.buckets.clear();
  }

  /**
   * 获取或创建令牌桶
   */
  private getBucket(key: string): TokenBucket {
    let bucket = this.buckets.get(key);

    if (!bucket) {
      // 每分钟的请求数转换为每秒的令牌补充率
      const refillRate = this.config.requestsPerMinute / 60;
      bucket = new TokenBucket(
        this.config.requestsPerMinute,
        refillRate,
        1000
      );
      this.buckets.set(key, bucket);
    }

    return bucket;
  }
}

// ============================================================================
// 全局速率限制器实例
// ============================================================================

let globalRateLimiter: RateLimiter | null = null;

export function getRateLimiter(config?: RateLimitConfig): RateLimiter {
  if (!globalRateLimiter && config) {
    globalRateLimiter = new RateLimiter(config);
  }

  if (!globalRateLimiter) {
    // 默认配置：每分钟 60 个请求
    globalRateLimiter = new RateLimiter({
      requestsPerMinute: 60,
    });
  }

  return globalRateLimiter;
}

export function setRateLimiter(limiter: RateLimiter): void {
  globalRateLimiter = limiter;
}

// ============================================================================
// 按提供商的速率限制
// ============================================================================

export class ProviderRateLimiter {
  private limiters = new Map<string, RateLimiter>();

  /**
   * 为提供商设置速率限制
   */
  setProviderLimit(provider: string, config: RateLimitConfig): void {
    this.limiters.set(provider, new RateLimiter(config));
  }

  /**
   * 检查提供商的速率限制
   */
  async checkProviderLimit(provider: string): Promise<RateLimitStatus> {
    const limiter = this.limiters.get(provider);

    if (!limiter) {
      // 没有配置限制，允许通过
      return {
        remaining: Infinity,
        resetAt: Date.now(),
        isLimited: false,
      };
    }

    return limiter.checkLimit(provider);
  }

  /**
   * 等待提供商的速率限制
   */
  async waitForProviderLimit(provider: string): Promise<void> {
    const limiter = this.limiters.get(provider);

    if (limiter) {
      await limiter.waitForLimit(provider);
    }
  }

  /**
   * 执行带提供商速率限制的函数
   */
  async executeWithProviderLimit<T>(
    provider: string,
    fn: () => Promise<T>
  ): Promise<T> {
    await this.waitForProviderLimit(provider);
    return fn();
  }

  /**
   * 重置提供商的限制
   */
  resetProvider(provider: string): void {
    const limiter = this.limiters.get(provider);
    if (limiter) {
      limiter.reset(provider);
    }
  }

  /**
   * 清除所有提供商的限制
   */
  clear(): void {
    this.limiters.clear();
  }
}

// ============================================================================
// 全局提供商速率限制器
// ============================================================================

let globalProviderLimiter: ProviderRateLimiter | null = null;

export function getProviderRateLimiter(): ProviderRateLimiter {
  if (!globalProviderLimiter) {
    globalProviderLimiter = new ProviderRateLimiter();

    // 设置默认的提供商限制
    // 文本提供商
    globalProviderLimiter.setProviderLimit('gemini', {
      requestsPerMinute: 60,
    });
    globalProviderLimiter.setProviderLimit('openai', {
      requestsPerMinute: 60,
    });
    globalProviderLimiter.setProviderLimit('claude', {
      requestsPerMinute: 50,
    });
    globalProviderLimiter.setProviderLimit('ollama', {
      requestsPerMinute: 120, // 本地服务，更宽松的限制
    });

    // 图片提供商
    globalProviderLimiter.setProviderLimit('stable-diffusion', {
      requestsPerMinute: 30, // 本地 SD 较慢，限制并发
    });
    globalProviderLimiter.setProviderLimit('banana', {
      requestsPerMinute: 20, // 云端服务，较保守的限制
    });
    globalProviderLimiter.setProviderLimit('dicebear', {
      requestsPerMinute: 100, // 公共 API，较宽松
    });
  }

  return globalProviderLimiter;
}

export function setProviderRateLimiter(limiter: ProviderRateLimiter): void {
  globalProviderLimiter = limiter;
}

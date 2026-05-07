// admin-api/modules/rateLimit/types.ts — depth: src/apps/admin-api/modules/rateLimit

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterMs: number;
}

export interface ScopeConfig {
  capacity: number;
  /** Tokens added per second. e.g. 30/60 = 0.5 for "30 per minute". */
  refillPerSecond: number;
}

export interface RateLimiter {
  readonly mode: 'memory' | 'redis';
  /** Try to consume `tokens` from `userId`'s bucket within `scope`. */
  tryConsume(scope: string, userId: string, tokens?: number): Promise<RateLimitResult>;
  /** Best-effort cleanup; safe to call multiple times. */
  close(): Promise<void>;
}

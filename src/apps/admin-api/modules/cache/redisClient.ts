// @ts-nocheck — TODO(adr-0011): incremental TS tightening, see ADR-0011 §C2
// admin-api/modules/cache/redisClient.ts — depth: src/apps/admin-api/modules/cache

import Redis from 'ioredis';

export interface CacheClient {
  enabled: boolean;
  mode: 'memory' | 'redis';
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown, ttlSeconds?: number): Promise<boolean>;
  del(key: string): Promise<boolean>;
  health(): Promise<{ ok: boolean; mode: 'memory' | 'redis'; pong?: string; detail?: string }>;
  close(): Promise<boolean>;
}

interface MemoryEntry {
  value: unknown;
  expiresAt: number;
}

const memoryStore = new Map<string, MemoryEntry>();

function nowTs(): number {
  return Date.now();
}

function normalizeKey(key: unknown): string {
  return String(key || '').trim();
}

function namespaceKey(namespace: string, key: unknown): string {
  const normalized = normalizeKey(key);
  if (!normalized) return '';
  if (!namespace) return normalized;
  return `${namespace}:${normalized}`;
}

function withMemoryFallback(namespace = 'sanctuary'): CacheClient {
  return {
    enabled: false,
    mode: 'memory',
    async get(key: string) {
      const namespaced = namespaceKey(namespace, key);
      const current = memoryStore.get(namespaced);
      if (!current) return null;
      if (current.expiresAt && current.expiresAt <= nowTs()) {
        memoryStore.delete(namespaced);
        return null;
      }
      return current.value;
    },
    async set(key: string, value: unknown, ttlSeconds = 0) {
      const namespaced = namespaceKey(namespace, key);
      memoryStore.set(namespaced, {
        value,
        expiresAt: ttlSeconds > 0 ? nowTs() + ttlSeconds * 1000 : 0,
      });
      return true;
    },
    async del(key: string) {
      const namespaced = namespaceKey(namespace, key);
      memoryStore.delete(namespaced);
      return true;
    },
    async health() {
      return { ok: true, mode: 'memory' };
    },
    async close() {
      return true;
    },
  };
}

export function createRedisClient(): CacheClient {
  const redisUrl = String(process.env.REDIS_URL || '').trim();
  const namespace = String(process.env.REDIS_NAMESPACE || 'sanctuary').trim();

  if (!redisUrl) {
    return withMemoryFallback(namespace);
  }

  const redis = new Redis(redisUrl, {
    maxRetriesPerRequest: 2,
    enableReadyCheck: true,
    lazyConnect: true,
  });

  redis.on('error', (error: Error | unknown) => {
    console.error('[redis] error:', error instanceof Error ? error.message : String(error));
  });

  async function ensureConnected(): Promise<void> {
    if (redis.status === 'ready' || redis.status === 'connect') {
      return;
    }
    await redis.connect();
  }

  return {
    enabled: true,
    mode: 'redis',
    async get(key: string) {
      const namespaced = namespaceKey(namespace, key);
      if (!namespaced) return null;
      await ensureConnected();
      return redis.get(namespaced);
    },
    async set(key: string, value: unknown, ttlSeconds = 0) {
      const namespaced = namespaceKey(namespace, key);
      if (!namespaced) return false;
      await ensureConnected();
      if (ttlSeconds > 0) {
        await redis.set(namespaced, String(value), 'EX', Math.max(1, Math.floor(ttlSeconds)));
      } else {
        await redis.set(namespaced, String(value));
      }
      return true;
    },
    async del(key: string) {
      const namespaced = namespaceKey(namespace, key);
      if (!namespaced) return false;
      await ensureConnected();
      await redis.del(namespaced);
      return true;
    },
    async health() {
      try {
        await ensureConnected();
        const pong = await redis.ping();
        return { ok: pong === 'PONG', mode: 'redis', pong };
      } catch (error) {
        return {
          ok: false,
          mode: 'redis',
          detail: error instanceof Error ? error.message : String(error),
        };
      }
    },
    async close() {
      if (redis.status === 'end') return true;
      await redis.quit().catch(() => redis.disconnect());
      return true;
    },
  };
}

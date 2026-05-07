import Redis from 'ioredis';

const memoryStore = new Map();

function nowTs() {
  return Date.now();
}

function normalizeKey(key) {
  return String(key || '').trim();
}

function namespaceKey(namespace, key) {
  const normalized = normalizeKey(key);
  if (!normalized) return '';
  if (!namespace) return normalized;
  return `${namespace}:${normalized}`;
}

function withMemoryFallback(namespace = 'sanctuary') {
  return {
    enabled: false,
    mode: 'memory',
    async get(key) {
      const namespaced = namespaceKey(namespace, key);
      const current = memoryStore.get(namespaced);
      if (!current) return null;
      if (current.expiresAt && current.expiresAt <= nowTs()) {
        memoryStore.delete(namespaced);
        return null;
      }
      return current.value;
    },
    async set(key, value, ttlSeconds = 0) {
      const namespaced = namespaceKey(namespace, key);
      memoryStore.set(namespaced, {
        value,
        expiresAt: ttlSeconds > 0 ? nowTs() + ttlSeconds * 1000 : 0,
      });
      return true;
    },
    async del(key) {
      const namespaced = namespaceKey(namespace, key);
      memoryStore.delete(namespaced);
      return true;
    },
    async health() {
      return {
        ok: true,
        mode: 'memory',
      };
    },
    async close() {
      return true;
    },
  };
}

export function createRedisClient() {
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

  redis.on('error', (error) => {
    console.error('[redis] error:', error instanceof Error ? error.message : String(error));
  });

  async function ensureConnected() {
    if (redis.status === 'ready' || redis.status === 'connect') {
      return;
    }
    await redis.connect();
  }

  return {
    enabled: true,
    mode: 'redis',
    async get(key) {
      const namespaced = namespaceKey(namespace, key);
      if (!namespaced) return null;
      await ensureConnected();
      return redis.get(namespaced);
    },
    async set(key, value, ttlSeconds = 0) {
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
    async del(key) {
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
        return {
          ok: pong === 'PONG',
          mode: 'redis',
          pong,
        };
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

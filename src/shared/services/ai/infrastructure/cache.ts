/**
 * 缓存层实现
 * 支持 IndexedDB 存储，用于缓存 AI 生成结果
 */

// ============================================================================
// 缓存接口
// ============================================================================

export interface CacheEntry<T = any> {
  key: string;
  value: T;
  timestamp: number;
  ttl: number; // Time to live in seconds
  size?: number; // Size in bytes
}

export interface CacheStats {
  hits: number;
  misses: number;
  size: number;
  entries: number;
}

export interface ICache {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttl?: number): Promise<void>;
  has(key: string): Promise<boolean>;
  delete(key: string): Promise<boolean>;
  clear(): Promise<void>;
  getStats(): Promise<CacheStats>;
}

// ============================================================================
// IndexedDB 缓存实现
// ============================================================================

export class IndexedDBCache implements ICache {
  private dbName = 'ai-service-cache';
  private storeName = 'cache-entries';
  private version = 1;
  private db: IDBDatabase | null = null;
  private stats: CacheStats = {
    hits: 0,
    misses: 0,
    size: 0,
    entries: 0,
  };

  constructor(private maxSize: number = 100 * 1024 * 1024) {} // 100MB 默认

  /**
   * 初始化数据库
   */
  private async initDB(): Promise<IDBDatabase> {
    if (this.db) return this.db;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // 创建对象存储
        if (!db.objectStoreNames.contains(this.storeName)) {
          const store = db.createObjectStore(this.storeName, { keyPath: 'key' });
          store.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
    });
  }

  /**
   * 获取缓存值
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      const db = await this.initDB();
      const transaction = db.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);

      return new Promise((resolve, reject) => {
        const request = store.get(key);

        request.onsuccess = () => {
          const entry: CacheEntry<T> | undefined = request.result;

          if (!entry) {
            this.stats.misses++;
            resolve(null);
            return;
          }

          // 检查是否过期
          const now = Date.now();
          const expiresAt = entry.timestamp + entry.ttl * 1000;

          if (now > expiresAt) {
            // 过期，删除并返回 null
            this.delete(key);
            this.stats.misses++;
            resolve(null);
            return;
          }

          this.stats.hits++;
          resolve(entry.value);
        };

        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[Cache] Get error:', error);
      this.stats.misses++;
      return null;
    }
  }

  /**
   * 设置缓存值
   */
  async set<T>(key: string, value: T, ttl: number = 3600): Promise<void> {
    try {
      const db = await this.initDB();

      // 计算大小（粗略估计）
      const size = this.estimateSize(value);

      // 检查是否超过最大大小
      if (size > this.maxSize) {
        console.warn('[Cache] Value too large, skipping cache');
        return;
      }

      // 如果缓存将超过最大大小，清理旧条目
      if (this.stats.size + size > this.maxSize) {
        await this.evictOldEntries(size);
      }

      const entry: CacheEntry<T> = {
        key,
        value,
        timestamp: Date.now(),
        ttl,
        size,
      };

      const transaction = db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);

      return new Promise((resolve, reject) => {
        const request = store.put(entry);

        request.onsuccess = () => {
          this.stats.size += size;
          this.stats.entries++;
          resolve();
        };

        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[Cache] Set error:', error);
    }
  }

  /**
   * 检查键是否存在
   */
  async has(key: string): Promise<boolean> {
    const value = await this.get(key);
    return value !== null;
  }

  /**
   * 删除缓存条目
   */
  async delete(key: string): Promise<boolean> {
    try {
      const db = await this.initDB();
      const transaction = db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);

      return new Promise((resolve, reject) => {
        // 先获取条目以更新统计
        const getRequest = store.get(key);

        getRequest.onsuccess = () => {
          const entry: CacheEntry | undefined = getRequest.result;

          const deleteRequest = store.delete(key);

          deleteRequest.onsuccess = () => {
            if (entry) {
              this.stats.size -= entry.size || 0;
              this.stats.entries--;
            }
            resolve(true);
          };

          deleteRequest.onerror = () => reject(deleteRequest.error);
        };

        getRequest.onerror = () => reject(getRequest.error);
      });
    } catch (error) {
      console.error('[Cache] Delete error:', error);
      return false;
    }
  }

  /**
   * 清空缓存
   */
  async clear(): Promise<void> {
    try {
      const db = await this.initDB();
      const transaction = db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);

      return new Promise((resolve, reject) => {
        const request = store.clear();

        request.onsuccess = () => {
          this.stats = {
            hits: 0,
            misses: 0,
            size: 0,
            entries: 0,
          };
          resolve();
        };

        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[Cache] Clear error:', error);
    }
  }

  /**
   * 获取缓存统计
   */
  async getStats(): Promise<CacheStats> {
    return { ...this.stats };
  }

  /**
   * 清理旧条目以腾出空间
   */
  private async evictOldEntries(neededSize: number): Promise<void> {
    try {
      const db = await this.initDB();
      const transaction = db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const index = store.index('timestamp');

      return new Promise((resolve, reject) => {
        const request = index.openCursor();
        let freedSize = 0;

        request.onsuccess = (event) => {
          const cursor = (event.target as IDBRequest).result;

          if (cursor && freedSize < neededSize) {
            const entry: CacheEntry = cursor.value;
            freedSize += entry.size || 0;
            cursor.delete();
            cursor.continue();
          } else {
            this.stats.size -= freedSize;
            resolve();
          }
        };

        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('[Cache] Eviction error:', error);
    }
  }

  /**
   * 估算值的大小（字节）
   */
  private estimateSize(value: any): number {
    try {
      const json = JSON.stringify(value);
      return new Blob([json]).size;
    } catch {
      return 1024; // 默认 1KB
    }
  }
}

// ============================================================================
// 内存缓存实现（用于测试或后备）
// ============================================================================

export class MemoryCache implements ICache {
  private cache = new Map<string, CacheEntry>();
  private stats: CacheStats = {
    hits: 0,
    misses: 0,
    size: 0,
    entries: 0,
  };

  constructor(private maxSize: number = 50 * 1024 * 1024) {} // 50MB 默认

  async get<T>(key: string): Promise<T | null> {
    const entry = this.cache.get(key);

    if (!entry) {
      this.stats.misses++;
      return null;
    }

    // 检查是否过期
    const now = Date.now();
    const expiresAt = entry.timestamp + entry.ttl * 1000;

    if (now > expiresAt) {
      this.cache.delete(key);
      this.stats.misses++;
      return null;
    }

    this.stats.hits++;
    return entry.value as T;
  }

  async set<T>(key: string, value: T, ttl: number = 3600): Promise<void> {
    const size = this.estimateSize(value);

    if (size > this.maxSize) {
      console.warn('[MemoryCache] Value too large, skipping cache');
      return;
    }

    // 如果超过最大大小，清理旧条目
    if (this.stats.size + size > this.maxSize) {
      this.evictOldEntries(size);
    }

    const entry: CacheEntry<T> = {
      key,
      value,
      timestamp: Date.now(),
      ttl,
      size,
    };

    this.cache.set(key, entry);
    this.stats.size += size;
    this.stats.entries++;
  }

  async has(key: string): Promise<boolean> {
    return (await this.get(key)) !== null;
  }

  async delete(key: string): Promise<boolean> {
    const entry = this.cache.get(key);
    if (entry) {
      this.stats.size -= entry.size || 0;
      this.stats.entries--;
    }
    return this.cache.delete(key);
  }

  async clear(): Promise<void> {
    this.cache.clear();
    this.stats = {
      hits: 0,
      misses: 0,
      size: 0,
      entries: 0,
    };
  }

  async getStats(): Promise<CacheStats> {
    return { ...this.stats };
  }

  private evictOldEntries(neededSize: number): void {
    const entries = Array.from(this.cache.entries()).sort(
      (a, b) => a[1].timestamp - b[1].timestamp,
    );

    let freedSize = 0;
    for (const [key, entry] of entries) {
      if (freedSize >= neededSize) break;
      freedSize += entry.size || 0;
      this.cache.delete(key);
    }

    this.stats.size -= freedSize;
  }

  private estimateSize(value: any): number {
    try {
      const json = JSON.stringify(value);
      return new Blob([json]).size;
    } catch {
      return 1024;
    }
  }
}

// ============================================================================
// 缓存工厂
// ============================================================================

let cacheInstance: ICache | null = null;

export function getCache(): ICache {
  if (!cacheInstance) {
    // 尝试使用 IndexedDB，如果不可用则使用内存缓存
    if (typeof indexedDB !== 'undefined') {
      cacheInstance = new IndexedDBCache();
    } else {
      cacheInstance = new MemoryCache();
    }
  }
  return cacheInstance;
}

export function setCacheInstance(cache: ICache): void {
  cacheInstance = cache;
}

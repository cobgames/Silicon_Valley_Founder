/**
 * 平台工厂 - 根据配置创建平台实例
 */

import type { IPlatform, PlatformConfig } from './types';
import { SupabaseDatabase } from './database/supabase';
import { SupabaseStorage } from './storage/supabase';
import { SupabaseAuth } from './auth/supabase';
import { CnAuth } from './auth/cnAuth';
import { getReleaseRegion } from '@shared/config/releaseRegion';

export class PlatformFactory {
  /**
   * 创建平台实例
   */
  static create(config: PlatformConfig): IPlatform {
    if (config.backend === 'supabase') {
      return this.createSupabasePlatform(config);
    }

    if (config.backend === 'postgres') {
      return this.createPostgresPlatform(config);
    }

    throw new Error(`Unsupported backend: ${config.backend}`);
  }

  /**
   * 创建 Supabase 平台实例
   */
  private static createSupabasePlatform(config: PlatformConfig): IPlatform {
    if (!config.supabase) {
      throw new Error('Supabase configuration is required');
    }

    const { url, anonKey } = config.supabase;

    const authStrategy = config.authStrategy || 'supabase';
    return {
      type: config.type,
      database: new SupabaseDatabase(url, anonKey),
      storage: new SupabaseStorage(url, anonKey),
      auth: authStrategy === 'cn' ? new CnAuth() : new SupabaseAuth(url, anonKey),
    };
  }

  private static createPostgresPlatform(config: PlatformConfig): IPlatform {
    const authStrategy = config.authStrategy || 'cn';
    const unsupported = (name: string): Promise<never> => {
      return Promise.reject(
        new Error(`${name} is not available in postgres mode. Use server APIs instead.`),
      );
    };

    return {
      type: config.type,
      database: {
        getUser: () => unsupported('database.getUser'),
        getUserByEmail: () => unsupported('database.getUserByEmail'),
        createUser: () => unsupported('database.createUser'),
        updateUser: () => unsupported('database.updateUser'),
        deleteUser: () => unsupported('database.deleteUser'),
        getGame: () => unsupported('database.getGame'),
        listGames: () => unsupported('database.listGames'),
        createGame: () => unsupported('database.createGame'),
        updateGame: () => unsupported('database.updateGame'),
        deleteGame: () => unsupported('database.deleteGame'),
        getContent: () => unsupported('database.getContent'),
        listContent: () => unsupported('database.listContent'),
        createContent: () => unsupported('database.createContent'),
        deleteContent: () => unsupported('database.deleteContent'),
      },
      storage: {
        upload: () => unsupported('storage.upload'),
        download: () => unsupported('storage.download'),
        delete: () => unsupported('storage.delete'),
        getUrl: () => unsupported('storage.getUrl'),
        list: () => unsupported('storage.list'),
      },
      auth:
        authStrategy === 'supabase'
          ? (() => {
              if (!config.supabase?.url || !config.supabase?.anonKey) {
                throw new Error('Supabase config is required when authStrategy=supabase');
              }
              return new SupabaseAuth(config.supabase.url, config.supabase.anonKey);
            })()
          : new CnAuth(),
    };
  }

  /**
   * 从环境变量创建平台实例
   */
  static createFromEnv(): IPlatform {
    const region = getReleaseRegion();
    const authStrategy = ((import.meta.env.VITE_AUTH_STRATEGY as string | undefined) ||
      (region === 'cn' ? 'cn' : 'supabase')) as 'supabase' | 'cn';
    const config: PlatformConfig = {
      type: (import.meta.env.VITE_PLATFORM_TYPE || 'web') as 'web' | 'mobile' | 'desktop',
      backend: (import.meta.env.VITE_BACKEND_TYPE || 'supabase') as 'supabase' | 'postgres',
      region,
      authStrategy,
      supabase: {
        url: import.meta.env.VITE_SUPABASE_URL || '',
        anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
      },
    };

    // 验证配置
    if (config.backend === 'supabase') {
      if (!config.supabase?.url || !config.supabase?.anonKey) {
        throw new Error(
          'Missing Supabase configuration. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local',
        );
      }
    }

    return this.create(config);
  }
}

// ============================================================================
// 全局平台实例（单例模式）
// ============================================================================

let platformInstance: IPlatform | null = null;

/**
 * 获取全局平台实例
 */
export function getPlatform(): IPlatform {
  if (!platformInstance) {
    platformInstance = PlatformFactory.createFromEnv();
  }
  return platformInstance;
}

/**
 * 设置全局平台实例（用于测试或自定义配置）
 */
export function setPlatform(platform: IPlatform): void {
  platformInstance = platform;
}

/**
 * 重置全局平台实例
 */
export function resetPlatform(): void {
  platformInstance = null;
}

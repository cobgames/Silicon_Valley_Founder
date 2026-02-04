/**
 * 平台工厂 - 根据配置创建平台实例
 */

import type { IPlatform, PlatformConfig } from './types';
import { SupabaseDatabase } from './database/supabase';
import { SupabaseStorage } from './storage/supabase';
import { SupabaseAuth } from './auth/supabase';

export class PlatformFactory {
  /**
   * 创建平台实例
   */
  static create(config: PlatformConfig): IPlatform {
    if (config.backend === 'supabase') {
      return this.createSupabasePlatform(config);
    }

    // 未来支持其他后端
    // if (config.backend === 'postgres') {
    //   return this.createPostgresPlatform(config);
    // }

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

    return {
      type: config.type,
      database: new SupabaseDatabase(url, anonKey),
      storage: new SupabaseStorage(url, anonKey),
      auth: new SupabaseAuth(url, anonKey),
    };
  }

  /**
   * 从环境变量创建平台实例
   */
  static createFromEnv(): IPlatform {
    const config: PlatformConfig = {
      type: (import.meta.env.VITE_PLATFORM_TYPE || 'web') as 'web' | 'mobile' | 'desktop',
      backend: (import.meta.env.VITE_BACKEND_TYPE || 'supabase') as 'supabase' | 'postgres',
      supabase: {
        url: import.meta.env.VITE_SUPABASE_URL || '',
        anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
      },
    };

    // 验证配置
    if (config.backend === 'supabase') {
      if (!config.supabase?.url || !config.supabase?.anonKey) {
        throw new Error(
          'Missing Supabase configuration. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local'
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

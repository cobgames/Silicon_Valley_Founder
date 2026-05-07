/**
 * Configuration management for AI services
 * Supports environment variables, config files, and project-level overrides
 */

import type { TextProviderType, ImageProviderType, ProviderConfig, RateLimitConfig } from './types';

// ============================================================================
// Configuration Interfaces
// ============================================================================

export interface AIConfig {
  text: {
    defaultProvider: TextProviderType;
    providers: {
      gemini?: ProviderConfig;
      openai?: ProviderConfig;
      ollama?: ProviderConfig;
      claude?: ProviderConfig;
    };
  };

  image: {
    defaultProvider: ImageProviderType;
    providers: {
      gemini?: ProviderConfig;
      'stable-diffusion'?: ProviderConfig;
      banana?: ProviderConfig;
      dicebear?: ProviderConfig;
    };
  };

  cache: {
    enabled: boolean;
    ttl: number; // seconds
    storage: 'memory' | 'localStorage' | 'indexedDB';
  };

  retry: {
    maxAttempts: number;
    backoffMs: number;
    backoffMultiplier: number;
  };

  rateLimit: {
    enabled: boolean;
    requestsPerMinute: number;
  };

  storage: {
    basePath: string;
    maxFileSize: number;
    retentionDays: number;
    cleanupEnabled: boolean;
  };
}

export interface ProjectConfig {
  promptModel?: string;
  imageModel?: string;
  textProvider?: TextProviderType;
  imageProvider?: ImageProviderType;
}

// ============================================================================
// Default Configuration
// ============================================================================

function getDefaultConfig(): AIConfig {
  return {
    text: {
      defaultProvider: 'gemini',
      providers: {
        gemini: {
          model: 'gemini-1.5-flash',
          timeout: 30000,
        },
        openai: {
          model: 'gpt-4',
          timeout: 30000,
        },
        ollama: {
          baseUrl: 'http://localhost:11434',
          model: 'llama2',
          timeout: 60000,
        },
        claude: {
          model: 'claude-3-5-sonnet-20241022',
          timeout: 30000,
        },
      },
    },

    image: {
      defaultProvider: 'gemini',
      providers: {
        gemini: {
          model: 'gemini-3-pro-image-preview',
          timeout: 60000,
        },
        'stable-diffusion': {
          baseUrl: 'http://localhost:7860',
          timeout: 120000,
        },
        banana: {
          timeout: 120000,
        },
        dicebear: {
          style: 'avataaars',
        },
      },
    },

    cache: {
      enabled: true,
      ttl: 3600, // 1 hour
      storage: 'indexedDB',
    },

    retry: {
      maxAttempts: 3,
      backoffMs: 1000,
      backoffMultiplier: 2,
    },

    rateLimit: {
      enabled: true,
      requestsPerMinute: 60,
    },

    storage: {
      basePath: 'Assets/generated',
      maxFileSize: 10 * 1024 * 1024, // 10MB
      retentionDays: 30,
      cleanupEnabled: true,
    },
  };
}

// ============================================================================
// Environment Variable Loading
// ============================================================================

/**
 * 是否运行在浏览器环境
 */
function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

/**
 * 是否为敏感凭证类变量名（凡是这类变量都不允许在浏览器侧读取）。
 * 见 ADR-0002：AI Key 仅服务端持有。
 */
function isSensitiveEnvKey(key: string): boolean {
  return /(_API_KEY|_SECRET|_TOKEN|_PASSWORD)$/i.test(key);
}

let warnedBrowserSensitiveAccess = false;

/**
 * 获取环境变量（兼容浏览器和 Node.js）。
 *
 * 安全约束（ADR-0002）：
 * - 浏览器环境读取任何 `*_API_KEY` / `*_SECRET` / `*_TOKEN` / `*_PASSWORD` 一律返回 `undefined`，
 *   并发出一次性警告。客户端必须通过 admin-api 代理（/api/ai/*）使用 AI 能力。
 * - Node.js 环境保持原状。
 */
function getEnv(key: string): string | undefined {
  // Node.js 环境
  if (typeof process !== 'undefined' && process.env) {
    return process.env[key];
  }
  // 浏览器环境（Vite）
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    if (isBrowser() && isSensitiveEnvKey(key)) {
      if (!warnedBrowserSensitiveAccess) {
        console.warn(
          `[ai/config] 拒绝在浏览器读取敏感变量 "${key}"。请通过 admin-api 代理调用 AI（参见 docs/architecture/adr/0002-ai-key-server-side-only.md）。`,
        );
        warnedBrowserSensitiveAccess = true;
      }
      return undefined;
    }
    return import.meta.env[key] as string | undefined;
  }
  return undefined;
}

function loadFromEnv(): Partial<AIConfig> {
  const config: Partial<AIConfig> = {
    text: {
      defaultProvider: (getEnv('AI_TEXT_PROVIDER') as TextProviderType) || 'gemini',
      providers: {},
    },
    image: {
      defaultProvider: (getEnv('AI_IMAGE_PROVIDER') as ImageProviderType) || 'gemini',
      providers: {},
    },
  };

  // Gemini configuration
  if (getEnv('GEMINI_API_KEY')) {
    config.text!.providers!.gemini = {
      apiKey: getEnv('GEMINI_API_KEY'),
      model: getEnv('GEMINI_TEXT_MODEL') || 'gemini-1.5-flash',
    };
    config.image!.providers!.gemini = {
      apiKey: getEnv('GEMINI_API_KEY'),
      model: getEnv('GEMINI_IMAGE_MODEL') || 'gemini-3-pro-image-preview',
    };
  }

  // OpenAI configuration
  if (getEnv('OPENAI_API_KEY')) {
    config.text!.providers!.openai = {
      apiKey: getEnv('OPENAI_API_KEY'),
      model: getEnv('OPENAI_MODEL') || 'gpt-4',
      baseUrl: getEnv('OPENAI_BASE_URL'),
    };
  }

  // Ollama configuration
  if (getEnv('OLLAMA_BASE_URL')) {
    config.text!.providers!.ollama = {
      baseUrl: getEnv('OLLAMA_BASE_URL'),
      model: getEnv('OLLAMA_MODEL') || 'llama2',
    };
  }

  // Claude configuration
  if (getEnv('CLAUDE_API_KEY')) {
    config.text!.providers!.claude = {
      apiKey: getEnv('CLAUDE_API_KEY'),
      model: getEnv('CLAUDE_MODEL') || 'claude-3-5-sonnet-20241022',
    };
  }

  // Stable Diffusion configuration
  if (getEnv('SD_BASE_URL')) {
    config.image!.providers!['stable-diffusion'] = {
      baseUrl: getEnv('SD_BASE_URL'),
      apiKey: getEnv('SD_API_KEY'),
    };
  }

  // Banana configuration
  if (getEnv('BANANA_API_KEY')) {
    config.image!.providers!.banana = {
      apiKey: getEnv('BANANA_API_KEY'),
      modelKey: getEnv('BANANA_MODEL_KEY'),
    };
  }

  return config;
}

// ============================================================================
// Configuration State
// ============================================================================

let globalConfig: AIConfig;
const projectConfigs = new Map<string, ProjectConfig>();

// ============================================================================
// Configuration Management Functions
// ============================================================================

/**
 * Deep merge utility
 */
function deepMerge<T extends Record<string, any>>(target: T, ...sources: Partial<T>[]): T {
  const result = { ...target };

  for (const source of sources) {
    for (const key in source) {
      const sourceValue = source[key];
      const targetValue = result[key];

      if (
        sourceValue &&
        typeof sourceValue === 'object' &&
        !Array.isArray(sourceValue) &&
        targetValue &&
        typeof targetValue === 'object' &&
        !Array.isArray(targetValue)
      ) {
        result[key] = deepMerge(targetValue, sourceValue);
      } else if (sourceValue !== undefined) {
        result[key] = sourceValue as any;
      }
    }
  }

  return result;
}

/**
 * Load configuration from file (if exists)
 */
async function loadConfigFile(path: string): Promise<Partial<AIConfig>> {
  try {
    const response = await fetch(path);
    if (response.ok) {
      return await response.json();
    }
  } catch (error) {
    // File doesn't exist or can't be loaded, that's okay
  }
  return {};
}

/**
 * Initialize configuration
 */
export async function initializeConfig(): Promise<AIConfig> {
  const defaults = getDefaultConfig();
  const fileConfig = await loadConfigFile('.ai-config.json');
  const envConfig = loadFromEnv();

  globalConfig = deepMerge(defaults, fileConfig, envConfig);

  // 初始化基础设施组件
  await initializeInfrastructure(globalConfig);

  return globalConfig;
}

/**
 * Initialize infrastructure components
 */
async function initializeInfrastructure(config: AIConfig): Promise<void> {
  // 初始化缓存
  if (config.cache.enabled) {
    const { getCache } = await import('./infrastructure/cache');
    const cache = getCache();
    console.log('[AI Config] Cache initialized');
  }

  // 初始化速率限制
  if (config.rateLimit.enabled) {
    const { getProviderRateLimiter } = await import('./infrastructure/rateLimit');
    const limiter = getProviderRateLimiter();
    console.log('[AI Config] Rate limiter initialized');
  }

  // 初始化任务队列
  const { getTaskQueue } = await import('./infrastructure/queue');
  const queue = getTaskQueue(3); // 默认并发数为 3
  console.log('[AI Config] Task queue initialized');
}

/**
 * Get current global configuration
 */
export function getConfig(): AIConfig {
  if (!globalConfig) {
    // Initialize synchronously with defaults and env
    const defaults = getDefaultConfig();
    const envConfig = loadFromEnv();
    globalConfig = deepMerge(defaults, envConfig);
  }
  return globalConfig;
}

/**
 * Update global configuration
 */
export function updateConfig(updates: Partial<AIConfig>): void {
  globalConfig = deepMerge(getConfig(), updates);
}

/**
 * Set global configuration (alias for updateConfig)
 */
export function setConfig(updates: Partial<AIConfig>): void {
  updateConfig(updates);
}

/**
 * Set project-specific configuration
 */
export function setProjectConfig(projectId: string, config: ProjectConfig): void {
  projectConfigs.set(projectId, config);
}

/**
 * Get project-specific configuration
 */
export function getProjectConfig(projectId: string): ProjectConfig | undefined {
  return projectConfigs.get(projectId);
}

/**
 * Get effective configuration for a project
 */
export function getEffectiveConfig(projectId?: string): AIConfig {
  const config = getConfig();

  if (!projectId) {
    return config;
  }

  const projectConfig = getProjectConfig(projectId);
  if (!projectConfig) {
    return config;
  }

  // Apply project overrides
  const effectiveConfig = { ...config };

  if (projectConfig.textProvider) {
    effectiveConfig.text.defaultProvider = projectConfig.textProvider;
  }

  if (projectConfig.imageProvider) {
    effectiveConfig.image.defaultProvider = projectConfig.imageProvider;
  }

  if (
    projectConfig.promptModel &&
    effectiveConfig.text.providers[effectiveConfig.text.defaultProvider]
  ) {
    effectiveConfig.text.providers[effectiveConfig.text.defaultProvider]!.model =
      projectConfig.promptModel;
  }

  if (
    projectConfig.imageModel &&
    effectiveConfig.image.providers[effectiveConfig.image.defaultProvider]
  ) {
    effectiveConfig.image.providers[effectiveConfig.image.defaultProvider]!.model =
      projectConfig.imageModel;
  }

  return effectiveConfig;
}

// ============================================================================
// Provider Selection
// ============================================================================

/**
 * Set default text provider
 */
export function setTextProvider(provider: TextProviderType): void {
  const config = getConfig();
  config.text.defaultProvider = provider;
}

/**
 * Set default image provider
 */
export function setImageProvider(provider: ImageProviderType): void {
  const config = getConfig();
  config.image.defaultProvider = provider;
}

/**
 * Get text provider configuration
 */
export function getTextProviderConfig(
  provider?: TextProviderType,
  projectId?: string,
): ProviderConfig | undefined {
  const config = getEffectiveConfig(projectId);
  const providerType = provider || config.text.defaultProvider;
  return config.text.providers[providerType];
}

/**
 * Get image provider configuration
 */
export function getImageProviderConfig(
  provider?: ImageProviderType,
  projectId?: string,
): ProviderConfig | undefined {
  const config = getEffectiveConfig(projectId);
  const providerType = provider || config.image.defaultProvider;
  return config.image.providers[providerType];
}

// ============================================================================
// Validation
// ============================================================================

/**
 * Validate provider configuration
 */
export function validateProviderConfig(
  providerType: TextProviderType | ImageProviderType,
  config?: ProviderConfig,
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!config) {
    errors.push(`No configuration found for provider: ${providerType}`);
    return { valid: false, errors };
  }

  // Check for required API keys
  const requiresApiKey = ['gemini', 'openai', 'claude', 'banana'];
  if (requiresApiKey.includes(providerType) && !config.apiKey) {
    errors.push(`Missing API key for provider: ${providerType}`);
  }

  // Check for required base URLs
  const requiresBaseUrl = ['ollama', 'stable-diffusion'];
  if (requiresBaseUrl.includes(providerType) && !config.baseUrl) {
    errors.push(`Missing base URL for provider: ${providerType}`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validate entire configuration
 */
export function validateConfig(config: AIConfig): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Validate default text provider
  const textProviderConfig = config.text.providers[config.text.defaultProvider];
  const textValidation = validateProviderConfig(config.text.defaultProvider, textProviderConfig);
  errors.push(...textValidation.errors);

  // Validate default image provider
  const imageProviderConfig = config.image.providers[config.image.defaultProvider];
  const imageValidation = validateProviderConfig(config.image.defaultProvider, imageProviderConfig);
  errors.push(...imageValidation.errors);

  return {
    valid: errors.length === 0,
    errors,
  };
}

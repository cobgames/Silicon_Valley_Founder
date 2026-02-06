/**
 * Core type definitions for AI service layer
 */

// ============================================================================
// Provider Types
// ============================================================================

export type TextProviderType = 'gemini' | 'openai' | 'ollama' | 'claude';
export type ImageProviderType = 'gemini' | 'stable-diffusion' | 'banana' | 'dicebear';

export interface ProviderConfig {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  modelKey?: string; // For Banana provider
  style?: string; // For DiceBear provider
  timeout?: number;
  [key: string]: any;
}

// ============================================================================
// Text Generation Types
// ============================================================================

export interface TextGenerationRequest {
  prompt: string;
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  format?: 'text' | 'json';
  schema?: any; // JSON schema for structured output
}

export interface TextGenerationResponse {
  text: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  metadata?: Record<string, any>;
}

export interface TextProviderCapabilities {
  supportsStreaming: boolean;
  supportsJsonMode: boolean;
  maxTokens: number;
}

// ============================================================================
// Image Generation Types
// ============================================================================

export type AspectRatio = '1:1' | '3:4' | '9:16' | '16:9';

export interface ImageGenerationRequest {
  prompt: string;
  negativePrompt?: string;
  width?: number;
  height?: number;
  aspectRatio?: AspectRatio | string;
  numImages?: number;
  style?: string;
  seed?: number;
  params?: Record<string, unknown>;
}

export interface GeneratedImage {
  url?: string;        // URL for remote images
  base64?: string;     // Base64 for inline images
  width: number;
  height: number;
  seed?: number;
}

export interface ImageGenerationResponse {
  images: GeneratedImage[];
  metadata?: {
    model: string;
    revisedPrompt?: string;
    safetyRating?: string;
    [key: string]: any; // Allow additional provider-specific metadata
  };
}

export interface ImageProviderCapabilities {
  supportsNegativePrompt: boolean;
  supportsAspectRatio: boolean;
  supportsBatch: boolean;
  maxBatchSize: number;
}

// ============================================================================
// Retry and Error Handling Types
// ============================================================================

export interface RetryOptions {
  maxAttempts?: number;
  backoffMs?: number;
  backoffMultiplier?: number;
  shouldRetry?: (error: any) => boolean;
}

export interface CacheOptions {
  ttl?: number; // Time to live in seconds
  key?: string; // Custom cache key
}

// ============================================================================
// Task Queue Types
// ============================================================================

export type TaskStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
export type TaskPriority = 'low' | 'normal' | 'high';

export interface Task<T = any> {
  id: string;
  type: string;
  status: TaskStatus;
  priority: TaskPriority;
  request: T;
  result?: any;
  error?: Error;
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  retries: number;
}

// ============================================================================
// Rate Limiting Types
// ============================================================================

export interface RateLimitConfig {
  requestsPerMinute: number;
  requestsPerHour?: number;
  requestsPerDay?: number;
}

export interface RateLimitStatus {
  remaining: number;
  resetAt: number;
  isLimited: boolean;
}

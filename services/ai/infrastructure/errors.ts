/**
 * Custom error types for AI service layer
 */

// ============================================================================
// Base Error Class
// ============================================================================

export class AIServiceError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly provider?: string,
    public readonly cause?: Error
  ) {
    super(message);
    this.name = 'AIServiceError';
    Object.setPrototypeOf(this, AIServiceError.prototype);
  }
}

// ============================================================================
// Configuration Errors
// ============================================================================

export class ConfigurationError extends AIServiceError {
  constructor(message: string, provider?: string, cause?: Error) {
    super(message, 'CONFIGURATION_ERROR', provider, cause);
    this.name = 'ConfigurationError';
  }
}

export class MissingAPIKeyError extends ConfigurationError {
  constructor(provider: string) {
    super(`Missing API key for provider: ${provider}`, provider);
    this.name = 'MissingAPIKeyError';
  }
}

export class InvalidConfigError extends ConfigurationError {
  constructor(message: string, provider?: string) {
    super(message, provider);
    this.name = 'InvalidConfigError';
  }
}

// ============================================================================
// Provider Errors
// ============================================================================

export class ProviderError extends AIServiceError {
  constructor(
    message: string,
    provider: string,
    public readonly statusCode?: number,
    cause?: Error
  ) {
    super(message, 'PROVIDER_ERROR', provider, cause);
    this.name = 'ProviderError';
  }
}

export class ProviderNotFoundError extends ProviderError {
  constructor(provider: string) {
    super(`Provider not found: ${provider}`, provider);
    this.name = 'ProviderNotFoundError';
  }
}

export class ProviderUnavailableError extends ProviderError {
  constructor(provider: string, cause?: Error) {
    super(`Provider unavailable: ${provider}`, provider, undefined, cause);
    this.name = 'ProviderUnavailableError';
  }
}

// ============================================================================
// API Errors
// ============================================================================

export class APIError extends AIServiceError {
  constructor(
    message: string,
    provider: string,
    public readonly statusCode: number,
    public readonly response?: any,
    cause?: Error
  ) {
    super(message, 'API_ERROR', provider, cause);
    this.name = 'APIError';
  }
}

export class RateLimitError extends APIError {
  constructor(
    provider: string,
    public readonly retryAfter?: number,
    response?: any
  ) {
    super(
      `Rate limit exceeded for provider: ${provider}`,
      provider,
      429,
      response
    );
    this.name = 'RateLimitError';
  }
}

export class QuotaExceededError extends APIError {
  constructor(provider: string, response?: any) {
    super(
      `Quota exceeded for provider: ${provider}`,
      provider,
      429,
      response
    );
    this.name = 'QuotaExceededError';
  }
}

export class AuthenticationError extends APIError {
  constructor(provider: string, response?: any) {
    super(
      `Authentication failed for provider: ${provider}`,
      provider,
      401,
      response
    );
    this.name = 'AuthenticationError';
  }
}

// ============================================================================
// Generation Errors
// ============================================================================

export class GenerationError extends AIServiceError {
  constructor(
    message: string,
    public readonly stage: 'prompt' | 'image' | 'postprocess',
    provider?: string,
    cause?: Error
  ) {
    super(message, 'GENERATION_ERROR', provider, cause);
    this.name = 'GenerationError';
  }
}

export class PromptGenerationError extends GenerationError {
  constructor(message: string, provider?: string, cause?: Error) {
    super(message, 'prompt', provider, cause);
    this.name = 'PromptGenerationError';
  }
}

export class ImageGenerationError extends GenerationError {
  constructor(message: string, provider?: string, cause?: Error) {
    super(message, 'image', provider, cause);
    this.name = 'ImageGenerationError';
  }
}

export class PostProcessingError extends GenerationError {
  constructor(message: string, cause?: Error) {
    super(message, 'postprocess', undefined, cause);
    this.name = 'PostProcessingError';
  }
}

// ============================================================================
// Content Safety Errors
// ============================================================================

export class ContentSafetyError extends AIServiceError {
  constructor(
    message: string,
    public readonly reason: string,
    provider?: string
  ) {
    super(message, 'CONTENT_SAFETY_ERROR', provider);
    this.name = 'ContentSafetyError';
  }
}

export class ContentFilteredError extends ContentSafetyError {
  constructor(reason: string, provider?: string) {
    super(
      `Content was filtered: ${reason}`,
      reason,
      provider
    );
    this.name = 'ContentFilteredError';
  }
}

// ============================================================================
// Storage Errors
// ============================================================================

export class StorageError extends AIServiceError {
  constructor(message: string, cause?: Error) {
    super(message, 'STORAGE_ERROR', undefined, cause);
    this.name = 'StorageError';
  }
}

export class FileNotFoundError extends StorageError {
  constructor(path: string) {
    super(`File not found: ${path}`);
    this.name = 'FileNotFoundError';
  }
}

export class FileWriteError extends StorageError {
  constructor(path: string, cause?: Error) {
    super(`Failed to write file: ${path}`, cause);
    this.name = 'FileWriteError';
  }
}

// ============================================================================
// Timeout Errors
// ============================================================================

export class TimeoutError extends AIServiceError {
  constructor(
    message: string,
    public readonly timeoutMs: number,
    provider?: string
  ) {
    super(message, 'TIMEOUT_ERROR', provider);
    this.name = 'TimeoutError';
  }
}

// ============================================================================
// Validation Errors
// ============================================================================

export class ValidationError extends AIServiceError {
  constructor(
    message: string,
    public readonly field?: string,
    public readonly value?: any
  ) {
    super(message, 'VALIDATION_ERROR');
    this.name = 'ValidationError';
  }
}

// ============================================================================
// Error Utilities
// ============================================================================

/**
 * Check if an error is retryable
 */
export function isRetryableError(error: any): boolean {
  if (error instanceof RateLimitError) return true;
  if (error instanceof TimeoutError) return true;
  if (error instanceof ProviderUnavailableError) return true;

  if (error instanceof APIError) {
    // Retry on 5xx errors
    return error.statusCode >= 500 && error.statusCode < 600;
  }

  return false;
}

/**
 * Extract retry delay from error
 */
export function getRetryDelay(error: any): number | undefined {
  if (error instanceof RateLimitError) {
    return error.retryAfter;
  }
  return undefined;
}

/**
 * Convert unknown error to AIServiceError
 */
export function normalizeError(error: any, provider?: string): AIServiceError {
  if (error instanceof AIServiceError) {
    return error;
  }

  if (error instanceof Error) {
    return new AIServiceError(
      error.message,
      'UNKNOWN_ERROR',
      provider,
      error
    );
  }

  return new AIServiceError(
    String(error),
    'UNKNOWN_ERROR',
    provider
  );
}

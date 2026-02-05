/**
 * Public API exports for AI services
 */

// ============================================================================
// Configuration
// ============================================================================

export {
  initializeConfig,
  getConfig,
  updateConfig,
  setConfig,
  setProjectConfig,
  getProjectConfig,
  setTextProvider,
  setImageProvider,
  validateConfig,
  validateProviderConfig,
} from './config';

export type {
  AIConfig,
  ProjectConfig,
} from './config';

// ============================================================================
// Types
// ============================================================================

export type {
  TextProviderType,
  ImageProviderType,
  TextGenerationRequest,
  TextGenerationResponse,
  ImageGenerationRequest,
  ImageGenerationResponse,
  AspectRatio,
} from './types';

export type {
  AssetType,
  GenerationStage,
  ImageFormat,
  GenerationRecord,
  GenerationQuery,
  GenerationHistoryResult,
} from './storage/types';

// ============================================================================
// Image Generation Services
// ============================================================================

export {
  generateCardImageWithPipeline,
  generateCardImagesBatch,
  generateImage,
} from './services/imageGenerator';

export type {
  ImagePipelineConfig,
  ImagePipelineResult,
} from './pipelines/ImagePipeline';

// ============================================================================
// Business Services
// ============================================================================

// Card Generator
export {
  generateCardContent,
  generateCompleteCard,
  generateCardsBatch,
  regenerateCardContent,
  regenerateCardImage,
} from './services/cardGenerator';

export type {
  CardContent,
  CardGenerationRequest,
  CardGenerationResult,
} from './services/cardGenerator';

// Story Generator
export {
  generateStoryArc,
  generateEndings,
  generateNarrativeEvents,
  generateCompleteStory,
  refineStory,
} from './services/storyGenerator';

export type {
  StoryArc,
  Ending,
  NarrativeEvent,
  StoryGenerationRequest,
  StoryGenerationResult,
} from './services/storyGenerator';

// Game Builder
export {
  buildGame,
  exportGameConfig,
  exportForGameEngine,
  addCardsToGame,
} from './services/gameBuilder';

export type {
  GameConfig,
  GameBuildRequest,
  GameBuildResult,
} from './services/gameBuilder';

// Batch Service
export {
  createBatchJob,
  getBatchJob,
  getAllBatchJobs,
  cancelBatchJob,
  deleteBatchJob,
  batchGenerateCards,
  batchGenerateImages,
  retryFailedBatchJob,
  getBatchStatistics,
  cleanupCompletedJobs,
  exportBatchJobResults,
  exportAllBatchJobs,
} from './services/batchService';

export type {
  BatchJob,
  BatchJobOptions,
} from './services/batchService';

// ============================================================================
// Generation History
// ============================================================================

export {
  getGenerationHistory,
  getGenerationById,
  saveGenerationRecord,
  deleteGenerationRecord,
  generationHistory,
} from './storage/GenerationHistory';

// ============================================================================
// Errors
// ============================================================================

export {
  AIServiceError,
  ConfigurationError,
  MissingAPIKeyError,
  ProviderError,
  APIError,
  RateLimitError,
  GenerationError,
  ContentSafetyError,
  isRetryableError,
} from './infrastructure/errors';

// ============================================================================
// Infrastructure
// ============================================================================

export {
  getCache,
  getRateLimiter,
  getProviderRateLimiter,
  getTaskQueue,
  getRetryExecutor,
  withRetry,
} from './infrastructure';

export type {
  ICache,
  CacheStats,
  TaskExecutor,
} from './infrastructure';

// ============================================================================
// Providers (for advanced usage)
// ============================================================================

// Text Providers
export { GeminiTextProvider } from './providers/text/GeminiTextProvider';
export { OpenAITextProvider } from './providers/text/OpenAITextProvider';
export { OllamaTextProvider } from './providers/text/OllamaTextProvider';
export { ClaudeTextProvider } from './providers/text/ClaudeTextProvider';

// Image Providers
export { GeminiImageProvider } from './providers/image/GeminiImageProvider';
export { StableDiffusionProvider } from './providers/image/StableDiffusionProvider';
export { BananaProvider } from './providers/image/BananaProvider';
export { DiceBearProvider } from './providers/image/DiceBearProvider';

// Provider Interfaces
export type { ITextProvider } from './providers/text/ITextProvider';
export type { IImageProvider } from './providers/image/IImageProvider';

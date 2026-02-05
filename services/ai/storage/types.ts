/**
 * Storage and generation history types
 */

// ============================================================================
// Asset Types
// ============================================================================

export type AssetType = 'card' | 'role' | 'ending' | 'background' | 'ui';
export type GenerationStage = 'raw' | 'processed' | 'final';
export type ImageFormat = 'png' | 'webp' | 'jpg';

// ============================================================================
// Generation Record Types
// ============================================================================

export interface PromptGenerationInput {
  gameStyle: string;       // Game style description
  cardContext: string;     // Card semantic context
  themeId: string;         // Theme identifier
  styleGuide?: string;     // Additional style guidance
}

export interface PromptGenerationOutput {
  enhancedPrompt: string;  // Enhanced prompt for image generation
  negativePrompt?: string; // Negative prompt
}

export interface ImageGenerationInput {
  prompt: string;
  negativePrompt?: string;
  width?: number;
  height?: number;
  aspectRatio?: string;
  numImages?: number;
  seed?: number;
  params?: Record<string, any>;
}

export interface ImageGenerationOutput {
  rawImagePath: string;    // Path to raw generated image
  seed?: number;           // Random seed used
}

export interface PostProcessingOperation {
  type: 'resize' | 'compress' | 'convert' | 'crop';
  params: any;
}

export interface PostProcessingOutput {
  processedImagePath: string;
}

export interface FinalAsset {
  path: string;            // Path used in project
  url?: string;            // CDN URL if uploaded
}

export interface GenerationMetadata {
  createdAt: number;
  createdBy: string;       // Creator identifier
  tags: string[];          // Tags for categorization
  version: number;         // Version number
  cost?: number;           // Generation cost (if tracked)
}

// ============================================================================
// Complete Generation Record
// ============================================================================

export interface GenerationRecord {
  id: string;              // Unique identifier
  projectId: string;       // Project ID (e.g., 'sv-founder')
  assetType: AssetType;    // Type of asset
  assetId: string;         // Asset ID (e.g., 'card_001')

  // Stage 1: Prompt Generation
  stage1: {
    input: PromptGenerationInput;
    output: PromptGenerationOutput;
    model: string;         // Model used for prompt generation
    timestamp: number;
  };

  // Stage 2: Image Generation
  stage2: {
    input: ImageGenerationInput;
    output: ImageGenerationOutput;
    model: string;         // Model used for image generation
    timestamp: number;
  };

  // Stage 3: Post-processing
  stage3: {
    operations: PostProcessingOperation[];
    output: PostProcessingOutput;
    timestamp: number;
  };

  // Final output
  finalAsset: FinalAsset;

  // Metadata
  metadata: GenerationMetadata;
}

// ============================================================================
// Asset Naming and Storage
// ============================================================================

export interface AssetPath {
  projectId: string;
  assetType: AssetType;
  assetId: string;
  stage: GenerationStage;
  timestamp: number;
  format: ImageFormat;
}

export interface AssetMetadata {
  generationId: string;
  projectId: string;
  assetType: AssetType;
  assetId: string;
  stage: GenerationStage;
  format: ImageFormat;
  width: number;
  height: number;
  fileSize: number;
  createdAt: number;
}

// ============================================================================
// Query Types
// ============================================================================

export interface GenerationQuery {
  projectId?: string;
  assetType?: AssetType;
  assetId?: string;
  startDate?: number;
  endDate?: number;
  tags?: string[];
  limit?: number;
  offset?: number;
}

export interface GenerationHistoryResult {
  records: GenerationRecord[];
  total: number;
  hasMore: boolean;
}

// ============================================================================
// Storage Configuration
// ============================================================================

export interface StorageConfig {
  basePath: string;        // Base path for generated assets
  maxFileSize: number;     // Max file size in bytes
  retentionDays: number;   // How long to keep old versions
  cleanupEnabled: boolean; // Auto cleanup old files
}

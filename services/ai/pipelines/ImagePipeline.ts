/**
 * Two-stage image generation pipeline
 * Stage 1: Prompt generation (text model)
 * Stage 2: Image generation (image model)
 * Stage 3: Post-processing
 */

import type { ITextProvider } from '../providers/text/ITextProvider';
import type { IImageProvider } from '../providers/image/IImageProvider';
import type {
  GenerationRecord,
  PromptGenerationInput,
  ImageGenerationInput,
  PostProcessingOperation,
  AssetType,
} from '../storage/types';
import { PromptEnhancer } from './PromptEnhancer';
import { AssetProcessor } from './AssetProcessor';
import { AssetStore, base64ToBlob } from '../storage/AssetStore';
import { saveGenerationRecord } from '../storage/GenerationHistory';
import { GenerationError } from '../infrastructure/errors';

// ============================================================================
// Pipeline Configuration
// ============================================================================

export interface ImagePipelineConfig {
  projectId: string;
  assetType: AssetType;
  assetId: string;

  // Stage 1: Prompt generation
  promptGeneration: PromptGenerationInput;

  // Stage 2: Image generation
  imageGeneration?: Partial<ImageGenerationInput>;

  // Stage 3: Post-processing
  postProcessing?: {
    resize?: { width?: number; height?: number };
    format?: 'png' | 'webp' | 'jpg';
    quality?: number;
  };

  // Metadata
  tags?: string[];
  createdBy?: string;
}

export interface ImagePipelineResult {
  id: string;
  finalAsset: {
    path: string;
    url?: string;
  };
  metadata: {
    createdAt: number;
    createdBy: string;
    tags: string[];
    version: number;
  };
  stage1: {
    enhancedPrompt: string;
    negativePrompt?: string;
  };
  stage2: {
    rawImagePath: string;
  };
  stage3: {
    processedImagePath: string;
  };
}

// ============================================================================
// Image Generation Pipeline
// ============================================================================

export class ImagePipeline {
  private promptEnhancer: PromptEnhancer;
  private assetProcessor: AssetProcessor;
  private assetStore: AssetStore;

  constructor(
    private textProvider: ITextProvider,
    private imageProvider: IImageProvider,
    basePath?: string
  ) {
    this.promptEnhancer = new PromptEnhancer(textProvider);
    this.assetProcessor = new AssetProcessor();
    this.assetStore = new AssetStore(basePath);
  }

  /**
   * Execute the complete two-stage generation pipeline
   */
  async generate(config: ImagePipelineConfig): Promise<ImagePipelineResult> {
    const generationId = `gen_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const startTime = Date.now();

    try {
      console.log(`[ImagePipeline] Starting generation: ${generationId}`);

      // ========================================================================
      // Stage 1: Prompt Generation
      // ========================================================================
      console.log('[ImagePipeline] Stage 1: Generating enhanced prompt...');
      const stage1Start = Date.now();

      const promptOutput = await this.promptEnhancer.enhance(
        config.promptGeneration
      );

      const stage1 = {
        input: config.promptGeneration,
        output: promptOutput,
        model: this.textProvider.name,
        timestamp: stage1Start,
      };

      console.log(`[ImagePipeline] Enhanced prompt: ${promptOutput.enhancedPrompt}`);

      // ========================================================================
      // Stage 2: Image Generation
      // ========================================================================
      console.log('[ImagePipeline] Stage 2: Generating image...');
      const stage2Start = Date.now();

      const imageRequest: ImageGenerationInput = {
        prompt: promptOutput.enhancedPrompt,
        negativePrompt: promptOutput.negativePrompt,
        ...config.imageGeneration,
      };

      // Convert to provider request format
      const providerRequest = {
        ...imageRequest,
        aspectRatio: imageRequest.aspectRatio as any,
      };

      const imageResponse = await this.imageProvider.generate(providerRequest);

      if (!imageResponse.images || imageResponse.images.length === 0) {
        throw new GenerationError(
          'No images generated',
          'image',
          this.imageProvider.name
        );
      }

      const generatedImage = imageResponse.images[0];

      // Save raw image
      const rawImageData = generatedImage.base64
        ? base64ToBlob(generatedImage.base64)
        : await this.downloadImage(generatedImage.url!);

      const rawImagePath = await this.assetStore.saveAsset(
        config.projectId,
        config.assetType,
        config.assetId,
        'raw',
        'png',
        rawImageData
      );

      const stage2 = {
        input: imageRequest,
        output: {
          rawImagePath,
          seed: generatedImage.seed,
        },
        model: this.imageProvider.name,
        timestamp: stage2Start,
      };

      console.log(`[ImagePipeline] Raw image saved: ${rawImagePath}`);

      // ========================================================================
      // Stage 3: Post-processing
      // ========================================================================
      console.log('[ImagePipeline] Stage 3: Post-processing...');
      const stage3Start = Date.now();

      const operations: PostProcessingOperation[] = [];

      // Add resize operation if specified
      if (config.postProcessing?.resize) {
        operations.push({
          type: 'resize',
          params: config.postProcessing.resize,
        });
      }

      // Add format conversion if specified
      if (config.postProcessing?.format) {
        operations.push({
          type: 'convert',
          params: {
            format: config.postProcessing.format,
            quality: config.postProcessing.quality || 0.85,
          },
        });
      }

      const processedOutput = await this.assetProcessor.process(
        rawImageData,
        operations
      );

      const stage3 = {
        operations,
        output: processedOutput,
        timestamp: stage3Start,
      };

      console.log(`[ImagePipeline] Processed image: ${processedOutput.processedImagePath}`);

      // ========================================================================
      // Create Generation Record
      // ========================================================================
      const finalAssetPath = processedOutput.processedImagePath;

      const record: GenerationRecord = {
        id: generationId,
        projectId: config.projectId,
        assetType: config.assetType,
        assetId: config.assetId,
        stage1,
        stage2,
        stage3,
        finalAsset: {
          path: finalAssetPath,
        },
        metadata: {
          createdAt: startTime,
          createdBy: config.createdBy || 'system',
          tags: config.tags || [],
          version: 1,
        },
      };

      // Save generation record
      await saveGenerationRecord(record);

      const duration = Date.now() - startTime;
      console.log(`[ImagePipeline] Generation complete in ${duration}ms: ${generationId}`);

      return {
        id: generationId,
        finalAsset: record.finalAsset,
        metadata: record.metadata,
        stage1: {
          enhancedPrompt: promptOutput.enhancedPrompt,
          negativePrompt: promptOutput.negativePrompt,
        },
        stage2: {
          rawImagePath,
        },
        stage3: {
          processedImagePath: processedOutput.processedImagePath,
        },
      };
    } catch (error) {
      console.error(`[ImagePipeline] Generation failed: ${error}`);
      throw new GenerationError(
        `Pipeline generation failed: ${error}`,
        'image',
        undefined,
        error as Error
      );
    }
  }

  /**
   * Batch generate multiple images
   */
  async generateBatch(
    configs: ImagePipelineConfig[],
    concurrency: number = 2
  ): Promise<ImagePipelineResult[]> {
    const results: ImagePipelineResult[] = [];

    for (let i = 0; i < configs.length; i += concurrency) {
      const batch = configs.slice(i, i + concurrency);
      const batchResults = await Promise.all(
        batch.map(config => this.generate(config))
      );
      results.push(...batchResults);
    }

    return results;
  }

  /**
   * Download image from URL
   */
  private async downloadImage(url: string): Promise<Blob> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new GenerationError(
        `Failed to download image from ${url}`,
        'image'
      );
    }
    return response.blob();
  }
}

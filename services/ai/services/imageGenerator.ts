/**
 * Image generation service
 * High-level API for generating images with the two-stage pipeline
 */

import { ImagePipeline } from '../pipelines/ImagePipeline';
import type { ImagePipelineConfig, ImagePipelineResult } from '../pipelines/ImagePipeline';
import { GeminiTextProvider } from '../providers/text/GeminiTextProvider';
import { GeminiImageProvider } from '../providers/image/GeminiImageProvider';
import type { ITextProvider } from '../providers/text/ITextProvider';
import type { IImageProvider } from '../providers/image/IImageProvider';
import {
  getConfig,
  getTextProviderConfig,
  getImageProviderConfig,
} from '../config';
import { ConfigurationError } from '../infrastructure/errors';

// ============================================================================
// Provider Factory
// ============================================================================

function createTextProvider(projectId?: string): ITextProvider {
  const config = getConfig();
  const providerType = config.text.defaultProvider;
  const providerConfig = getTextProviderConfig(providerType, projectId);

  if (!providerConfig) {
    throw new ConfigurationError(
      `No configuration found for text provider: ${providerType}`
    );
  }

  switch (providerType) {
    case 'gemini':
      return new GeminiTextProvider(providerConfig);
    // TODO: Add other providers
    default:
      throw new ConfigurationError(
        `Unsupported text provider: ${providerType}`
      );
  }
}

function createImageProvider(projectId?: string): IImageProvider {
  const config = getConfig();
  const providerType = config.image.defaultProvider;
  const providerConfig = getImageProviderConfig(providerType, projectId);

  if (!providerConfig) {
    throw new ConfigurationError(
      `No configuration found for image provider: ${providerType}`
    );
  }

  switch (providerType) {
    case 'gemini':
      return new GeminiImageProvider(providerConfig);
    // TODO: Add other providers
    default:
      throw new ConfigurationError(
        `Unsupported image provider: ${providerType}`
      );
  }
}

// ============================================================================
// Image Generation API
// ============================================================================

/**
 * Generate image using the two-stage pipeline
 */
export async function generateCardImageWithPipeline(
  config: ImagePipelineConfig
): Promise<ImagePipelineResult> {
  const textProvider = createTextProvider(config.projectId);
  const imageProvider = createImageProvider(config.projectId);

  const pipeline = new ImagePipeline(textProvider, imageProvider);
  return pipeline.generate(config);
}

/**
 * Batch generate images
 */
export async function generateCardImagesBatch(
  configs: ImagePipelineConfig[],
  concurrency?: number
): Promise<ImagePipelineResult[]> {
  if (configs.length === 0) return [];

  const textProvider = createTextProvider(configs[0].projectId);
  const imageProvider = createImageProvider(configs[0].projectId);

  const pipeline = new ImagePipeline(textProvider, imageProvider);
  return pipeline.generateBatch(configs, concurrency);
}

/**
 * Simple image generation (single-stage, for backward compatibility)
 */
export async function generateImage(
  prompt: string,
  options?: {
    negativePrompt?: string;
    width?: number;
    height?: number;
    aspectRatio?: string;
    projectId?: string;
  }
): Promise<{ url?: string; base64?: string }> {
  const imageProvider = createImageProvider(options?.projectId);

  const response = await imageProvider.generate({
    prompt,
    negativePrompt: options?.negativePrompt,
    width: options?.width,
    height: options?.height,
    aspectRatio: options?.aspectRatio as any,
  });

  if (response.images.length === 0) {
    throw new Error('No images generated');
  }

  return {
    url: response.images[0].url,
    base64: response.images[0].base64,
  };
}

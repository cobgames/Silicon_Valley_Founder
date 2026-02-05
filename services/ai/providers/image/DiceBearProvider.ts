/**
 * DiceBear avatar generation provider
 * Generates avatars using DiceBear API (https://dicebear.com)
 * Useful as a fallback or for character avatars
 */

import { BaseProvider } from '../base';
import type { IImageProvider } from './IImageProvider';
import type {
  ImageGenerationRequest,
  ImageGenerationResponse,
  ImageProviderCapabilities,
  ProviderConfig,
} from '../../types';
import {
  APIError,
} from '../../infrastructure/errors';

export class DiceBearProvider extends BaseProvider implements IImageProvider {
  readonly name = 'dicebear';
  readonly capabilities: ImageProviderCapabilities = {
    supportsNegativePrompt: false,
    supportsAspectRatio: false, // Always square
    supportsBatch: true,
    maxBatchSize: 10,
  };

  constructor(config: ProviderConfig) {
    super(config);
  }

  protected getProviderName(): string {
    return this.name;
  }

  async validateConfig(): Promise<boolean> {
    // DiceBear doesn't require API key for basic usage
    return true;
  }

  async generate(request: ImageGenerationRequest): Promise<ImageGenerationResponse> {
    await this.validateConfig();

    // 使用缓存和重试
    const cacheKey = this.generateCacheKey(request);

    return this.withCache(cacheKey, async () => {
      return this.withRetry(async () => {
        // DiceBear 是公共 API，应用速率限制
        const { getProviderRateLimiter } = await import('../../infrastructure/rateLimit');
        const limiter = getProviderRateLimiter();
        await limiter.waitForProviderLimit(this.name);

        return this.executeGeneration(request);
      });
    }, { ttl: 86400 }); // 头像缓存 24 小时
  }

  private async executeGeneration(request: ImageGenerationRequest): Promise<ImageGenerationResponse> {
    const baseUrl = this.config.baseUrl || 'https://api.dicebear.com/7.x';
    const style = this.config.style || request.style || 'avataaars';
    const size = request.width || request.height || 256;

    // Use prompt as seed for consistent generation
    const seed = request.seed !== undefined
      ? request.seed.toString()
      : this.hashString(request.prompt);

    const numImages = Math.min(request.numImages || 1, this.capabilities.maxBatchSize);
    const images = [];

    // Generate multiple avatars with different seeds
    for (let i = 0; i < numImages; i++) {
      const currentSeed = numImages > 1 ? `${seed}-${i}` : seed;
      const url = `${baseUrl}/${style}/svg?seed=${encodeURIComponent(currentSeed)}&size=${size}`;

      try {
        const response = await fetch(url, {
          method: 'GET',
          signal: AbortSignal.timeout(this.config.timeout || 10000),
        });

        if (!response.ok) {
          await this.handleAPIError(response, i);
        }

        // Get SVG data
        const svgText = await response.text();

        // Convert SVG to base64
        const base64 = btoa(svgText);

        images.push({
          base64: `data:image/svg+xml;base64,${base64}`,
          width: size,
          height: size,
          seed: currentSeed,
        });
      } catch (error) {
        // If one fails, continue with others
        console.error(`[DiceBear] Failed to generate avatar ${i}:`, error);
        if (images.length === 0 && i === numImages - 1) {
          throw error; // Only throw if all failed
        }
      }
    }

    if (images.length === 0) {
      throw new APIError(
        'No avatars generated',
        this.name,
        500,
        {}
      );
    }

    return {
      images,
      metadata: {
        model: `dicebear-${style}`,
        style,
        seed,
      },
    };
  }

  /**
   * Hash string to generate consistent seed
   */
  private hashString(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString();
  }

  /**
   * Generate cache key for request
   */
  private generateCacheKey(request: ImageGenerationRequest): string {
    const style = this.config.style || request.style || 'avataaars';
    const seed = request.seed !== undefined
      ? request.seed.toString()
      : this.hashString(request.prompt);
    const size = request.width || request.height || 256;

    const parts = [
      this.name,
      style,
      seed,
      size,
      request.numImages || 1,
    ];
    return `image:${parts.join(':')}`;
  }

  private async handleAPIError(response: Response, index: number): Promise<never> {
    const text = await response.text().catch(() => '');

    throw new APIError(
      `DiceBear API request failed for avatar ${index}: ${response.status}`,
      this.name,
      response.status,
      { text }
    );
  }
}

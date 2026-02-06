/**
 * Gemini image generation provider (Imagen)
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
  MissingAPIKeyError,
  APIError,
  RateLimitError,
  ContentFilteredError,
} from '../../infrastructure/errors';

export class GeminiImageProvider extends BaseProvider implements IImageProvider {
  readonly name = 'gemini';
  readonly capabilities: ImageProviderCapabilities = {
    supportsNegativePrompt: true,
    supportsAspectRatio: true,
    supportsBatch: true,
    maxBatchSize: 4,
  };

  constructor(config: ProviderConfig) {
    super(config);
  }

  protected getProviderName(): string {
    return this.name;
  }

  async validateConfig(): Promise<boolean> {
    if (!this.config.apiKey) {
      throw new MissingAPIKeyError(this.name);
    }
    return true;
  }

  async generate(request: ImageGenerationRequest): Promise<ImageGenerationResponse> {
    await this.validateConfig();

    // 使用缓存和重试
    const cacheKey = this.generateCacheKey(request);

    return this.withCache(cacheKey, async () => {
      return this.withRetry(async () => {
        // 应用速率限制
        const { getProviderRateLimiter } = await import('../../infrastructure/rateLimit');
        const limiter = getProviderRateLimiter();
        await limiter.waitForProviderLimit(this.name);

        return this.executeGeneration(request);
      });
    }, { ttl: 7200 }); // 图片缓存 2 小时
  }

  private async executeGeneration(request: ImageGenerationRequest): Promise<ImageGenerationResponse> {
      const model = this.config.model || 'imagen-3.0-generate-001';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateImages`;

      const body: any = {
        prompt: request.prompt,
        number_of_images: Math.min(request.numImages || 1, this.capabilities.maxBatchSize),
      };

      // Add negative prompt if supported and provided
      if (request.negativePrompt) {
        body.negative_prompt = request.negativePrompt;
      }

      // Add aspect ratio if provided
      if (request.aspectRatio) {
        body.aspect_ratio = request.aspectRatio.replace(':', '_'); // Convert "16:9" to "16_9"
      }

      // Add seed if provided
      if (request.seed !== undefined) {
        body.seed = request.seed;
      }

      // Provider-specific passthrough params for advanced model controls.
      if (request.params && typeof request.params === 'object') {
        Object.assign(body, request.params);
      }

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': this.config.apiKey!,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(this.config.timeout || 60000),
      });

      if (!response.ok) {
        await this.handleAPIError(response);
      }

      const data = await response.json();

      // Check for content filtering
      if (data.promptFeedback?.blockReason) {
        throw new ContentFilteredError(
          data.promptFeedback.blockReason,
          this.name
        );
      }

      // Extract images from response
      const images = (data.generatedImages || []).map((img: any) => ({
        base64: img.bytesBase64Encoded,
        width: request.width || 1024,
        height: request.height || 1024,
        seed: img.seed,
      }));

      if (images.length === 0) {
        throw new APIError(
          'No images generated',
          this.name,
          response.status,
          data
        );
      }

      return {
        images,
        metadata: {
          model,
          revisedPrompt: data.revisedPrompt,
          safetyRating: data.raiFilteredReason,
        },
      };
  }

  /**
   * Generate cache key for request
   */
  private generateCacheKey(request: ImageGenerationRequest): string {
      const parts = [
        this.name,
        this.config.model,
        request.prompt,
        request.negativePrompt || '',
        request.aspectRatio || '1:1',
        request.seed || 'random',
        request.params ? JSON.stringify(request.params) : '',
      ];
    return `image:${parts.join(':')}`;
  }

  private async handleAPIError(response: Response): Promise<never> {
    const data = await response.json().catch(() => ({}));

    if (response.status === 429) {
      const retryAfter = response.headers.get('retry-after');
      throw new RateLimitError(
        this.name,
        retryAfter ? parseInt(retryAfter) * 1000 : undefined,
        data
      );
    }

    throw new APIError(
      data.error?.message || `API request failed: ${response.status}`,
      this.name,
      response.status,
      data
    );
  }
}

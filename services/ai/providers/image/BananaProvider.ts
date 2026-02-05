/**
 * Banana image generation provider (Cloud-based Stable Diffusion)
 * Supports Banana.dev's serverless GPU infrastructure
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
} from '../../infrastructure/errors';

export class BananaProvider extends BaseProvider implements IImageProvider {
  readonly name = 'banana';
  readonly capabilities: ImageProviderCapabilities = {
    supportsNegativePrompt: true,
    supportsAspectRatio: false, // Banana uses width/height
    supportsBatch: false, // Banana processes one at a time
    maxBatchSize: 1,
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
    if (!this.config.modelKey) {
      throw new MissingAPIKeyError('banana (modelKey required)');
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
    const baseUrl = this.config.baseUrl || 'https://api.banana.dev';
    const url = `${baseUrl}/start/v4`;

    // Convert aspect ratio to width/height if provided
    let width = request.width || 512;
    let height = request.height || 512;

    if (request.aspectRatio) {
      const dimensions = this.aspectRatioToDimensions(request.aspectRatio);
      width = dimensions.width;
      height = dimensions.height;
    }

    const body: any = {
      apiKey: this.config.apiKey,
      modelKey: this.config.modelKey,
      modelInputs: {
        prompt: request.prompt,
        negative_prompt: request.negativePrompt || '',
        width,
        height,
        num_inference_steps: 20,
        guidance_scale: 7.5,
      },
    };

    // Add seed if provided
    if (request.seed !== undefined) {
      body.modelInputs.seed = request.seed;
    }

    // Add style if provided
    if (request.style) {
      body.modelInputs.style = request.style;
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(this.config.timeout || 60000),
    });

    if (!response.ok) {
      await this.handleAPIError(response);
    }

    const data = await response.json();

    // Check if we need to poll for results
    if (data.callID) {
      return this.pollForResults(data.callID);
    }

    // Extract images from immediate response
    return this.extractImages(data, width, height);
  }

  /**
   * Poll for results if generation is async
   */
  private async pollForResults(callId: string): Promise<ImageGenerationResponse> {
    const baseUrl = this.config.baseUrl || 'https://api.banana.dev';
    const url = `${baseUrl}/check/v4`;
    const maxAttempts = 30; // 30 attempts * 2 seconds = 1 minute max
    const pollInterval = 2000; // 2 seconds

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      await new Promise(resolve => setTimeout(resolve, pollInterval));

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          apiKey: this.config.apiKey,
          callID: callId,
        }),
      });

      if (!response.ok) {
        await this.handleAPIError(response);
      }

      const data = await response.json();

      if (data.finished) {
        return this.extractImages(data.modelOutputs, 512, 512);
      }

      if (data.error) {
        throw new APIError(
          data.error,
          this.name,
          response.status,
          data
        );
      }
    }

    throw new APIError(
      'Generation timed out',
      this.name,
      408,
      { callId }
    );
  }

  /**
   * Extract images from response
   */
  private extractImages(data: any, width: number, height: number): ImageGenerationResponse {
    const imageData = data.image_base64 || data.images?.[0];

    if (!imageData) {
      throw new APIError(
        'No image data in response',
        this.name,
        200,
        data
      );
    }

    return {
      images: [{
        base64: imageData,
        width,
        height,
        seed: data.seed,
      }],
      metadata: {
        model: this.config.modelKey || 'banana-sd',
        callId: data.callID,
      },
    };
  }

  /**
   * Convert aspect ratio to dimensions
   */
  private aspectRatioToDimensions(aspectRatio: string): { width: number; height: number } {
    const ratios: Record<string, { width: number; height: number }> = {
      '1:1': { width: 512, height: 512 },
      '3:4': { width: 512, height: 682 },
      '4:3': { width: 682, height: 512 },
      '9:16': { width: 512, height: 910 },
      '16:9': { width: 910, height: 512 },
    };

    return ratios[aspectRatio] || { width: 512, height: 512 };
  }

  /**
   * Generate cache key for request
   */
  private generateCacheKey(request: ImageGenerationRequest): string {
    const parts = [
      this.name,
      this.config.modelKey,
      request.prompt,
      request.negativePrompt || '',
      request.width || 512,
      request.height || 512,
      request.seed || 'random',
    ];
    return `image:${parts.join(':')}`;
  }

  private async handleAPIError(response: Response): Promise<never> {
    const data = await response.json().catch(() => ({}));

    if (response.status === 429) {
      throw new RateLimitError(
        this.name,
        undefined,
        data
      );
    }

    throw new APIError(
      data.message || data.error || `Banana API request failed: ${response.status}`,
      this.name,
      response.status,
      data
    );
  }
}

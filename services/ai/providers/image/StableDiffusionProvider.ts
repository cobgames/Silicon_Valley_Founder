/**
 * Stable Diffusion image generation provider (Local SD WebUI)
 * Supports AUTOMATIC1111's Stable Diffusion WebUI API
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

export class StableDiffusionProvider extends BaseProvider implements IImageProvider {
  readonly name = 'stable-diffusion';
  readonly capabilities: ImageProviderCapabilities = {
    supportsNegativePrompt: true,
    supportsAspectRatio: false, // SD uses width/height directly
    supportsBatch: true,
    maxBatchSize: 8,
  };

  constructor(config: ProviderConfig) {
    super(config);
  }

  protected getProviderName(): string {
    return this.name;
  }

  async validateConfig(): Promise<boolean> {
    if (!this.config.baseUrl) {
      throw new MissingAPIKeyError('stable-diffusion (baseUrl required)');
    }
    return true;
  }

  async generate(request: ImageGenerationRequest): Promise<ImageGenerationResponse> {
    await this.validateConfig();

    // 使用缓存和重试
    const cacheKey = this.generateCacheKey(request);

    return this.withCache(cacheKey, async () => {
      return this.withRetry(async () => {
        // 本地 SD 服务，应用较宽松的速率限制
        const { getProviderRateLimiter } = await import('../../infrastructure/rateLimit');
        const limiter = getProviderRateLimiter();
        await limiter.waitForProviderLimit(this.name);

        return this.executeGeneration(request);
      });
    }, { ttl: 7200 }); // 图片缓存 2 小时
  }

  private async executeGeneration(request: ImageGenerationRequest): Promise<ImageGenerationResponse> {
    const baseUrl = this.config.baseUrl || 'http://localhost:7860';
    const url = `${baseUrl}/sdapi/v1/txt2img`;

    // Convert aspect ratio to width/height if provided
    let width = request.width || 512;
    let height = request.height || 512;

    if (request.aspectRatio) {
      const dimensions = this.aspectRatioToDimensions(request.aspectRatio);
      width = dimensions.width;
      height = dimensions.height;
    }

    const body: any = {
      prompt: request.prompt,
      negative_prompt: request.negativePrompt || '',
      width,
      height,
      batch_size: Math.min(request.numImages || 1, this.capabilities.maxBatchSize),
      steps: 20, // Default steps
      cfg_scale: 7, // Default CFG scale
      sampler_name: 'DPM++ 2M Karras', // Default sampler
    };

    // Add seed if provided
    if (request.seed !== undefined) {
      body.seed = request.seed;
    } else {
      body.seed = -1; // Random seed
    }

    // Add style if provided (can be used for model selection)
    if (request.style) {
      body.styles = [request.style];
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(this.config.timeout || 120000), // 2 minutes for image generation
    });

    if (!response.ok) {
      await this.handleAPIError(response);
    }

    const data = await response.json();

    // Extract images from response
    const images = (data.images || []).map((base64: string, index: number) => ({
      base64,
      width,
      height,
      seed: data.info ? this.extractSeed(data.info, index) : undefined,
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
        model: this.config.model || 'stable-diffusion',
        parameters: data.parameters,
        info: data.info,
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
   * Extract seed from info string
   */
  private extractSeed(info: string, index: number): number | undefined {
    try {
      const infoObj = JSON.parse(info);
      return infoObj.seed || infoObj.all_seeds?.[index];
    } catch {
      // Try to extract seed from text
      const match = info.match(/Seed: (\d+)/);
      return match ? parseInt(match[1]) : undefined;
    }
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
      data.error || data.detail || `Stable Diffusion API request failed: ${response.status}`,
      this.name,
      response.status,
      data
    );
  }
}

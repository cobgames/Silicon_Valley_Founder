/**
 * Gemini image generation provider
 * - Imagen models: generateImages
 * - Gemini native image models: generateContent (IMAGE modality)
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

type GeneratedImagePayload = {
  base64: string;
  width: number;
  height: number;
  seed?: number;
};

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

    const cacheKey = this.generateCacheKey(request);
    return this.withCache(cacheKey, async () => {
      return this.withRetry(async () => {
        const { getProviderRateLimiter } = await import('../../infrastructure/rateLimit');
        const limiter = getProviderRateLimiter();
        await limiter.waitForProviderLimit(this.name);
        return this.executeGeneration(request);
      });
    }, { ttl: 7200 });
  }

  private isNativeGeminiImageModel(model: string): boolean {
    return model === 'gemini-2.5-flash-image' || model === 'gemini-3-pro-image-preview';
  }

  private buildNativePrompt(request: ImageGenerationRequest): string {
    const lines = [String(request.prompt || '').trim()];

    if (request.negativePrompt) {
      lines.push(`Avoid: ${request.negativePrompt.trim()}.`);
    }

    const personGeneration = String(
      request.params?.person_generation ?? request.params?.personGeneration ?? ''
    ).trim().toUpperCase();
    if (personGeneration === 'DONT_ALLOW' || personGeneration === 'ALLOW_NONE') {
      lines.push('No people or characters.');
    }

    return lines.filter(Boolean).join('\n\n');
  }

  private getNativeIgnoredParams(request: ImageGenerationRequest): string[] {
    const ignored: string[] = [];
    const hasThinking =
      request.params?.thinking_level !== undefined || request.params?.thinkingLevel !== undefined;
    const hasMedia =
      request.params?.media_resolution !== undefined || request.params?.mediaResolution !== undefined;
    if (hasThinking) ignored.push('thinking_level');
    if (hasMedia) ignored.push('media_resolution');
    return ignored;
  }

  private buildNativeGenerationConfig(request: ImageGenerationRequest): Record<string, unknown> {
    const generationConfig: Record<string, unknown> = {
      responseModalities: ['IMAGE'],
    };

    const imageConfig: Record<string, unknown> = {};
    if (request.aspectRatio) {
      imageConfig.aspectRatio = request.aspectRatio;
    }
    const imageSize = String(
      request.params?.image_size ?? request.params?.imageSize ?? ''
    ).trim().toUpperCase();
    if (['1K', '2K', '4K'].includes(imageSize)) {
      imageConfig.imageSize = imageSize;
    }
    if (Object.keys(imageConfig).length > 0) {
      generationConfig.imageConfig = imageConfig;
    }

    return generationConfig;
  }

  private buildNativeGenerationConfigAttempts(
    request: ImageGenerationRequest
  ): Array<Record<string, unknown>> {
    const first = this.buildNativeGenerationConfig(request);
    const attempts: Array<Record<string, unknown>> = [first];

    const imageConfig = first.imageConfig as Record<string, unknown> | undefined;
    if (imageConfig?.imageSize) {
      attempts.push({
        ...first,
        imageConfig: { ...imageConfig, imageSize: undefined },
      });
    }
    if (imageConfig && Object.keys(imageConfig).length > 0) {
      attempts.push({
        responseModalities: ['IMAGE'],
      });
      attempts.push({
        responseModalities: ['TEXT', 'IMAGE'],
      });
    }

    // Deduplicate objects after the optional-field stripping above.
    const seen = new Set<string>();
    return attempts.filter((attempt) => {
      const normalized: Record<string, unknown> = {};
      Object.keys(attempt).forEach((key) => {
        const value = attempt[key];
        if (value === undefined) return;
        if (key === 'imageConfig' && value && typeof value === 'object') {
          const cleanImageConfig = Object.fromEntries(
            Object.entries(value as Record<string, unknown>).filter(([, v]) => v !== undefined)
          );
          if (Object.keys(cleanImageConfig).length > 0) {
            normalized.imageConfig = cleanImageConfig;
          }
          return;
        }
        normalized[key] = value;
      });
      const signature = JSON.stringify(normalized);
      if (seen.has(signature)) return false;
      seen.add(signature);
      Object.assign(attempt, normalized);
      return true;
    });
  }

  private isNativeConfigError(status: number, message: string): boolean {
    if (status !== 400) return false;
    const normalized = message.toLowerCase();
    return normalized.includes('invalid argument')
      || normalized.includes('not supported')
      || normalized.includes('unsupported');
  }

  private async requestNativeGeminiImage(
    url: string,
    request: ImageGenerationRequest
  ): Promise<GeneratedImagePayload[]> {
    const prompt = this.buildNativePrompt(request);
    const configAttempts = this.buildNativeGenerationConfigAttempts(request);
    let lastConfigError: APIError | null = null;

    for (let i = 0; i < configAttempts.length; i += 1) {
      const body = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: configAttempts[i],
      };
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': this.config.apiKey!,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(this.config.timeout || 60000),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 429) {
          const retryAfter = response.headers.get('retry-after');
          throw new RateLimitError(
            this.name,
            retryAfter ? parseInt(retryAfter, 10) * 1000 : undefined,
            data
          );
        }
        const message = data.error?.message || `API request failed: ${response.status}`;
        const recoverable = this.isNativeConfigError(response.status, message);
        if (recoverable && i < configAttempts.length - 1) {
          lastConfigError = new APIError(message, this.name, response.status, data);
          continue;
        }
        throw new APIError(message, this.name, response.status, data);
      }

      if (data.promptFeedback?.blockReason) {
        throw new ContentFilteredError(data.promptFeedback.blockReason, this.name);
      }

      const parts = data?.candidates?.[0]?.content?.parts || [];
      const images = parts
        .map((part: any) => part?.inlineData?.data)
        .filter(Boolean)
        .map((base64: string) => ({
          base64,
          width: request.width || 1024,
          height: request.height || 1024,
        }));

      if (images.length > 0) {
        return images;
      }

      lastConfigError = new APIError('No images generated', this.name, response.status, data);
    }

    if (lastConfigError) throw lastConfigError;
    throw new APIError('No images generated', this.name, 500);
  }

  private async executeImagenGeneration(
    url: string,
    request: ImageGenerationRequest,
    model: string
  ): Promise<ImageGenerationResponse> {
    const body: Record<string, unknown> = {
      prompt: request.prompt,
      number_of_images: Math.min(request.numImages || 1, this.capabilities.maxBatchSize),
    };

    if (request.negativePrompt) {
      body.negative_prompt = request.negativePrompt;
    }
    if (request.aspectRatio) {
      body.aspect_ratio = request.aspectRatio.replace(':', '_');
    }
    if (request.seed !== undefined) {
      body.seed = request.seed;
    }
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
    if (data.promptFeedback?.blockReason) {
      throw new ContentFilteredError(data.promptFeedback.blockReason, this.name);
    }

    const images = (data.generatedImages || []).map((img: any) => ({
      base64: img.bytesBase64Encoded,
      width: request.width || 1024,
      height: request.height || 1024,
      seed: img.seed,
    }));
    if (images.length === 0) {
      throw new APIError('No images generated', this.name, response.status, data);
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

  private async executeNativeGeneration(
    url: string,
    request: ImageGenerationRequest,
    model: string
  ): Promise<ImageGenerationResponse> {
    const targetCount = Math.min(request.numImages || 1, this.capabilities.maxBatchSize);
    const images: GeneratedImagePayload[] = [];
    for (let i = 0; i < targetCount; i += 1) {
      const oneCallImages = await this.requestNativeGeminiImage(url, request);
      images.push(...oneCallImages);
      if (images.length >= targetCount) break;
    }
    return {
      images: images.slice(0, targetCount),
      metadata: {
        model,
        safetyRating: 'native-gemini',
        ignoredParams: this.getNativeIgnoredParams(request),
      },
    };
  }

  private async executeGeneration(request: ImageGenerationRequest): Promise<ImageGenerationResponse> {
    const model = this.config.model || 'gemini-3-pro-image-preview';

    if (this.isNativeGeminiImageModel(model)) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      return this.executeNativeGeneration(url, request, model);
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateImages`;
    return this.executeImagenGeneration(url, request, model);
  }

  private generateCacheKey(request: ImageGenerationRequest): string {
    const model = this.config.model || 'gemini-3-pro-image-preview';
    let cacheParams = request.params;
    if (this.isNativeGeminiImageModel(model) && request.params) {
      const normalized: Record<string, unknown> = {};
      const personGeneration =
        request.params.person_generation ?? request.params.personGeneration;
      const imageSize = request.params.image_size ?? request.params.imageSize;
      if (personGeneration !== undefined) normalized.person_generation = personGeneration;
      if (imageSize !== undefined) normalized.image_size = imageSize;
      cacheParams = normalized;
    }

    const parts = [
      this.name,
      model,
      request.prompt,
      request.negativePrompt || '',
      request.aspectRatio || '1:1',
      request.seed || 'random',
      cacheParams ? JSON.stringify(cacheParams) : '',
    ];
    return `image:${parts.join(':')}`;
  }

  private async handleAPIError(response: Response): Promise<never> {
    const data = await response.json().catch(() => ({}));
    if (response.status === 429) {
      const retryAfter = response.headers.get('retry-after');
      throw new RateLimitError(
        this.name,
        retryAfter ? parseInt(retryAfter, 10) * 1000 : undefined,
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

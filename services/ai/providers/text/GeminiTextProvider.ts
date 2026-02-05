/**
 * Gemini text generation provider
 */

import { BaseProvider } from '../base';
import type { ITextProvider } from './ITextProvider';
import type {
  TextGenerationRequest,
  TextGenerationResponse,
  TextProviderCapabilities,
  ProviderConfig,
} from '../../types';
import {
  MissingAPIKeyError,
  APIError,
  RateLimitError,
  ContentFilteredError,
} from '../../infrastructure/errors';

export class GeminiTextProvider extends BaseProvider implements ITextProvider {
  readonly name = 'gemini';
  readonly capabilities: TextProviderCapabilities = {
    supportsStreaming: true,
    supportsJsonMode: true,
    maxTokens: 8192,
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

  async generate(request: TextGenerationRequest): Promise<TextGenerationResponse> {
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
    }, { ttl: 3600 });
  }

  private async executeGeneration(request: TextGenerationRequest): Promise<TextGenerationResponse> {
      const model = this.config.model || 'gemini-1.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.config.apiKey}`;

      const contents: any[] = [];

      // Add system prompt if provided
      if (request.systemPrompt) {
        contents.push({
          role: 'user',
          parts: [{ text: request.systemPrompt }],
        });
        contents.push({
          role: 'model',
          parts: [{ text: 'Understood. I will follow these instructions.' }],
        });
      }

      // Add main prompt
      contents.push({
        role: 'user',
        parts: [{ text: request.prompt }],
      });

      const body: any = {
        contents,
        generationConfig: {
          temperature: request.temperature ?? 0.7,
          maxOutputTokens: request.maxTokens ?? 2048,
        },
      };

      // Enable JSON mode if requested
      if (request.format === 'json') {
        body.generationConfig.responseMimeType = 'application/json';
        if (request.schema) {
          body.generationConfig.responseSchema = request.schema;
        }
      }

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(this.config.timeout || 30000),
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

      // Extract text from response
      const candidate = data.candidates?.[0];
      if (!candidate) {
        throw new APIError(
          'No candidates in response',
          this.name,
          response.status,
          data
        );
      }

      const text = candidate.content?.parts?.[0]?.text || '';

      // Extract usage information
      const usage = data.usageMetadata
        ? {
            promptTokens: data.usageMetadata.promptTokenCount || 0,
            completionTokens: data.usageMetadata.candidatesTokenCount || 0,
            totalTokens: data.usageMetadata.totalTokenCount || 0,
          }
        : undefined;

      return {
        text,
        usage,
        metadata: {
          model,
          finishReason: candidate.finishReason,
        },
      };
  }

  /**
   * Generate cache key for request
   */
  private generateCacheKey(request: TextGenerationRequest): string {
    const parts = [
      this.name,
      this.config.model,
      request.prompt,
      request.systemPrompt || '',
      request.temperature || 0.7,
      request.format || 'text',
    ];
    return `text:${parts.join(':')}`;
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

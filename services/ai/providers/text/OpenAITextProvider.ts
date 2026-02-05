/**
 * OpenAI text generation provider (GPT-4, GPT-3.5)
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

export class OpenAITextProvider extends BaseProvider implements ITextProvider {
  readonly name = 'openai';
  readonly capabilities: TextProviderCapabilities = {
    supportsStreaming: true,
    supportsJsonMode: true,
    maxTokens: 16384, // GPT-4 Turbo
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
    const model = this.config.model || 'gpt-4-turbo-preview';
    const baseUrl = this.config.baseUrl || 'https://api.openai.com/v1';
    const url = `${baseUrl}/chat/completions`;

    const messages: any[] = [];

    // Add system prompt if provided
    if (request.systemPrompt) {
      messages.push({
        role: 'system',
        content: request.systemPrompt,
      });
    }

    // Add main prompt
    messages.push({
      role: 'user',
      content: request.prompt,
    });

    const body: any = {
      model,
      messages,
      temperature: request.temperature ?? 0.7,
      max_tokens: request.maxTokens ?? 2048,
    };

    // Enable JSON mode if requested
    if (request.format === 'json') {
      body.response_format = { type: 'json_object' };

      // OpenAI requires explicit instruction for JSON mode
      if (!request.systemPrompt?.toLowerCase().includes('json')) {
        messages.unshift({
          role: 'system',
          content: 'You must respond with valid JSON.',
        });
      }
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(this.config.timeout || 30000),
    });

    if (!response.ok) {
      await this.handleAPIError(response);
    }

    const data = await response.json();

    // Check for content filtering
    if (data.choices?.[0]?.finish_reason === 'content_filter') {
      throw new ContentFilteredError(
        'Content was filtered by OpenAI safety system',
        this.name
      );
    }

    // Extract text from response
    const choice = data.choices?.[0];
    if (!choice) {
      throw new APIError(
        'No choices in response',
        this.name,
        response.status,
        data
      );
    }

    const text = choice.message?.content || '';

    // Extract usage information
    const usage = data.usage
      ? {
          promptTokens: data.usage.prompt_tokens || 0,
          completionTokens: data.usage.completion_tokens || 0,
          totalTokens: data.usage.total_tokens || 0,
        }
      : undefined;

    return {
      text,
      usage,
      metadata: {
        model,
        finishReason: choice.finish_reason,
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

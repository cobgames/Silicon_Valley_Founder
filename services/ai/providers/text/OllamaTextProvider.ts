/**
 * Ollama text generation provider (Local LLMs)
 * Supports Llama, Mistral, and other models via Ollama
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
} from '../../infrastructure/errors';

export class OllamaTextProvider extends BaseProvider implements ITextProvider {
  readonly name = 'ollama';
  readonly capabilities: TextProviderCapabilities = {
    supportsStreaming: true,
    supportsJsonMode: true,
    maxTokens: 4096, // Depends on model
  };

  constructor(config: ProviderConfig) {
    super(config);
  }

  protected getProviderName(): string {
    return this.name;
  }

  async validateConfig(): Promise<boolean> {
    if (!this.config.baseUrl) {
      throw new MissingAPIKeyError('ollama (baseUrl required)');
    }
    return true;
  }

  async generate(request: TextGenerationRequest): Promise<TextGenerationResponse> {
    await this.validateConfig();

    // 使用缓存和重试
    const cacheKey = this.generateCacheKey(request);

    return this.withCache(cacheKey, async () => {
      return this.withRetry(async () => {
        // Ollama 是本地服务，不需要严格的速率限制
        // 但仍然应用限制以避免过载
        const { getProviderRateLimiter } = await import('../../infrastructure/rateLimit');
        const limiter = getProviderRateLimiter();
        await limiter.waitForProviderLimit(this.name);

        return this.executeGeneration(request);
      });
    }, { ttl: 3600 });
  }

  private async executeGeneration(request: TextGenerationRequest): Promise<TextGenerationResponse> {
    const model = this.config.model || 'llama2';
    const baseUrl = this.config.baseUrl || 'http://localhost:11434';
    const url = `${baseUrl}/api/generate`;

    // Construct prompt with system message if provided
    let fullPrompt = request.prompt;
    if (request.systemPrompt) {
      fullPrompt = `${request.systemPrompt}\n\n${request.prompt}`;
    }

    const body: any = {
      model,
      prompt: fullPrompt,
      stream: false,
      options: {
        temperature: request.temperature ?? 0.7,
        num_predict: request.maxTokens ?? 2048,
      },
    };

    // Enable JSON mode if requested
    if (request.format === 'json') {
      body.format = 'json';
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(this.config.timeout || 60000), // Longer timeout for local models
    });

    if (!response.ok) {
      await this.handleAPIError(response);
    }

    const data = await response.json();

    // Extract text from response
    const text = data.response || '';

    if (!text) {
      throw new APIError(
        'No response text from Ollama',
        this.name,
        response.status,
        data
      );
    }

    // Ollama provides token counts
    const usage = {
      promptTokens: data.prompt_eval_count || 0,
      completionTokens: data.eval_count || 0,
      totalTokens: (data.prompt_eval_count || 0) + (data.eval_count || 0),
    };

    return {
      text,
      usage,
      metadata: {
        model,
        totalDuration: data.total_duration,
        loadDuration: data.load_duration,
        evalDuration: data.eval_duration,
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
      throw new RateLimitError(
        this.name,
        undefined,
        data
      );
    }

    throw new APIError(
      data.error || `Ollama API request failed: ${response.status}`,
      this.name,
      response.status,
      data
    );
  }
}

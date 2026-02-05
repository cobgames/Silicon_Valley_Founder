/**
 * Claude text generation provider (Anthropic)
 * Supports Claude 3.5 Sonnet, Claude 3 Opus, etc.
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

export class ClaudeTextProvider extends BaseProvider implements ITextProvider {
  readonly name = 'claude';
  readonly capabilities: TextProviderCapabilities = {
    supportsStreaming: true,
    supportsJsonMode: false, // Claude doesn't have native JSON mode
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
    const model = this.config.model || 'claude-3-5-sonnet-20241022';
    const baseUrl = this.config.baseUrl || 'https://api.anthropic.com/v1';
    const url = `${baseUrl}/messages`;

    const messages: any[] = [];

    // Add main prompt
    messages.push({
      role: 'user',
      content: request.prompt,
    });

    const body: any = {
      model,
      messages,
      max_tokens: request.maxTokens ?? 2048,
      temperature: request.temperature ?? 0.7,
    };

    // Add system prompt if provided
    if (request.systemPrompt) {
      body.system = request.systemPrompt;
    }

    // For JSON mode, add instruction to system prompt
    if (request.format === 'json') {
      const jsonInstruction = 'You must respond with valid JSON only. Do not include any text outside the JSON structure.';
      body.system = body.system
        ? `${body.system}\n\n${jsonInstruction}`
        : jsonInstruction;
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.config.apiKey!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(this.config.timeout || 30000),
    });

    if (!response.ok) {
      await this.handleAPIError(response);
    }

    const data = await response.json();

    // Check for content filtering
    if (data.stop_reason === 'end_turn' && data.content?.length === 0) {
      throw new ContentFilteredError(
        'Content was filtered by Claude safety system',
        this.name
      );
    }

    // Extract text from response
    const content = data.content?.[0];
    if (!content || content.type !== 'text') {
      throw new APIError(
        'No text content in response',
        this.name,
        response.status,
        data
      );
    }

    const text = content.text || '';

    // Extract usage information
    const usage = data.usage
      ? {
          promptTokens: data.usage.input_tokens || 0,
          completionTokens: data.usage.output_tokens || 0,
          totalTokens: (data.usage.input_tokens || 0) + (data.usage.output_tokens || 0),
        }
      : undefined;

    return {
      text,
      usage,
      metadata: {
        model,
        stopReason: data.stop_reason,
        messageId: data.id,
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

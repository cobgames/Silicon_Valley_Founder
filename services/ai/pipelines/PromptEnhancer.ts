/**
 * Prompt enhancement service
 * Generates optimized prompts for image generation based on game style
 */

import type { ITextProvider } from '../providers/text/ITextProvider';
import type {
  PromptGenerationInput,
  PromptGenerationOutput,
} from '../storage/types';
import { PromptGenerationError } from '../infrastructure/errors';

// ============================================================================
// Prompt Enhancement
// ============================================================================

export class PromptEnhancer {
  constructor(private textProvider: ITextProvider) {}

  private readonly defaultTemperature = 0.7;
  private readonly defaultMaxTokens = 500;

  /**
   * Enhance a prompt for image generation
   */
  async enhance(
    input: PromptGenerationInput,
    options?: { temperature?: number; maxTokens?: number }
  ): Promise<PromptGenerationOutput> {
    try {
      const systemPrompt = this.buildSystemPrompt(input);
      const userPrompt = this.buildUserPrompt(input);

      const response = await this.textProvider.generate({
        prompt: userPrompt,
        systemPrompt,
        temperature: options?.temperature ?? this.defaultTemperature,
        maxTokens: options?.maxTokens ?? this.defaultMaxTokens,
        format: 'json',
        schema: {
          type: 'object',
          properties: {
            enhancedPrompt: { type: 'string' },
            negativePrompt: { type: 'string' },
          },
          required: ['enhancedPrompt'],
        },
      });

      const result = JSON.parse(response.text);

      return {
        enhancedPrompt: result.enhancedPrompt,
        negativePrompt: result.negativePrompt,
      };
    } catch (error) {
      throw new PromptGenerationError(
        `Failed to enhance prompt: ${error}`,
        this.textProvider.name,
        error as Error
      );
    }
  }

  /**
   * Build system prompt for the text model
   */
  private buildSystemPrompt(input: PromptGenerationInput): string {
    return `You are an expert prompt engineer for image generation models. Your task is to transform game card descriptions into detailed, high-quality image generation prompts.

Game Style: ${input.gameStyle}
Theme: ${input.themeId}
${input.styleGuide ? `Style Guide: ${input.styleGuide}` : ''}

Guidelines:
1. Maintain consistency with the game's visual style and theme
2. Be specific about composition, lighting, and mood
3. Include relevant artistic style keywords (e.g., "digital art", "cinematic", "illustration")
4. Avoid text or UI elements in the image
5. Focus on visual storytelling that matches the card's narrative
6. Keep prompts concise but descriptive (50-100 words)
7. Generate a negative prompt to avoid unwanted elements

Output format: JSON with "enhancedPrompt" and "negativePrompt" fields.`;
  }

  /**
   * Build user prompt with card context
   */
  private buildUserPrompt(input: PromptGenerationInput): string {
    return `Transform this card description into an optimized image generation prompt:

Card Context: ${input.cardContext}

Generate a detailed prompt that captures the essence of this moment in the game's visual style.`;
  }

  /**
   * Batch enhance multiple prompts
   */
  async enhanceBatch(
    inputs: PromptGenerationInput[]
  ): Promise<PromptGenerationOutput[]> {
    // Process in parallel with concurrency limit
    const concurrency = 3;
    const results: PromptGenerationOutput[] = [];

    for (let i = 0; i < inputs.length; i += concurrency) {
      const batch = inputs.slice(i, i + concurrency);
      const batchResults = await Promise.all(
        batch.map(input => this.enhance(input))
      );
      results.push(...batchResults);
    }

    return results;
  }
}

// ============================================================================
// Style Presets
// ============================================================================

export const STYLE_PRESETS: Record<string, string> = {
  'modern-tech': 'sleek, modern, tech startup aesthetic, clean lines, professional photography, shallow depth of field',
  'pixel-art': '16-bit pixel art, retro gaming style, vibrant colors, nostalgic',
  'watercolor': 'watercolor painting, soft edges, artistic, hand-painted feel',
  'realistic': 'photorealistic, high detail, professional photography, cinematic lighting',
  'cartoon': 'cartoon illustration, bold colors, expressive characters, playful',
  'noir': 'film noir, black and white, dramatic shadows, high contrast',
  'cyberpunk': 'cyberpunk aesthetic, neon lights, futuristic, dystopian',
  'fantasy': 'fantasy art, magical, epic, detailed illustration',
};

/**
 * Get style keywords for a theme
 */
export function getStyleKeywords(themeId: string): string {
  return STYLE_PRESETS[themeId] || STYLE_PRESETS['realistic'];
}

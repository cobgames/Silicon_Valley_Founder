/**
 * Admin AI Service — wraps existing PromptEnhancer + ImageProvider
 */

import { PromptEnhancer } from '@/services/ai/pipelines/PromptEnhancer';
import { OllamaTextProvider } from '@/services/ai/providers/text/OllamaTextProvider';
import { GeminiImageProvider } from '@/services/ai/providers/image/GeminiImageProvider';
import { getConfig } from '@/services/ai/config';
import type { PromptGenerationInput, PromptGenerationOutput } from '@/services/ai/storage/types';
import type { ImageGenerationResponse, AspectRatio } from '@/services/ai/types';

// ============================================================================
// Text — Prompt enhancement
// ============================================================================

function getTextProvider(): OllamaTextProvider {
  const cfg = getConfig();
  const ollamaCfg = cfg.text.providers.ollama ?? {
    baseUrl: 'http://localhost:11434',
    model: 'qwen3:30b',
    timeout: 120000,
  };
  return new OllamaTextProvider(ollamaCfg);
}

export async function enhancePrompt(input: PromptGenerationInput): Promise<PromptGenerationOutput> {
  const provider = getTextProvider();
  const enhancer = new PromptEnhancer(provider);
  return enhancer.enhance(input);
}

export function getTextModelName(): string {
  const cfg = getConfig();
  return cfg.text.providers.ollama?.model ?? 'qwen3:30b';
}

// ============================================================================
// Image — generation
// ============================================================================

function getImageProvider(): GeminiImageProvider {
  const cfg = getConfig();
  const geminiCfg = cfg.image.providers.gemini ?? {
    model: 'imagen-3.0-generate-001',
    timeout: 60000,
  };
  return new GeminiImageProvider(geminiCfg);
}

export async function generateImage(
  prompt: string,
  negativePrompt?: string,
  aspectRatio?: AspectRatio | string
): Promise<ImageGenerationResponse> {
  const provider = getImageProvider();
  return provider.generate({
    prompt,
    negativePrompt,
    aspectRatio,
    numImages: 1,
  });
}

export function getImageModelName(): string {
  const cfg = getConfig();
  return cfg.image.providers.gemini?.model ?? 'imagen-3.0-generate-001';
}

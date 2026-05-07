/**
 * Admin AI Service — wraps existing PromptEnhancer + ImageProvider
 */

import { PromptEnhancer } from '@shared/services/ai/pipelines/PromptEnhancer';
import { GeminiTextProvider } from '@shared/services/ai/providers/text/GeminiTextProvider';
import { OpenAITextProvider } from '@shared/services/ai/providers/text/OpenAITextProvider';
import { OllamaTextProvider } from '@shared/services/ai/providers/text/OllamaTextProvider';
import { ClaudeTextProvider } from '@shared/services/ai/providers/text/ClaudeTextProvider';
import { GeminiImageProvider } from '@shared/services/ai/providers/image/GeminiImageProvider';
import { StableDiffusionProvider } from '@shared/services/ai/providers/image/StableDiffusionProvider';
import { BananaProvider } from '@shared/services/ai/providers/image/BananaProvider';
import { DiceBearProvider } from '@shared/services/ai/providers/image/DiceBearProvider';
import {
  getConfig,
  getImageProviderConfig,
  getTextProviderConfig,
} from '@shared/services/ai/config';
import type {
  PromptGenerationInput,
  PromptGenerationOutput,
} from '@shared/services/ai/storage/types';
import type {
  ImageGenerationResponse,
  TextProviderType,
  ImageProviderType,
  ProviderConfig,
} from '@shared/services/ai/types';

interface PromptRuntimeOptions {
  projectId?: string;
  provider?: TextProviderType;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

interface ImageRuntimeOptions {
  projectId?: string;
  provider?: ImageProviderType;
  model?: string;
  timeout?: number;
  negativePrompt?: string;
  aspectRatio?: string;
  numberOfImages?: number;
  seed?: number;
  safetyFilterLevel?: string;
  personGeneration?: string;
  thinkingLevel?: string;
  mediaResolution?: string;
  imageSize?: string;
}

// ============================================================================
// Text — Prompt enhancement
// ============================================================================

function buildProviderConfig(base: ProviderConfig | undefined, model?: string): ProviderConfig {
  return {
    ...(base || {}),
    ...(model ? { model } : {}),
  };
}

function getTextProvider(options?: PromptRuntimeOptions) {
  const cfg = getConfig();
  const provider = options?.provider ?? cfg.text.defaultProvider;
  const providerCfg = buildProviderConfig(
    getTextProviderConfig(provider, options?.projectId),
    options?.model,
  );

  switch (provider) {
    case 'gemini':
      return new GeminiTextProvider(providerCfg);
    case 'openai':
      return new OpenAITextProvider(providerCfg);
    case 'ollama':
      return new OllamaTextProvider({
        baseUrl: 'http://localhost:11434',
        model: 'qwen3:30b',
        timeout: 120000,
        ...providerCfg,
      });
    case 'claude':
      return new ClaudeTextProvider(providerCfg);
    default:
      return new OllamaTextProvider({
        baseUrl: 'http://localhost:11434',
        model: 'qwen3:30b',
        timeout: 120000,
      });
  }
}

export async function enhancePrompt(
  input: PromptGenerationInput,
  options?: PromptRuntimeOptions,
): Promise<PromptGenerationOutput> {
  const provider = getTextProvider(options);
  const enhancer = new PromptEnhancer(provider);
  return enhancer.enhance(input, {
    temperature: options?.temperature,
    maxTokens: options?.maxTokens,
  });
}

export function getTextModelName(projectId?: string, provider?: TextProviderType): string {
  const cfg = getConfig();
  const activeProvider = provider ?? cfg.text.defaultProvider;
  return getTextProviderConfig(activeProvider, projectId)?.model ?? 'unknown';
}

// ============================================================================
// Image — generation
// ============================================================================

function getImageProvider(options?: ImageRuntimeOptions) {
  const cfg = getConfig();
  const provider = options?.provider ?? cfg.image.defaultProvider;
  const providerCfg = buildProviderConfig(
    getImageProviderConfig(provider, options?.projectId),
    options?.model,
  );
  const timeoutInput = Number(options?.timeout ?? providerCfg.timeout ?? 0);
  const resolvedTimeout =
    Number.isFinite(timeoutInput) && timeoutInput > 0 ? Math.max(timeoutInput, 180000) : 180000;

  switch (provider) {
    case 'gemini':
      return new GeminiImageProvider({
        model: 'gemini-3-pro-image-preview',
        ...providerCfg,
        timeout: resolvedTimeout,
      });
    case 'stable-diffusion':
      return new StableDiffusionProvider(providerCfg);
    case 'banana':
      return new BananaProvider(providerCfg);
    case 'dicebear':
      return new DiceBearProvider(providerCfg);
    default:
      return new GeminiImageProvider({
        model: 'gemini-3-pro-image-preview',
        ...providerCfg,
        timeout: resolvedTimeout,
      });
  }
}

export async function generateImage(
  prompt: string,
  options?: ImageRuntimeOptions,
): Promise<ImageGenerationResponse> {
  const provider = getImageProvider(options);

  const params: Record<string, unknown> = {};
  if (options?.safetyFilterLevel) params.safety_filter_level = options.safetyFilterLevel;
  if (options?.personGeneration) params.person_generation = options.personGeneration;
  if (options?.thinkingLevel) params.thinking_level = options.thinkingLevel;
  if (options?.mediaResolution) params.media_resolution = options.mediaResolution;
  if (options?.imageSize) params.image_size = options.imageSize;

  return provider.generate({
    prompt,
    negativePrompt: options?.negativePrompt,
    aspectRatio: options?.aspectRatio,
    numImages: options?.numberOfImages ?? 1,
    seed: options?.seed,
    params,
  });
}

export function getImageModelName(projectId?: string, provider?: ImageProviderType): string {
  const cfg = getConfig();
  const activeProvider = provider ?? cfg.image.defaultProvider;
  return getImageProviderConfig(activeProvider, projectId)?.model ?? 'unknown';
}

/**
 * Schemas for `/api/ai/*` — the server-side AI proxy declared in ADR-0002.
 *
 * The client never holds AI keys; it sends a request that matches one of
 * these schemas, and admin-api validates / forwards / audits.
 */

import { z } from 'zod';

// ============================================================================
// Text generation
// ============================================================================

export const AITextProviderSchema = z.enum(['gemini', 'openai', 'ollama', 'claude']);
export type AITextProvider = z.infer<typeof AITextProviderSchema>;

export const AITextGenerateRequestSchema = z.object({
  /** Free-form prompt. Server may apply system prompts on top. */
  prompt: z.string().min(1).max(50_000),
  /** Optional override; otherwise server picks per project. */
  provider: AITextProviderSchema.optional(),
  /** Optional model name override. */
  model: z.string().optional(),
  /** Soft length cap for the response. */
  maxTokens: z.number().int().positive().max(8192).optional(),
  /** 0 = deterministic, 1 = creative. Server-side default if omitted. */
  temperature: z.number().min(0).max(2).optional(),
  /** Pass-through metadata recorded for audit (project/asset etc.). */
  meta: z
    .object({
      projectId: z.string().optional(),
      assetType: z.string().optional(),
      assetId: z.string().optional(),
    })
    .optional(),
});

export type AITextGenerateRequest = z.infer<typeof AITextGenerateRequestSchema>;

export const AITextGenerateResponseSchema = z.object({
  text: z.string(),
  usage: z
    .object({
      inputTokens: z.number().int().nonnegative().optional(),
      outputTokens: z.number().int().nonnegative().optional(),
    })
    .optional(),
  model: z.string(),
  provider: AITextProviderSchema,
});

export type AITextGenerateResponse = z.infer<typeof AITextGenerateResponseSchema>;

// ============================================================================
// Image generation
// ============================================================================

export const AIImageProviderSchema = z.enum(['gemini', 'stable-diffusion', 'banana', 'dicebear']);
export type AIImageProvider = z.infer<typeof AIImageProviderSchema>;

export const AIImageGenerateRequestSchema = z.object({
  prompt: z.string().min(1).max(8192),
  provider: AIImageProviderSchema.optional(),
  model: z.string().optional(),
  width: z.number().int().min(64).max(4096).optional(),
  height: z.number().int().min(64).max(4096).optional(),
  /** 1–8 images per request. Higher counts must be batched server-side. */
  count: z.number().int().min(1).max(8).default(1),
  /** Optional seed for reproducibility. */
  seed: z.union([z.string(), z.number().int()]).optional(),
  meta: z
    .object({
      projectId: z.string().optional(),
      assetType: z.string().optional(),
      assetId: z.string().optional(),
    })
    .optional(),
});

export type AIImageGenerateRequest = z.infer<typeof AIImageGenerateRequestSchema>;

export const AIGeneratedImageSchema = z.object({
  /** Inline base64 (data URL not included). */
  base64: z.string().optional(),
  /** OR a remote URL the client can fetch. */
  url: z.string().url().optional(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  seed: z.union([z.string(), z.number().int()]).optional(),
  mimeType: z.string().default('image/png'),
});

export type AIGeneratedImage = z.infer<typeof AIGeneratedImageSchema>;

export const AIImageGenerateResponseSchema = z.object({
  images: z.array(AIGeneratedImageSchema).min(1),
  model: z.string(),
  provider: AIImageProviderSchema,
});

export type AIImageGenerateResponse = z.infer<typeof AIImageGenerateResponseSchema>;

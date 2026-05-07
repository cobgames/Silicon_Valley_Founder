// admin-api/modules/aiProxy.ts — depth: src/apps/admin-api/modules
//
// Server-side AI proxy. Implements ADR-0002 (no AI keys in client) +
// ADR-0009 §2 (per-user rate limit + wallet ledger debit).
//
// Endpoints:
//   POST /api/ai/text/generate     → text completion, cost: 2–3 sparks
//   POST /api/ai/image/generate    → image generation, cost: 6–10 sparks
//
// Both endpoints:
//   1. Validate request body via `@sanctuary/api-contract` Zod schema
//   2. Resolve userId from auth middleware
//   3. Per-user rate limit (TokenBucket per user, see userRateLimit.ts)
//   4. Read wallet balance, debit sparks, write `wallet_ledger` entry
//   5. Forward to provider (Gemini) via fetch
//   6. Return response matching schema
//
// **Provider failures are surfaced as 5xx with `ApiError` shape; wallet
// debit is rolled back on provider error**. Per-user limit returns 429 with
// `Retry-After` header.

import express, { type Express, type Request, type Response, type Router } from 'express';
import { ai, type ApiError } from '@sanctuary/api-contract';

// Convenience locals — schemas + types come through the `ai` namespace.
const AITextGenerateRequestSchema = ai.AITextGenerateRequestSchema;
const AIImageGenerateRequestSchema = ai.AIImageGenerateRequestSchema;
type AITextGenerateRequest = ai.AITextGenerateRequest;
type AITextGenerateResponse = ai.AITextGenerateResponse;
type AIImageGenerateRequest = ai.AIImageGenerateRequest;
type AIImageGenerateResponse = ai.AIImageGenerateResponse;
type AITextProvider = ai.AITextProvider;
type AIImageProvider = ai.AIImageProvider;
import { getRegistry, tryConsume } from './userRateLimit.js';
import { createMemoryRateLimiter, type RateLimiter } from './rateLimit/index.js';
import {
  createMockContentSafetyChecker,
  type ContentSafetyChecker,
} from './contentSafety/index.js';
import { resolveUserId, type AuthedRequest, type SanitizeSegment } from './routeHelpers.js';

// ---------------------------------------------------------------------------
// Spark cost table — keep in sync with `modules/constants.ts` for asset
// regeneration; AI proxy uses its own row for simple text/image generation.
// ---------------------------------------------------------------------------

export const AI_SPARK_COST = {
  text: 2,
  image: 6,
} as const;

// Per-user limits. Image is more expensive → smaller bucket.
const TEXT_BUCKET = { capacity: 30, refillPerSecond: 30 / 60 }; // 30 / minute
const IMAGE_BUCKET = { capacity: 10, refillPerSecond: 10 / 60 }; // 10 / minute

// ---------------------------------------------------------------------------
// Provider interfaces (server-only — admin-api owns API keys)
// ---------------------------------------------------------------------------

export interface TextProviderCall {
  (req: AITextGenerateRequest): Promise<AITextGenerateResponse>;
}

export interface ImageProviderCall {
  (req: AIImageGenerateRequest): Promise<AIImageGenerateResponse>;
}

/**
 * Default text provider — Gemini via REST. Reads `GEMINI_API_KEY` from env.
 * For testing or fallback, replace at registration time via `ctx.providers`.
 */
async function defaultGeminiText(req: AITextGenerateRequest): Promise<AITextGenerateResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY not configured');
  }
  const model = req.model || 'gemini-1.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model,
  )}:generateContent?key=${apiKey}`;
  const body = {
    contents: [{ role: 'user', parts: [{ text: req.prompt }] }],
    generationConfig: {
      maxOutputTokens: req.maxTokens ?? 1024,
      temperature: req.temperature ?? 0.7,
    },
  };
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`gemini text ${res.status}: ${await res.text().catch(() => '')}`);
  }
  const data = (await res.json()) as any;
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const usage = data?.usageMetadata;
  return {
    text,
    model,
    provider: 'gemini' as AITextProvider,
    usage: usage
      ? {
          inputTokens: Number(usage.promptTokenCount) || undefined,
          outputTokens: Number(usage.candidatesTokenCount) || undefined,
        }
      : undefined,
  };
}

async function defaultGeminiImage(req: AIImageGenerateRequest): Promise<AIImageGenerateResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY not configured');
  }
  const model = req.model || 'gemini-2.0-flash-exp';
  // Gemini image gen via the same generateContent endpoint with response modality.
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model,
  )}:generateContent?key=${apiKey}`;
  const body = {
    contents: [{ role: 'user', parts: [{ text: req.prompt }] }],
    generationConfig: { responseModalities: ['IMAGE'] },
  };
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`gemini image ${res.status}: ${await res.text().catch(() => '')}`);
  }
  const data = (await res.json()) as any;
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  const images = parts
    .filter((p: any) => p?.inlineData?.data)
    .map((p: any) => ({
      base64: p.inlineData.data as string,
      width: req.width ?? 512,
      height: req.height ?? 512,
      mimeType: (p.inlineData.mimeType as string) || 'image/png',
    }));
  if (images.length === 0) {
    throw new Error('gemini returned no image');
  }
  return {
    images,
    model,
    provider: 'gemini' as AIImageProvider,
  };
}

// ---------------------------------------------------------------------------
// Repository interface — write `wallet_ledger` and update `wallet_accounts`.
// Caller injects an actual repo (postgres or supabase or in-memory).
// ---------------------------------------------------------------------------

export interface WalletLedgerEntry {
  id: string;
  userId: string;
  changeAmount: number;
  reason: string;
  payload: Record<string, unknown>;
  createdAt: number;
}

export interface AiProxyRepository {
  /**
   * Atomically: check balance ≥ amount, debit `wallet_accounts`, append
   * `wallet_ledger` entry. Throw if insufficient balance. Returns the
   * resulting ledger entry id.
   */
  debitForGeneration(args: {
    userId: string;
    amount: number;
    reason: string;
    payload: Record<string, unknown>;
  }): Promise<WalletLedgerEntry>;

  /** Compensating credit if provider call fails after debit. */
  refundForFailure(args: {
    userId: string;
    amount: number;
    reason: string;
    originalLedgerId: string;
  }): Promise<void>;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeLedgerId(): string {
  return `aiprx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function sendApiError(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown,
): void {
  const body: ApiError = {
    error: { code, message, details },
    timestamp: Date.now(),
  };
  res.status(status).json(body);
}

// ---------------------------------------------------------------------------
// Route registration
// ---------------------------------------------------------------------------

export interface AiProxyContext {
  sanitizeSegment: SanitizeSegment;
  repository: AiProxyRepository;
  /**
   * Cross-process safe rate limiter. Optional — when omitted the proxy
   * builds an in-process memory limiter (single admin-api dev mode).
   * Production should pass a Redis-backed limiter from
   * `modules/rateLimit/createAiRateLimiter`.
   */
  rateLimiter?: RateLimiter;
  /**
   * ADR-0009 §8: prompt content moderation. Defaults to a keyword-based
   * mock checker so dev still gets first-line filtering; production should
   * inject `createContentSafetyChecker()` from `modules/contentSafety`
   * which honours `CONTENT_SAFETY_PROVIDER`.
   */
  contentSafety?: ContentSafetyChecker;
  providers?: {
    text?: TextProviderCall;
    image?: ImageProviderCall;
  };
}

export function registerAiProxyRoutes(app: Express, ctx: AiProxyContext): Router {
  const router = express.Router();
  // Eagerly seed the legacy in-memory registries so other code paths still
  // depending on `getRegistry` keep working; they are unused when a
  // ctx.rateLimiter is supplied.
  getRegistry('ai:text', TEXT_BUCKET.capacity, TEXT_BUCKET.refillPerSecond);
  getRegistry('ai:image', IMAGE_BUCKET.capacity, IMAGE_BUCKET.refillPerSecond);
  void tryConsume;
  const limiter: RateLimiter =
    ctx.rateLimiter ??
    createMemoryRateLimiter({
      scopes: {
        'ai:text': { capacity: TEXT_BUCKET.capacity, refillPerSecond: TEXT_BUCKET.refillPerSecond },
        'ai:image': {
          capacity: IMAGE_BUCKET.capacity,
          refillPerSecond: IMAGE_BUCKET.refillPerSecond,
        },
      },
    });
  const safety: ContentSafetyChecker = ctx.contentSafety ?? createMockContentSafetyChecker();
  const textProvider = ctx.providers?.text ?? defaultGeminiText;
  const imageProvider = ctx.providers?.image ?? defaultGeminiImage;

  router.post('/text/generate', async (req: Request, res: Response) => {
    const parsed = AITextGenerateRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendApiError(res, 400, 'ai/bad_request', 'invalid request body', parsed.error.issues);
    }
    const userId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
    if (!userId || userId === 'guest_user') {
      return sendApiError(res, 401, 'ai/unauthenticated', 'login required');
    }

    const limit = await limiter.tryConsume('ai:text', userId, 1);
    if (!limit.ok) {
      res.setHeader('Retry-After', String(Math.ceil(limit.retryAfterMs / 1000)));
      return sendApiError(res, 429, 'ai/rate_limited', 'too many AI text calls', {
        retryAfterMs: limit.retryAfterMs,
        remaining: limit.remaining,
      });
    }

    // Content safety must run before the wallet debit so a blocked prompt
    // never costs the user sparks (ADR-0009 §8).
    const safetyResult = await safety.checkText(parsed.data.prompt, { scene: 'ai_text_generate' });
    if (!safetyResult.allowed) {
      return sendApiError(res, 422, 'ai/content_blocked', 'prompt rejected by content safety', {
        reason: safetyResult.reason ?? 'unspecified',
        provider: safetyResult.provider,
      });
    }

    let ledger: WalletLedgerEntry;
    try {
      ledger = await ctx.repository.debitForGeneration({
        userId,
        amount: AI_SPARK_COST.text,
        reason: 'ai.text.generate',
        payload: {
          provider: parsed.data.provider ?? 'gemini',
          model: parsed.data.model,
          meta: parsed.data.meta,
        },
      });
    } catch (err) {
      return sendApiError(
        res,
        402,
        'ai/insufficient_sparks',
        err instanceof Error ? err.message : 'insufficient sparks',
      );
    }

    try {
      const result = await textProvider(parsed.data);
      return res.json(result satisfies AITextGenerateResponse);
    } catch (err) {
      // Provider failure — compensate the debit so user isn't charged.
      await ctx.repository
        .refundForFailure({
          userId,
          amount: AI_SPARK_COST.text,
          reason: 'ai.text.refund',
          originalLedgerId: ledger.id,
        })
        .catch(() => {
          /* refund best-effort; if it fails, ledger has both entries */
        });
      return sendApiError(
        res,
        502,
        'ai/provider_error',
        err instanceof Error ? err.message : 'provider error',
      );
    }
  });

  router.post('/image/generate', async (req: Request, res: Response) => {
    const parsed = AIImageGenerateRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendApiError(res, 400, 'ai/bad_request', 'invalid request body', parsed.error.issues);
    }
    const userId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
    if (!userId || userId === 'guest_user') {
      return sendApiError(res, 401, 'ai/unauthenticated', 'login required');
    }

    const limit = await limiter.tryConsume('ai:image', userId, 1);
    if (!limit.ok) {
      res.setHeader('Retry-After', String(Math.ceil(limit.retryAfterMs / 1000)));
      return sendApiError(res, 429, 'ai/rate_limited', 'too many AI image calls', {
        retryAfterMs: limit.retryAfterMs,
        remaining: limit.remaining,
      });
    }

    const safetyResult = await safety.checkText(parsed.data.prompt, { scene: 'ai_image_generate' });
    if (!safetyResult.allowed) {
      return sendApiError(res, 422, 'ai/content_blocked', 'prompt rejected by content safety', {
        reason: safetyResult.reason ?? 'unspecified',
        provider: safetyResult.provider,
      });
    }

    const cost = AI_SPARK_COST.image * (parsed.data.count ?? 1);
    let ledger: WalletLedgerEntry;
    try {
      ledger = await ctx.repository.debitForGeneration({
        userId,
        amount: cost,
        reason: 'ai.image.generate',
        payload: {
          provider: parsed.data.provider ?? 'gemini',
          model: parsed.data.model,
          count: parsed.data.count,
          meta: parsed.data.meta,
        },
      });
    } catch (err) {
      return sendApiError(
        res,
        402,
        'ai/insufficient_sparks',
        err instanceof Error ? err.message : 'insufficient sparks',
      );
    }

    try {
      const result = await imageProvider(parsed.data);
      return res.json(result satisfies AIImageGenerateResponse);
    } catch (err) {
      await ctx.repository
        .refundForFailure({
          userId,
          amount: cost,
          reason: 'ai.image.refund',
          originalLedgerId: ledger.id,
        })
        .catch(() => {
          /* best effort */
        });
      return sendApiError(
        res,
        502,
        'ai/provider_error',
        err instanceof Error ? err.message : 'provider error',
      );
    }
  });

  app.use('/api/ai', router);
  return router;
}

// Export private helpers for tests without polluting the public surface.
export const _internal = { defaultGeminiText, defaultGeminiImage, makeLedgerId };
// Re-export the namespace for downstream importers (clarity at call site).
export { ai };

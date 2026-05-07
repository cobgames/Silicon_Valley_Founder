/**
 * Re-export of `@sanctuary/api-contract` AI schemas for client-side use.
 *
 * This file exists to:
 *   1. prove the workspace wiring (Vite alias, TS path) is in place; and
 *   2. give client code a single import path for AI request/response shapes,
 *      so admin-api proxy migration (per ADR-0002) becomes a one-line change.
 *
 * When the `/api/ai/*` proxy endpoints are wired up in admin-api, the client
 * fetch call sites will use `AITextGenerateRequest` / `AITextGenerateResponse`
 * from here as their argument / return types — and admin-api will validate
 * incoming requests using the matching `*RequestSchema`.
 */

export {
  AITextGenerateRequestSchema,
  AITextGenerateResponseSchema,
  AIImageGenerateRequestSchema,
  AIImageGenerateResponseSchema,
  AIGeneratedImageSchema,
  AITextProviderSchema,
  AIImageProviderSchema,
  type AITextGenerateRequest,
  type AITextGenerateResponse,
  type AIImageGenerateRequest,
  type AIImageGenerateResponse,
  type AIGeneratedImage,
  type AITextProvider,
  type AIImageProvider,
} from '@sanctuary/api-contract/ai';

export {
  ApiErrorSchema,
  PaginationSchema,
  type ApiError,
  type Pagination,
} from '@sanctuary/api-contract/common';

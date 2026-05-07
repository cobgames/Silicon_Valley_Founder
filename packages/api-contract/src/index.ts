/**
 * `@sanctuary/api-contract`
 *
 * Single source of truth for the API surface between `apps/admin-api` and the
 * web/mobile clients. Both sides import the same Zod schemas; admin-api
 * validates request bodies, clients derive TypeScript types from the schemas.
 *
 * Conventions:
 *   - Each endpoint group has its own file (e.g. `ai.ts`, `auth.ts`).
 *   - Schemas come in `<Name>RequestSchema` / `<Name>ResponseSchema` pairs.
 *   - Types are inferred via `z.infer` and exported alongside the schemas.
 *   - Errors share a common shape — see `./common.ts`.
 *
 * See ADR-0005 (Monorepo + 共享 Zod 契约 package).
 */

export * from './common.js';
export * as ai from './ai.js';

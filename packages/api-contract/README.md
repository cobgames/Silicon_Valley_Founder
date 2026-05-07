# @sanctuary/api-contract

**Source of truth for `/api/*` request/response shapes.** Both `apps/admin-api`
and the web/mobile clients import the same Zod schemas from here — admin-api
validates incoming requests, clients derive types via `z.infer`.

See [ADR-0005](../../docs/architecture/adr/0005-monorepo-and-shared-contract.md).

## Layout

```
src/
├── index.ts        # entry — re-exports each endpoint group
├── common.ts       # ApiError, Pagination
├── ai.ts           # /api/ai/* (server-side AI proxy)
└── …               # one file per endpoint group
```

## Adding a new endpoint

1. Pick or create a file under `src/`.
2. Define schemas in `<Name>RequestSchema` / `<Name>ResponseSchema` pairs.
3. Export inferred types via `z.infer`.
4. Re-export the namespace from `src/index.ts` if it's a new group.
5. Wire admin-api to validate using the request schema.
6. On the client, type the call site with the inferred response type.

## Why a workspace package?

- Frontend and backend can import the **same module identity** (`@sanctuary/api-contract`).
- Type drift is structurally impossible — there's only one schema.
- Future independent versioning and publishing remain possible without a rewrite.

## Status

- ✅ Skeleton + first endpoint (`/api/ai/*`)
- ⏳ Wire each existing admin-api route to a schema (incremental)
- ⏳ Migrate `apps/admin-api` from JS → TS so it can `import` schemas directly
  (currently can use `tsx` to consume them)

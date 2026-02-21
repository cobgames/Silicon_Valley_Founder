import { createPgPool, resolvePgConfig } from './pgPool.js';
import { createRuntimeStateRepository } from './runtimeStateRepo.js';

export function createSupabaseRepo() {
  const resolved = resolvePgConfig({ prefix: 'SUPABASE_', fallbackPrefix: '' });
  const pool = resolved.ready ? createPgPool(resolved.config) : null;
  return createRuntimeStateRepository({
    backend: 'supabase',
    pool,
    ready: resolved.ready,
    missing: resolved.missing,
    stateKey: 'global_runtime',
  });
}

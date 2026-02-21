import { createPgPool, resolvePgConfig } from './pgPool.js';
import { createRuntimeStateRepository } from './runtimeStateRepo.js';

export function createPostgresRepo() {
  const resolved = resolvePgConfig();
  const pool = resolved.ready ? createPgPool(resolved.config) : null;
  return createRuntimeStateRepository({
    backend: 'postgres',
    pool,
    ready: resolved.ready,
    missing: resolved.missing,
    stateKey: 'cn_runtime',
  });
}

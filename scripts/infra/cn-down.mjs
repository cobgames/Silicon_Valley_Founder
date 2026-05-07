#!/usr/bin/env node
/**
 * Stop the CN local infrastructure stack.
 *
 * Set `PRUNE_VOLUMES=true` to also remove Docker volumes (destroys MinIO and
 * Postgres data). Cross-platform replacement for `cn-down.sh`.
 */

import { INFRA_PATHS, capture, composeArgs, resolveEnvFileWithFallback, run } from '../lib.mjs';

const envFile = (() => {
  const override = process.env.INFRA_ENV_FILE;
  if (override) return override;
  try {
    return resolveEnvFileWithFallback(INFRA_PATHS.infraEnv, INFRA_PATHS.infraEnvExample);
  } catch {
    return INFRA_PATHS.infraEnvExample;
  }
})();

const dockerProbe = capture('docker', ['info']);
if (dockerProbe.status !== 0) {
  console.error('[infra] Docker daemon is not running. Nothing to stop.');
  process.exit(0);
}

const extra = [];
if (process.env.PRUNE_VOLUMES === 'true') {
  extra.push('--volumes', '--remove-orphans');
}

run('docker', [
  ...composeArgs({ composeFile: INFRA_PATHS.composeLocal, envFile }),
  'down',
  ...extra,
]);

console.log('[infra] CN local stack is down');

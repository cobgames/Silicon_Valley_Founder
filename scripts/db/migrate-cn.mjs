#!/usr/bin/env node
/**
 * Run the CN-region database migrations against the local Postgres instance
 * started by `infra:cn:up`. Equivalent to `migrate-cn.sh` but pure Node.
 */

import path from 'node:path';
import {
  INFRA_PATHS,
  REPO_ROOT,
  applyEnv,
  loadEnvFile,
  resolveEnvFileWithFallback,
  run,
} from '../lib.mjs';

const envFile = (() => {
  const override = process.env.APP_ENV_FILE;
  if (override) return override;
  try {
    return resolveEnvFileWithFallback(INFRA_PATHS.appEnv, INFRA_PATHS.appEnvExample);
  } catch (err) {
    console.error(`[db] ${err.message}`);
    process.exit(1);
  }
})();

if (envFile.endsWith('.example')) {
  console.log(`[db] APP_ENV_FILE not found, fallback to example: ${envFile}`);
}

applyEnv(loadEnvFile(envFile));

run('npm', ['--prefix', path.join(REPO_ROOT, 'src/apps/admin-api'), 'run', 'migrate:cn']);

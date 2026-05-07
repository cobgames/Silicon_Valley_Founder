#!/usr/bin/env node
/**
 * Dev-launcher for the CN-region admin-api. Loads `cn.local.app.env` and
 * runs the admin-api's own `dev` script. Cross-platform replacement for
 * `dev-cn.sh`.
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
    console.error(`[admin-api] ${err.message}`);
    process.exit(1);
  }
})();

if (envFile.endsWith('.example')) {
  console.log(`[admin-api] APP_ENV_FILE not found, fallback to example: ${envFile}`);
}

applyEnv(loadEnvFile(envFile));

run('npm', ['--prefix', path.join(REPO_ROOT, 'src/apps/admin-api'), 'run', 'dev']);

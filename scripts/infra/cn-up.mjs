#!/usr/bin/env node
/**
 * Bring up the CN local infrastructure stack (Postgres + Redis + MinIO).
 *
 * Cross-platform replacement for the old `cn-up.sh`. Invoked by:
 *   npm run infra:cn:up
 */

import {
  INFRA_PATHS,
  composeArgs,
  pullImageWithFallback,
  requireDockerRunning,
  resolveEnvFileWithFallback,
  run,
  waitHealthy,
} from '../lib.mjs';

const envFile = (() => {
  const override = process.env.INFRA_ENV_FILE;
  if (override) return override;
  try {
    return resolveEnvFileWithFallback(INFRA_PATHS.infraEnv, INFRA_PATHS.infraEnvExample);
  } catch (err) {
    console.error(`[infra] ${err.message}`);
    process.exit(1);
  }
})();

if (envFile.endsWith('.example')) {
  console.log(`[infra] INFRA_ENV_FILE not found, fallback to example: ${envFile}`);
}

const mirrors = (
  process.env.INFRA_IMAGE_MIRRORS ??
  'docker.m.daocloud.io,mirror.ccs.tencentyun.com,hub-mirror.c.163.com'
).split(',');
const skipIfExists = (process.env.INFRA_SKIP_PULL_IF_EXISTS ?? 'true') === 'true';

requireDockerRunning();

for (const image of [
  'postgres:16-alpine',
  'redis:7-alpine',
  'minio/minio:latest',
  'minio/mc:latest',
]) {
  await pullImageWithFallback(image, mirrors, { skipIfExists });
}

run('docker', [...composeArgs({ composeFile: INFRA_PATHS.composeLocal, envFile }), 'up', '-d']);

await waitHealthy('sanctuary_cn_postgres');
await waitHealthy('sanctuary_cn_redis');
await waitHealthy('sanctuary_cn_minio');

console.log('[infra] CN local stack is up');

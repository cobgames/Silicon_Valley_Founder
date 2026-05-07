#!/usr/bin/env node
/**
 * Roll back CN single-host release to the previous version.
 *
 * Production-only — same Linux assumptions as `deploy-cn-single.mjs`.
 */

import { readdirSync, rmSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { run } from '../lib.mjs';

const DEPLOY_ROOT = process.env.DEPLOY_ROOT || '/srv/sanctuary';
const CURRENT_LINK = path.join(DEPLOY_ROOT, 'current');
const APP_ENV_FILE = process.env.APP_ENV_FILE || path.join(DEPLOY_ROOT, 'env/cn.prod.app.env');

const releases = readdirSync(path.join(DEPLOY_ROOT, 'releases'))
  .filter((name) => /^\d+$/.test(name))
  .sort()
  .reverse();

if (releases.length < 2) {
  console.error('[rollback] not enough releases to rollback');
  process.exit(1);
}

const target = path.join(DEPLOY_ROOT, 'releases', releases[1]);

try {
  rmSync(CURRENT_LINK, { force: true });
} catch {
  /* no-op */
}
symlinkSync(target, CURRENT_LINK, 'dir');

run('docker', ['compose', '-f', 'ops/docker/compose.cn.singlehost.yml', 'up', '-d'], {
  cwd: CURRENT_LINK,
  env: { ...process.env, APP_ENV_FILE },
});

console.log(`[rollback] switched to ${releases[1]}`);

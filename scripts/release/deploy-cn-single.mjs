#!/usr/bin/env node
/**
 * Deploy CN single-host release.
 *
 * NOTE: this script is **production-only** and intended to run on the Linux
 * deployment host. It assumes:
 *   - `rsync` is available on PATH (Linux only)
 *   - the user has write access to `$DEPLOY_ROOT` (default `/srv/sanctuary`)
 *   - Docker Compose is installed and the user can run it
 *
 * On Windows the rsync step will fail — that's intentional, this is not a
 * dev-machine workflow. Cross-platform replacement for `deploy-cn-single.sh`.
 */

import { mkdirSync, rmSync, symlinkSync, statSync } from 'node:fs';
import path from 'node:path';
import { REPO_ROOT, capture, run } from '../lib.mjs';

const DEPLOY_ROOT = process.env.DEPLOY_ROOT || '/srv/sanctuary';
const RELEASE_ID = new Date().toISOString().replace(/[-:T]/g, '').replace(/\..+/, '');
const RELEASE_DIR = path.join(DEPLOY_ROOT, 'releases', RELEASE_ID);
const CURRENT_LINK = path.join(DEPLOY_ROOT, 'current');
const APP_ENV_FILE = process.env.APP_ENV_FILE || path.join(DEPLOY_ROOT, 'env/cn.prod.app.env');

mkdirSync(path.join(DEPLOY_ROOT, 'releases'), { recursive: true });
mkdirSync(path.join(DEPLOY_ROOT, 'backups'), { recursive: true });
mkdirSync(path.join(DEPLOY_ROOT, 'env'), { recursive: true });
mkdirSync(RELEASE_DIR, { recursive: true });

run('rsync', ['-a', '--delete', '--exclude', 'node_modules', `${REPO_ROOT}/`, `${RELEASE_DIR}/`]);

// Atomically swap the `current` symlink.
try {
  rmSync(CURRENT_LINK, { force: true });
} catch {
  /* no-op: link may not exist on first deploy */
}
symlinkSync(RELEASE_DIR, CURRENT_LINK, 'dir');

if (!statSync(APP_ENV_FILE, { throwIfNoEntry: false })) {
  console.error(`[release] missing APP_ENV_FILE: ${APP_ENV_FILE}`);
  process.exit(1);
}

run('docker', ['compose', '-f', 'ops/docker/compose.cn.singlehost.yml', 'up', '-d'], {
  cwd: CURRENT_LINK,
  env: { ...process.env, APP_ENV_FILE },
});

const READY_URL = process.env.READY_URL || 'http://127.0.0.1:8787/readyz';
for (let i = 0; i < 30; i += 1) {
  const probe = capture('curl', ['-fsS', READY_URL]);
  if (probe.status === 0) {
    console.log('[release] readyz passed');
    process.exit(0);
  }
  await new Promise((r) => setTimeout(r, 2000));
}

console.error('[release] readyz failed after deploy');
process.exit(1);

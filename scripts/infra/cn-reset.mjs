#!/usr/bin/env node
/**
 * Tear down the CN local stack (with volumes) and bring it back up clean.
 * Equivalent to the old `cn-reset.sh`.
 */

import { run } from '../lib.mjs';

run('node', ['scripts/infra/cn-down.mjs'], {
  env: { ...process.env, PRUNE_VOLUMES: 'true' },
});
run('node', ['scripts/infra/cn-up.mjs']);

console.log('[infra] CN local stack reset complete');

#!/usr/bin/env node
/**
 * Build the CN-region web bundle and install admin-api production deps.
 * Cross-platform replacement for `build-cn.sh`.
 */

import path from 'node:path';
import { REPO_ROOT, run } from '../lib.mjs';

run('npm', ['run', 'build:cn']);
run('npm', ['--prefix', path.join(REPO_ROOT, 'src/apps/admin-api'), 'install', '--omit=dev']);

console.log('[release] CN build artifacts ready');

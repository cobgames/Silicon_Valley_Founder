#!/usr/bin/env node
/**
 * Seed the CN-region database with a placeholder user.
 *
 * Replaces the heredoc-Node trick from `seed-cn.sh`: env is loaded directly
 * here, then the seed logic runs in-process.
 */

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  INFRA_PATHS,
  REPO_ROOT,
  applyEnv,
  loadEnvFile,
  resolveEnvFileWithFallback,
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

applyEnv(loadEnvFile(envFile));

// Resolve dynamically against the admin-api package so its own node_modules
// are used (admin-api owns the `pg` / `ioredis` deps).
const repoUrl = (relPath) => pathToFileURL(path.join(REPO_ROOT, relPath)).href;
const { createRepository } = await import(
  repoUrl('src/apps/admin-api/modules/repository/index.js')
);

const repo = createRepository({ region: process.env.RELEASE_REGION || 'cn' });
await repo.init();
await repo.write((db) => {
  db.users = db.users || {};
  if (!db.users.seed_user_cn) {
    db.users.seed_user_cn = {
      userId: 'seed_user_cn',
      displayName: 'seed_user_cn',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      wallet: {
        sparks: 188,
        membership: 'none',
        membershipExpiresAt: null,
        walletVersion: 1,
        freeQuota: { storyPack: 1, previewImages: 2 },
        inventory: {},
        inventoryVersion: 1,
        lastDailyGacha: 0,
      },
    };
  }
});
await repo.close();
console.log('[db] seed completed');

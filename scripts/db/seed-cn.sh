#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
APP_ENV_FILE="${APP_ENV_FILE:-$ROOT_DIR/ops/env/cn.local.app.env}"
if [[ ! -f "$APP_ENV_FILE" ]]; then
  APP_ENV_FILE="$ROOT_DIR/ops/env/cn.local.app.env.example"
fi

set -a
# shellcheck disable=SC1090
source "$APP_ENV_FILE"
set +a

cd "$ROOT_DIR"
node --input-type=module <<'NODE'
import { createRepository } from './apps/admin-api/modules/repository/index.js';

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
NODE

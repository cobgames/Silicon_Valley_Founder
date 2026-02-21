#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT_DIR"

npm run build:cn
npm --prefix apps/admin-api install --omit=dev

echo "[release] CN build artifacts ready"

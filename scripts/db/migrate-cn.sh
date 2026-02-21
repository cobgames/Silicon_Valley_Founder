#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
APP_ENV_FILE="${APP_ENV_FILE:-$ROOT_DIR/ops/env/cn.local.app.env}"
if [[ ! -f "$APP_ENV_FILE" ]]; then
  APP_ENV_FILE="$ROOT_DIR/ops/env/cn.local.app.env.example"
  echo "[db] APP_ENV_FILE not found, fallback to example: $APP_ENV_FILE"
fi

set -a
# shellcheck disable=SC1090
source "$APP_ENV_FILE"
set +a

cd "$ROOT_DIR"
npm --prefix apps/admin-api run migrate:cn

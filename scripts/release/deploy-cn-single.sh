#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
DEPLOY_ROOT="${DEPLOY_ROOT:-/srv/sanctuary}"
RELEASE_ID="$(date +%Y%m%d%H%M%S)"
RELEASE_DIR="$DEPLOY_ROOT/releases/$RELEASE_ID"
CURRENT_LINK="$DEPLOY_ROOT/current"
APP_ENV_FILE="${APP_ENV_FILE:-$DEPLOY_ROOT/env/cn.prod.app.env}"

mkdir -p "$DEPLOY_ROOT/releases" "$DEPLOY_ROOT/backups" "$DEPLOY_ROOT/env"
mkdir -p "$RELEASE_DIR"

rsync -a --delete --exclude node_modules "$ROOT_DIR/" "$RELEASE_DIR/"
ln -sfn "$RELEASE_DIR" "$CURRENT_LINK"

cd "$CURRENT_LINK"
if [[ ! -f "$APP_ENV_FILE" ]]; then
  echo "[release] missing APP_ENV_FILE: $APP_ENV_FILE" >&2
  exit 1
fi

APP_ENV_FILE="$APP_ENV_FILE" docker compose -f ops/docker/compose.cn.singlehost.yml up -d

READY_URL="${READY_URL:-http://127.0.0.1:8787/readyz}"
for i in {1..30}; do
  if curl -fsS "$READY_URL" >/dev/null; then
    echo "[release] readyz passed"
    exit 0
  fi
  sleep 2
done

echo "[release] readyz failed after deploy" >&2
exit 1

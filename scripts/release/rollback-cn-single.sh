#!/usr/bin/env bash
set -euo pipefail

DEPLOY_ROOT="${DEPLOY_ROOT:-/srv/sanctuary}"
CURRENT_LINK="$DEPLOY_ROOT/current"
APP_ENV_FILE="${APP_ENV_FILE:-$DEPLOY_ROOT/env/cn.prod.app.env}"

mapfile -t RELEASES < <(ls -1 "$DEPLOY_ROOT/releases" | sort -r)
if [[ ${#RELEASES[@]} -lt 2 ]]; then
  echo "[rollback] not enough releases to rollback" >&2
  exit 1
fi

TARGET="$DEPLOY_ROOT/releases/${RELEASES[1]}"
ln -sfn "$TARGET" "$CURRENT_LINK"

cd "$CURRENT_LINK"
APP_ENV_FILE="$APP_ENV_FILE" docker compose -f ops/docker/compose.cn.singlehost.yml up -d

echo "[rollback] switched to ${RELEASES[1]}"

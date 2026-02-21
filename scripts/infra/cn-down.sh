#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
COMPOSE_FILE="$ROOT_DIR/ops/docker/compose.cn.local.yml"
INFRA_ENV_FILE="${INFRA_ENV_FILE:-$ROOT_DIR/ops/env/cn.local.infra.env}"
if [[ ! -f "$INFRA_ENV_FILE" ]]; then
  INFRA_ENV_FILE="$ROOT_DIR/ops/env/cn.local.infra.env.example"
fi

if ! docker info >/dev/null 2>&1; then
  echo "[infra] Docker daemon is not running. Nothing to stop." >&2
  exit 0
fi

EXTRA_ARGS=()
if [[ "${PRUNE_VOLUMES:-false}" == "true" ]]; then
  EXTRA_ARGS+=(--volumes --remove-orphans)
fi

docker compose -f "$COMPOSE_FILE" --env-file "$INFRA_ENV_FILE" down "${EXTRA_ARGS[@]}"

echo "[infra] CN local stack is down"

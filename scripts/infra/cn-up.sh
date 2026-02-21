#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
COMPOSE_FILE="$ROOT_DIR/ops/docker/compose.cn.local.yml"
INFRA_ENV_FILE="${INFRA_ENV_FILE:-$ROOT_DIR/ops/env/cn.local.infra.env}"
INFRA_IMAGE_MIRRORS="${INFRA_IMAGE_MIRRORS:-docker.m.daocloud.io,mirror.ccs.tencentyun.com,hub-mirror.c.163.com}"
INFRA_SKIP_PULL_IF_EXISTS="${INFRA_SKIP_PULL_IF_EXISTS:-true}"

if [[ ! -f "$INFRA_ENV_FILE" ]]; then
  INFRA_ENV_FILE="$ROOT_DIR/ops/env/cn.local.infra.env.example"
  echo "[infra] INFRA_ENV_FILE not found, fallback to example: $INFRA_ENV_FILE"
fi

compose() {
  docker compose -f "$COMPOSE_FILE" --env-file "$INFRA_ENV_FILE" "$@"
}

if ! docker info >/dev/null 2>&1; then
  echo "[infra] Docker daemon is not running. Please start Docker Desktop first." >&2
  exit 1
fi

with_library_namespace() {
  local image="$1"
  if [[ "$image" == */* ]]; then
    echo "$image"
    return 0
  fi
  echo "library/$image"
}

pull_image_with_fallback() {
  local image="$1"
  local normalized
  normalized="$(with_library_namespace "$image")"

  if [[ "$INFRA_SKIP_PULL_IF_EXISTS" == "true" ]] && docker image inspect "$image" >/dev/null 2>&1; then
    echo "[infra] image already exists: $image"
    return 0
  fi

  echo "[infra] pulling image: $image"
  if docker pull "$image"; then
    return 0
  fi

  IFS=',' read -r -a mirrors <<< "$INFRA_IMAGE_MIRRORS"
  for mirror in "${mirrors[@]}"; do
    local trimmed="${mirror#"${mirror%%[![:space:]]*}"}"
    trimmed="${trimmed%"${trimmed##*[![:space:]]}"}"
    [[ -z "$trimmed" ]] && continue
    local mirror_image="${trimmed}/${normalized}"
    echo "[infra] fallback pull: $mirror_image"
    if docker pull "$mirror_image"; then
      docker tag "$mirror_image" "$image"
      echo "[infra] fallback success: $mirror_image -> $image"
      return 0
    fi
  done

  echo "[infra] failed to pull image from primary and all mirrors: $image" >&2
  return 1
}

wait_healthy() {
  local name="$1"
  local retries="${2:-40}"
  local i=0
  while [[ $i -lt $retries ]]; do
    local status
    status=$(docker inspect --format='{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$name" 2>/dev/null || true)
    if [[ "$status" == "healthy" || "$status" == "running" ]]; then
      echo "[infra] $name is $status"
      return 0
    fi
    i=$((i + 1))
    sleep 2
  done
  echo "[infra] $name did not become healthy in time" >&2
  return 1
}

cd "$ROOT_DIR"
pull_image_with_fallback "postgres:16-alpine"
pull_image_with_fallback "redis:7-alpine"
pull_image_with_fallback "minio/minio:latest"
pull_image_with_fallback "minio/mc:latest"

compose up -d
wait_healthy sanctuary_cn_postgres
wait_healthy sanctuary_cn_redis
wait_healthy sanctuary_cn_minio

echo "[infra] CN local stack is up"

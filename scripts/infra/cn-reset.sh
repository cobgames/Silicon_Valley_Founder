#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
PRUNE_VOLUMES=true "$ROOT_DIR/scripts/infra/cn-down.sh"
"$ROOT_DIR/scripts/infra/cn-up.sh"

echo "[infra] CN local stack reset complete"

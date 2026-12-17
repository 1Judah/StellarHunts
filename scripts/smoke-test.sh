#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v docker >/dev/null 2>&1; then
  echo "Error: Docker is required to run the full-stack smoke test." >&2
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "Error: Docker Compose v2 is required to run the full-stack smoke test." >&2
  exit 1
fi

if ! command -v curl >/dev/null 2>&1; then
  echo "Error: curl is required to run the full-stack smoke test." >&2
  exit 1
fi

echo "Building and starting the full stack; waiting for Compose health checks..."
docker compose up --build --detach --wait --wait-timeout 180

echo "Checking API readiness..."
curl --fail --silent --show-error --output /dev/null \
  --retry 5 --retry-connrefused --retry-delay 2 --max-time 10 \
  http://localhost:3001/api/health/ready

echo "Checking frontend..."
curl --fail --silent --show-error --output /dev/null \
  --retry 5 --retry-connrefused --retry-delay 2 --max-time 10 \
  http://localhost:3000/

echo "Full-stack smoke test passed. Services are still running."

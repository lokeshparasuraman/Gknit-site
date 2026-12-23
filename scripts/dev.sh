#!/usr/bin/env bash
# ==============================================================================
# GKNIT — Single Linux Dev Launcher (Build Shared + Update DB + Run API & Web)
# ==============================================================================
# Usage:
#   bash scripts/dev.sh          # build shared, generate & migrate DB, run API + Web
#   bash scripts/dev.sh --seed   # same, plus run db:seed
# ==============================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [[ ! -f ".env" ]]; then
  echo "Error: .env not found in $ROOT_DIR" >&2
  exit 1
fi

echo "==> [1/5] Loading root .env"
while IFS= read -r line || [[ -n "$line" ]]; do
  line="${line%$'\r'}"
  [[ -z "$line" || "$line" =~ ^[[:space:]]*# ]] && continue
  [[ "$line" != *=* ]] && continue
  key="${line%%=*}"
  val="${line#*=}"
  key="${key//[[:space:]]/}"
  if [[ "$val" =~ ^\".*\"$ ]] || [[ "$val" =~ ^\'.*\'$ ]]; then
    val="${val:1:${#val}-2}"
  fi
  export "$key=$val"
done < .env

echo "==> [2/5] Building @gknit/shared"
npm --workspace @gknit/shared run build

echo "==> [3/5] Generating Prisma client"
npm run db:generate

echo "==> [4/5] Applying database migrations"
npm run db:migrate:deploy

if [[ "${1:-}" == "--seed" ]]; then
  echo "==> Running database seed (--seed)"
  npm run db:seed
fi

echo "==> [5/5] Starting API (port ${API_PORT:-4100}) & Web (port ${WEB_PORT:-3100})"
echo "Press Ctrl+C to stop both services."
exec node scripts/dev.mjs

#!/usr/bin/env bash
# ==============================================================================
# GKNIT — Single-File Linux Production Deploy Script (www.gknit.co.in)
# ==============================================================================
# Usage:
#   bash scripts/deploy.sh               # install deps, migrate DB, build if missing, start/restart PM2
#   bash scripts/deploy.sh --force-build # force a fresh rebuild even if build files exist
#   bash scripts/deploy.sh --seed        # also seed initial data on a brand-new empty DB
# ==============================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

PUBLIC_DOMAIN="https://www.gknit.co.in"
RUN_SEED="false"
FORCE_BUILD="false"
for arg in "$@"; do
  case "$arg" in
    --seed) RUN_SEED="true" ;;
    --force-build) FORCE_BUILD="true" ;;
  esac
done

if [[ ! -f ".env" ]]; then
  echo "Error: .env not found in $ROOT_DIR" >&2
  echo "Create .env first (see README.md) with DATABASE_URL, JWT_SECRET, COOKIE_SECRET, and REVALIDATE_SECRET." >&2
  exit 1
fi

echo "==> [1/7] Loading root .env safely"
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

API_PORT="${API_PORT:-4001}"
WEB_PORT="${WEB_PORT:-3001}"
export NODE_ENV="production"
export API_PORT
export WEB_PORT
export NEXT_PUBLIC_SITE_URL="${NEXT_PUBLIC_SITE_URL:-$PUBLIC_DOMAIN}"
export NEXT_PUBLIC_API_URL="${NEXT_PUBLIC_API_URL:-$PUBLIC_DOMAIN}"
export PUBLIC_API_URL="${PUBLIC_API_URL:-$PUBLIC_DOMAIN}"
export INTERNAL_API_URL="${INTERNAL_API_URL:-http://127.0.0.1:${API_PORT}}"
export CORS_ORIGIN="${CORS_ORIGIN:-https://www.gknit.co.in,https://gknit.co.in}"
export COOKIE_SECURE="${COOKIE_SECURE:-true}"

echo "    Domain : $PUBLIC_DOMAIN"
echo "    API    : http://127.0.0.1:${API_PORT}"
echo "    Web    : http://127.0.0.1:${WEB_PORT}"

echo "==> [2/7] Installing dependencies"
if [[ -f "package-lock.json" ]]; then
  npm ci || npm install
else
  npm install
fi

echo "==> [3/7] Building @gknit/shared & generating Prisma Client"
npm --workspace @gknit/shared run build
npm run db:generate

echo "==> [4/7] Applying PostgreSQL migrations (if pending)"
npm run db:migrate:deploy

if [[ "$RUN_SEED" == "true" ]]; then
  echo "==> Running initial database seed (--seed)"
  npm run db:seed
fi

echo "==> [5/7] Checking build outputs (API + Web)"
if [[ "$FORCE_BUILD" == "true" ]]; then
  echo "    --force-build set — clearing old build/cache folders"
  rm -rf apps/web/.next apps/api/dist packages/shared/dist
  npm run build
elif [[ ! -f "packages/shared/dist/index.js" ]] \
  || [[ ! -f "apps/api/dist/server.js" ]] \
  || [[ ! -f "apps/web/.next/BUILD_ID" ]]; then
  echo "    Build files missing — running npm run build"
  npm run build
else
  echo "    Build files already exist — skipping rebuild (pass --force-build to clean & rebuild)"
fi

echo "==> [6/7] Starting or restarting API & Web via PM2"
if command -v pm2 >/dev/null 2>&1; then
  PM2_BIN="pm2"
else
  echo "    pm2 not found globally; using npx pm2"
  PM2_BIN="npx --yes pm2"
fi

if $PM2_BIN describe gknit-api >/dev/null 2>&1 || $PM2_BIN describe gknit-web >/dev/null 2>&1; then
  $PM2_BIN restart ecosystem.config.cjs --update-env
else
  $PM2_BIN start ecosystem.config.cjs
fi

$PM2_BIN save >/dev/null 2>&1 || true

echo "==> [7/7] Verifying local health endpoints"
sleep 3
if command -v curl >/dev/null 2>&1; then
  echo "    API health:"
  curl -sf "http://127.0.0.1:${API_PORT}/api/v1/health" && echo "" || echo "    [warn] API did not respond yet — check: $PM2_BIN logs gknit-api"
  echo "    Web status:"
  WEB_CODE="$(curl -s -o /dev/null -w "%{http_code}" "http://127.0.0.1:${WEB_PORT}/" || true)"
  echo "    HTTP ${WEB_CODE}"
fi

echo ""
echo "=================================================================="
echo " Deploy complete!"
echo " Backend : http://127.0.0.1:${API_PORT}"
echo " Frontend: http://127.0.0.1:${WEB_PORT}"
echo " Public  : ${PUBLIC_DOMAIN} (via Nginx/Apache reverse proxy -> 127.0.0.1:${WEB_PORT})"
echo " Logs    : pm2 logs gknit-api | pm2 logs gknit-web"
echo " Status  : pm2 status"
echo "=================================================================="

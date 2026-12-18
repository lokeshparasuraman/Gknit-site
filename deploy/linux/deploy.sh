#!/usr/bin/env bash
# ==============================================================================
# GKNIT — Ubuntu / Linux Production Deployment Script
# ==============================================================================
# Usage:
#   First-time deploy (with initial DB seed):
#     RUN_SEED=true ./deploy/linux/deploy.sh
#
#   Subsequent code updates:
#     git pull && ./deploy/linux/deploy.sh
#
# What this script does:
#   1. Loads and validates required secrets from the repository root .env file.
#   2. Removes any accidentally uploaded Windows node_modules/build artifacts.
#   3. Installs Linux dependencies via pnpm with frozen lockfile.
#   4. Generates the Linux Prisma client and applies pending SQL migrations.
#   5. Builds all 4 monorepo packages (shared, database, api, web).
#   6. Starts or reloads both PM2 processes (gknit-api + gknit-web) and checks health.
# ==============================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

# 1. Verify root .env exists and load all variables into the shell
if [ ! -f ".env" ]; then
  echo "ERROR: .env file not found in $ROOT_DIR"
  echo "Create .env first with DATABASE_URL, JWT_SECRET, COOKIE_SECRET, and your domain."
  exit 1
fi

echo "==> [1/6] Loading root .env"
set -a
# shellcheck disable=SC1091
source ".env"
set +a

# 2. Enforce production-grade secret requirements before building
if [ -z "${DATABASE_URL:-}" ] || [ "${#JWT_SECRET}" -lt 64 ] || [ "${#COOKIE_SECRET}" -lt 64 ]; then
  echo "ERROR: DATABASE_URL, JWT_SECRET (>=64 chars), and COOKIE_SECRET (>=64 chars) must be set in .env."
  echo "Generate strong secrets with: openssl rand -hex 64"
  exit 1
fi
if [ "$JWT_SECRET" = "$COOKIE_SECRET" ]; then
  echo "ERROR: JWT_SECRET and COOKIE_SECRET must be distinct values."
  exit 1
fi

# 3. Clean Windows-compiled native binaries if the folder was copied from a Windows PC
if [ -d "node_modules" ] && find node_modules -maxdepth 4 \( -name "*.exe" -o -name "*win32*" \) -print -quit 2>/dev/null | grep -q .; then
  echo "==> Detected Windows node_modules; removing for clean Linux install..."
  rm -rf node_modules apps/*/node_modules packages/*/node_modules apps/web/.next apps/*/dist packages/*/dist
fi

# 4. Install Linux dependencies
echo "==> [2/6] Installing Linux dependencies"
pnpm install --frozen-lockfile

# 5. Generate Prisma Client for Linux & run pending database migrations
echo "==> [3/6] Generating Prisma client & applying migrations"
pnpm db:generate
pnpm db:migrate:deploy

if [ "${RUN_SEED:-false}" = "true" ]; then
  echo "==> Seeding initial database records (RUN_SEED=true)"
  pnpm db:seed
fi

# 6. Build all workspace packages in dependency order
echo "==> [4/6] Building all packages (@gknit/shared, @gknit/database, @gknit/api, @gknit/web)"
pnpm build

# 7. Start or reload PM2 processes using ecosystem.config.cjs
echo "==> [5/6] Starting / reloading PM2 processes"
if pm2 describe gknit-api >/dev/null 2>&1; then
  pm2 restart ecosystem.config.cjs --update-env
else
  pm2 start ecosystem.config.cjs
fi

pm2 save
pm2 status

# 8. Verify backend health endpoint responds cleanly
echo "==> [6/6] Checking API health"
sleep 2
curl -fsS "http://127.0.0.1:${API_PORT:-4000}/api/v1/health" && echo ""
echo "GKNIT Ubuntu deployment complete!"

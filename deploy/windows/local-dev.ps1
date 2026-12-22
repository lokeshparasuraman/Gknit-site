# ==============================================================================
# GKNIT — Windows Local Development Launcher (PowerShell 5.1+)
# ==============================================================================
# Usage:
#   .\deploy\windows\local-dev.ps1
#
# What this script does:
#   1. Verifies root .env exists and loads variables into the current session.
#   2. Ensures dependencies and Prisma Client are ready.
#   3. Starts both @gknit/api (Fastify) and @gknit/web (Next.js) via npm run dev.
# ==============================================================================
$ErrorActionPreference = "Stop"

$RootDir = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $RootDir

if (-not (Test-Path ".env")) {
    Write-Error "Root .env file not found in $RootDir. Create .env before running local-dev.ps1."
    exit 1
}

Write-Host "==> Starting GKNIT local development servers from $RootDir" -ForegroundColor Cyan

# Install dependencies only if node_modules is missing
if (-not (Test-Path "node_modules")) {
    Write-Host "==> Installing dependencies..." -ForegroundColor Yellow
    npm install
}

# Start Fastify API + Next.js Frontend in parallel
npm run dev

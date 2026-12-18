# ==============================================================================
# GKNIT — Windows Production Build & Launch Script (PowerShell 5.1+)
# ==============================================================================
# Usage:
#   .\deploy\windows\deploy-prod.ps1
#   .\deploy\windows\deploy-prod.ps1 -RunSeed
#
# What this script does:
#   1. Validates root .env and required production secrets.
#   2. Installs dependencies, generates Prisma Client, and applies SQL migrations.
#   3. Builds all 4 packages (shared, database, api, web).
#   4. Starts or reloads PM2 (if installed) or prints manual start commands.
# ==============================================================================
param(
    [switch]$RunSeed
)

$ErrorActionPreference = "Stop"

$RootDir = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $RootDir

if (-not (Test-Path ".env")) {
    Write-Error "Root .env file not found in $RootDir."
    exit 1
}

# Load root .env variables into this PowerShell process
Write-Host "==> [1/5] Loading root .env" -ForegroundColor Cyan
Get-Content ".env" | ForEach-Object {
    $line = $_.Trim()
    if (-not $line -or $line.StartsWith("#")) { return }
    $parts = $line -split "=", 2
    if ($parts.Count -eq 2) {
        $key = $parts[0].Trim()
        $val = $parts[1].Trim().Trim('"').Trim("'")
        [System.Environment]::SetEnvironmentVariable($key, $val, "Process")
    }
}

# Validate strong secrets before building
if (-not $env:DATABASE_URL -or $env:JWT_SECRET.Length -lt 64 -or $env:COOKIE_SECRET.Length -lt 64) {
    Write-Error "DATABASE_URL, JWT_SECRET (>=64 chars), and COOKIE_SECRET (>=64 chars) must be set in .env."
    exit 1
}
if ($env:JWT_SECRET -eq $env:COOKIE_SECRET) {
    Write-Error "JWT_SECRET and COOKIE_SECRET must be distinct values."
    exit 1
}

Write-Host "==> [2/5] Installing dependencies" -ForegroundColor Cyan
pnpm install --frozen-lockfile

Write-Host "==> [3/5] Generating Prisma client & applying migrations" -ForegroundColor Cyan
pnpm db:generate
pnpm db:migrate:deploy

if ($RunSeed) {
    Write-Host "==> Seeding initial database records (-RunSeed)" -ForegroundColor Yellow
    pnpm db:seed
}

Write-Host "==> [4/5] Building all packages" -ForegroundColor Cyan
pnpm build

Write-Host "==> [5/5] Starting production services" -ForegroundColor Cyan
if (Get-Command pm2 -ErrorAction SilentlyContinue) {
    pm2 describe gknit-api *> $null
    if ($LASTEXITCODE -eq 0) {
        pm2 restart ecosystem.config.cjs --update-env
    } else {
        pm2 start ecosystem.config.cjs
    }
    pm2 save
    pm2 status
} else {
    Write-Host "PM2 not found globally. Run these in two terminals:" -ForegroundColor Yellow
    Write-Host "  pnpm start:api"
    Write-Host "  pnpm start:web"
}

Write-Host "GKNIT Windows production build complete!" -ForegroundColor Green

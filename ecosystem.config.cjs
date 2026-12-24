/**
 * ============================================================================
 * GKNIT — PM2 Process Manager Configuration (Linux & Windows)
 * ============================================================================
 * Automatically reads the repository root `.env` file and launches both:
 *   1. `gknit-api` — Fastify 5 REST API backend (reads API_PORT from .env, e.g. 4001)
 *   2. `gknit-web` — Next.js 15 App Router frontend (reads WEB_PORT/PORT from .env, default 3001)
 *
 * Commands:
 *   npm run pm2:start    -> First launch
 *   npm run pm2:restart  -> Reload after .env or code changes
 *   npm run pm2:stop     -> Stop both processes
 * ============================================================================
 */
const fs = require('node:fs');
const path = require('node:path');

/** Parses KEY=VALUE pairs from root `.env` without requiring external deps. */
function loadRootEnv() {
  const envPath = path.resolve(__dirname, '.env');
  const vars = { NODE_ENV: 'production' };
  if (!fs.existsSync(envPath)) return vars;

  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key) vars[key] = val;
  }
  // PM2 always runs production builds; ignore NODE_ENV=development in .env
  vars.NODE_ENV = 'production';
  return vars;
}

const env = loadRootEnv();

// Derive web port cleanly from WEB_PORT, PORT, or NEXT_PUBLIC_SITE_URL (default 3001)
function resolveWebPort() {
  if (env.WEB_PORT) return String(env.WEB_PORT).trim();
  if (env.PORT) return String(env.PORT).trim();
  if (env.NEXT_PUBLIC_SITE_URL) {
    try {
      const parsed = new URL(env.NEXT_PUBLIC_SITE_URL);
      if (parsed.port) return parsed.port;
    } catch {
      // ignore invalid URL
    }
  }
  return '3001';
}

// Works with both pnpm hoisted (root node_modules) and isolated (apps/web/node_modules)
const webNextBinIsolated = path.resolve(__dirname, 'apps/web/node_modules/next/dist/bin/next');
const webNextBinHoisted = path.resolve(__dirname, 'node_modules/next/dist/bin/next');
const nextBinScript = fs.existsSync(webNextBinIsolated) ? webNextBinIsolated : webNextBinHoisted;
const webPort = resolveWebPort();

module.exports = {
  apps: [
    {
      name: 'gknit-api',
      cwd: path.resolve(__dirname, 'apps/api'),
      script: 'dist/server.js',
      interpreter: 'node',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '512M',
      env,
    },
    {
      name: 'gknit-web',
      cwd: path.resolve(__dirname, 'apps/web'),
      script: nextBinScript,
      interpreter: 'node',
      args: `start -H 127.0.0.1 -p ${webPort}`,
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '768M',
      env,
    },
  ],
};

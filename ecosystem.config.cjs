/**
 * ============================================================================
 * GKNIT — PM2 Process Manager Configuration (Linux & Windows)
 * ============================================================================
 * Automatically reads the repository root `.env` file and launches both:
 *   1. `gknit-api` — Fastify 5 REST API backend (default port 4000)
 *   2. `gknit-web` — Next.js 15 App Router frontend + /admin portal (port 3000)
 *
 * Commands:
 *   pnpm pm2:start    -> First launch
 *   pnpm pm2:restart  -> Reload after .env or code changes
 *   pnpm pm2:stop     -> Stop both processes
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
  return vars;
}

const env = loadRootEnv();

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
      script: 'node_modules/.bin/next',
      args: 'start -H 127.0.0.1 -p 3000',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '768M',
      env,
    },
  ],
};

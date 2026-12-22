import fs from 'node:fs';
import path from 'node:path';
import type { NextConfig } from 'next';

// Load monorepo root .env so Next.js always picks up API_PORT / INTERNAL_API_URL / NEXT_PUBLIC_*
function loadRootEnv(): void {
  const envPath = path.resolve(process.cwd(), '../../.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

loadRootEnv();

function resolveInternalApiTarget(): string {
  const explicit = (process.env.INTERNAL_API_URL || '').trim();
  if (explicit) {
    return explicit.replace('http://localhost:', 'http://127.0.0.1:').replace(/\/$/, '');
  }
  const apiPort = (process.env.API_PORT || '4000').trim();
  return `http://127.0.0.1:${apiPort}`;
}

const nextConfig: NextConfig = {
  devIndicators: false,
  allowedDevOrigins: ['localhost', '127.0.0.1', '10.10.10.137', '*.local'],
  distDir: process.env.NEXT_DIST_DIR || '.next',
  transpilePackages: ['@gknit/shared'],
  experimental: {
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
  output: process.env.NEXT_OUTPUT_STANDALONE === 'true' ? 'standalone' : undefined,
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'http', hostname: '127.0.0.1' },
      { protocol: 'https', hostname: 'gknit.co.in' },
      { protocol: 'https', hostname: '*.gknit.co.in' },
      { protocol: 'https', hostname: '*.vercel.app' },
    ],
  },
  async rewrites() {
    const apiTarget = resolveInternalApiTarget();

    return [
      {
        source: '/api/v1/:path*',
        destination: `${apiTarget}/api/v1/:path*`,
      },
      {
        source: '/uploads/:path*',
        destination: `${apiTarget}/uploads/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=2592000, stale-while-revalidate=86400',
          },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;

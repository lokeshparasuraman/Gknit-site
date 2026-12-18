import crypto from 'node:crypto';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const PROCESS_BOOT_ID = crypto.randomBytes(6).toString('hex');

function getWebBuildId(): string {
  return (
    process.env.VERCEL_DEPLOYMENT_ID ||
    process.env.RAILWAY_DEPLOYMENT_ID ||
    process.env.RENDER_GIT_COMMIT ||
    process.env.NEXT_PUBLIC_BUILD_ID ||
    PROCESS_BOOT_ID
  );
}

function getInternalApiBase(): string {
  const raw =
    process.env.INTERNAL_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://127.0.0.1:4000';
  return raw.trim().replace('http://localhost:', 'http://127.0.0.1:').replace(/\/$/, '');
}

export async function GET() {
  const webBuildId = getWebBuildId();
  let contentVersion = '0';
  let apiBootId = '0';

  const apiBase = getInternalApiBase();
  const skipLocalInCloud =
    (process.env.VERCEL === '1' || process.env.CI === 'true') &&
    (apiBase.includes('127.0.0.1') || apiBase.includes('localhost'));

  if (!skipLocalInCloud) {
    try {
      const res = await fetch(`${apiBase}/api/v1/public/version`, {
        cache: 'no-store',
        signal: AbortSignal.timeout(2500),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          contentVersion?: string;
          apiBootId?: string;
        };
        if (typeof data.contentVersion === 'string') contentVersion = data.contentVersion;
        if (typeof data.apiBootId === 'string') apiBootId = data.apiBootId;
      }
    } catch {
      // Keep fallback values when API is temporarily restarting or offline
    }
  }

  return NextResponse.json(
    {
      webBuildId,
      contentVersion,
      apiBootId,
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    }
  );
}

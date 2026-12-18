import dotenv from 'dotenv';
import path from 'node:path';

// Load local apps/api/.env first, then fallback to monorepo root .env
dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

export interface AppConfig {
  nodeEnv: string;
  host: string;
  port: number;
  corsOrigins: string[];
  jwtSecret: string;
  cookieSecret: string;
  cookieSecure: boolean;
  sessionTtlSeconds: number;
  uploadDir: string;
  maxUploadSizeBytes: number;
  publicApiUrl: string;
}

const WEAK_SECRET_PATTERNS = [
  'replace-with',
  'change-me',
  'changeme',
  'do-not-use',
  'dev-secret',
  'example',
  'secret-key',
];

function requireStrongSecret(name: string, minLength = 32): string {
  const value = (process.env[name] || '').trim();
  if (value.length < minLength) {
    throw new Error(
      `${name} must be set in .env with at least ${minLength} cryptographically random characters.`
    );
  }
  const lower = value.toLowerCase();
  if (WEAK_SECRET_PATTERNS.some((p) => lower.includes(p))) {
    throw new Error(
      `${name} appears to use a placeholder or weak value. Generate a strong secret with: openssl rand -hex 64`
    );
  }
  return value;
}

export function loadConfig(): AppConfig {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const isProd = nodeEnv === 'production';

  if (!(process.env.DATABASE_URL || '').trim()) {
    throw new Error('DATABASE_URL must be configured in .env.');
  }

  const jwtSecret = requireStrongSecret('JWT_SECRET', isProd ? 64 : 32);
  const cookieSecret = requireStrongSecret('COOKIE_SECRET', isProd ? 64 : 32);

  if (jwtSecret === cookieSecret) {
    throw new Error('JWT_SECRET and COOKIE_SECRET must be distinct values.');
  }

  const corsOriginRaw = process.env.CORS_ORIGIN || 'http://localhost:3000';
  const corsOrigins = corsOriginRaw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  const maxMb = Number(process.env.MAX_UPLOAD_SIZE_MB || '10');

  return {
    nodeEnv,
    host: process.env.API_HOST || '0.0.0.0',
    port: Number(process.env.API_PORT || '4000'),
    corsOrigins,
    jwtSecret,
    cookieSecret,
    cookieSecure: process.env.COOKIE_SECURE === 'true' || isProd,
    sessionTtlSeconds: Number(process.env.SESSION_TTL_SECONDS || '604800'),
    uploadDir: path.resolve(process.env.UPLOAD_DIR || './uploads'),
    maxUploadSizeBytes: Math.max(1, maxMb) * 1024 * 1024,
    publicApiUrl: (process.env.PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, ''),
  };
}

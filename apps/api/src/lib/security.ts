import crypto from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import { SignJWT, jwtVerify } from 'jose';

export const SESSION_COOKIE_NAME = 'gknit_session';
export const CSRF_COOKIE_NAME = 'gknit_csrf';

// @node-rs/argon2 Algorithm.Argon2id === 2 (avoids ambient const enum under isolatedModules)
const ARGON2_OPTIONS = {
  algorithm: 2,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
};

export async function hashPassword(plainPassword: string): Promise<string> {
  return hash(plainPassword, ARGON2_OPTIONS);
}

export async function verifyPassword(passwordHash: string, plainPassword: string): Promise<boolean> {
  try {
    return await verify(passwordHash, plainPassword);
  } catch {
    return false;
  }
}

export interface SessionPayload {
  sub: string;
  email: string;
  roleCode: string;
}

export async function signSessionToken(
  payload: SessionPayload,
  secret: string,
  ttlSeconds: number
): Promise<string> {
  const key = new TextEncoder().encode(secret);
  return new SignJWT({ email: payload.email, roleCode: payload.roleCode })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${ttlSeconds}s`)
    .setIssuer('gknit-api')
    .setAudience('gknit-admin')
    .sign(key);
}

export async function verifySessionToken(
  token: string,
  secret: string
): Promise<SessionPayload | null> {
  try {
    const key = new TextEncoder().encode(secret);
    const { payload } = await jwtVerify(token, key, {
      issuer: 'gknit-api',
      audience: 'gknit-admin',
    });
    if (!payload.sub || typeof payload.email !== 'string' || typeof payload.roleCode !== 'string') {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      roleCode: payload.roleCode,
    };
  } catch {
    return null;
  }
}

export function generateCsrfToken(): string {
  return crypto.randomBytes(24).toString('hex');
}

export function generateLeadReferenceCode(): string {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `GKN-${ym}-${randomPart}`;
}

export function generateCareerReferenceCode(): string {
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `GKN-CAR-${randomPart}`;
}

export const ALLOWED_UPLOAD_MIME_TYPES = new Map<string, string>([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/svg+xml', '.svg'],
  ['application/pdf', '.pdf'],
]);

export const ALLOWED_RESUME_EXTENSIONS = new Set(['.pdf', '.doc', '.docx']);

export const RESUME_MIME_BY_EXTENSION: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

/**
 * Validates resume file type using both extension/MIME and magic bytes so mobile
 * browsers that report `application/octet-stream` (e.g. iCloud/Google Drive) still work safely.
 */
export function detectSafeResumeType(
  filename: string,
  mimeType: string,
  buffer: Buffer
): { ext: '.pdf' | '.doc' | '.docx'; mimeType: string } | null {
  if (buffer.length < 4) return null;

  const isPdfMagic =
    buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46; // %PDF
  const isZipMagic =
    buffer[0] === 0x50 && buffer[1] === 0x4b && (buffer[2] === 0x03 || buffer[2] === 0x05 || buffer[2] === 0x07); // PK (docx)
  const isOleMagic =
    buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0; // OLE2 (doc)

  const lowerName = (filename || '').toLowerCase();
  const lowerMime = (mimeType || '').toLowerCase();

  if (isPdfMagic && (lowerName.endsWith('.pdf') || lowerMime === 'application/pdf' || lowerMime === 'application/octet-stream' || lowerMime === '')) {
    return { ext: '.pdf', mimeType: RESUME_MIME_BY_EXTENSION['.pdf'] };
  }
  if (
    isZipMagic &&
    (lowerName.endsWith('.docx') ||
      lowerMime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      lowerMime === 'application/octet-stream' ||
      lowerMime === '')
  ) {
    return { ext: '.docx', mimeType: RESUME_MIME_BY_EXTENSION['.docx'] };
  }
  if (
    isOleMagic &&
    (lowerName.endsWith('.doc') ||
      lowerMime === 'application/msword' ||
      lowerMime === 'application/octet-stream' ||
      lowerMime === '')
  ) {
    return { ext: '.doc', mimeType: RESUME_MIME_BY_EXTENSION['.doc'] };
  }

  return null;
}

export function sanitizeFolderName(input?: string): string {
  const clean = (input || 'general').toLowerCase().replace(/[^a-z0-9-_]/g, '');
  return clean.slice(0, 40) || 'general';
}

export function safeText(input: string | null | undefined): string {
  if (!input) return '';
  return input.replace(/[<>]/g, '');
}

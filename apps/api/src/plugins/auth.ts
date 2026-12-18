import type { FastifyReply, FastifyRequest } from 'fastify';
import type { PrismaClient } from '@gknit/database';
import type { PermissionCode } from '@gknit/shared';
import type { AppConfig } from '../config/env.js';
import {
  CSRF_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from '../lib/security.js';

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  roleId: string;
  roleCode: string;
  roleName: string;
  permissions: string[];
}

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: AuthenticatedUser;
  }
}

const AUTH_CACHE_TTL_MS = 60_000;
const authUserCache = new Map<string, { user: AuthenticatedUser; expiresAt: number }>();

export function primeAuthUserCache(user: AuthenticatedUser): void {
  authUserCache.set(user.id, {
    user,
    expiresAt: Date.now() + AUTH_CACHE_TTL_MS,
  });
}

export function invalidateAuthUserCache(userId?: string): void {
  if (userId) {
    authUserCache.delete(userId);
  } else {
    authUserCache.clear();
  }
}

export function createAuthGuards(prisma: PrismaClient, config: AppConfig) {
  async function authenticate(request: FastifyRequest, reply: FastifyReply) {
    const token = request.cookies?.[SESSION_COOKIE_NAME];
    if (!token) {
      return reply.code(401).send({ error: 'Unauthorized', message: 'Authentication required.' });
    }

    const payload = await verifySessionToken(token, config.jwtSecret);
    if (!payload) {
      return reply.code(401).send({ error: 'Unauthorized', message: 'Session is invalid or expired.' });
    }

    // Fast in-memory cache avoids a 3-table remote DB join on every admin request
    const cached = authUserCache.get(payload.sub);
    let authUser: AuthenticatedUser | null =
      cached && cached.expiresAt > Date.now() ? cached.user : null;

    if (!authUser) {
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        include: {
          role: {
            include: {
              rolePermissions: {
                include: { permission: true },
              },
            },
          },
        },
      });

      if (!user || !user.isActive) {
        authUserCache.delete(payload.sub);
        return reply.code(401).send({ error: 'Unauthorized', message: 'Account is inactive or unavailable.' });
      }

      authUser = {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        roleId: user.roleId,
        roleCode: user.role.code,
        roleName: user.role.name,
        permissions: user.role.rolePermissions.map((rp) => rp.permission.code),
      };

      authUserCache.set(payload.sub, {
        user: authUser,
        expiresAt: Date.now() + AUTH_CACHE_TTL_MS,
      });
    }

    // Double-submit CSRF protection on state-changing admin requests
    const method = request.method.toUpperCase();
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      const csrfCookie = request.cookies?.[CSRF_COOKIE_NAME];
      const csrfHeader = request.headers['x-csrf-token'];
      if (csrfCookie && typeof csrfHeader === 'string' && csrfHeader !== csrfCookie) {
        return reply.code(403).send({ error: 'Forbidden', message: 'Invalid CSRF token.' });
      }
      const origin = request.headers.origin;
      if (origin && !config.corsOrigins.includes(origin) && config.nodeEnv === 'production') {
        return reply.code(403).send({ error: 'Forbidden', message: 'Origin not allowed.' });
      }
    }

    request.authUser = authUser;
  }

  function requirePermission(permission: PermissionCode) {
    return async function checkPermission(request: FastifyRequest, reply: FastifyReply) {
      await authenticate(request, reply);
      if (reply.sent) return;

      const user = request.authUser;
      if (!user) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      if (user.roleCode === 'super_admin' || user.permissions.includes(permission)) {
        return;
      }

      return reply.code(403).send({
        error: 'Forbidden',
        message: `Missing required permission: ${permission}`,
      });
    };
  }

  return { authenticate, requirePermission };
}

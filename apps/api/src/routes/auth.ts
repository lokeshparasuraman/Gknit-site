import type { FastifyInstance } from 'fastify';
import type { PrismaClient } from '@gknit/database';
import { changePasswordSchema, loginSchema } from '@gknit/shared';
import type { AppConfig } from '../config/env.js';
import {
  CSRF_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  generateCsrfToken,
  hashPassword,
  signSessionToken,
  verifyPassword,
} from '../lib/security.js';
import { recordAuditLog } from '../lib/audit.js';
import { primeAuthUserCache, invalidateAuthUserCache, type createAuthGuards } from '../plugins/auth.js';

export async function registerAuthRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
  config: AppConfig,
  guards: ReturnType<typeof createAuthGuards>
) {
  app.post(
    '/api/v1/auth/login',
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '15 minutes',
        },
      },
      schema: {
        tags: ['Authentication'],
        summary: 'Authenticate admin user and issue HttpOnly session cookie',
      },
    },
    async (request, reply) => {
      const parsed = loginSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'ValidationError',
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const email = parsed.data.email.toLowerCase();
      const user = await prisma.user.findUnique({
        where: { email },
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
        return reply.code(401).send({ error: 'InvalidCredentials', message: 'Invalid email or password.' });
      }

      const valid = await verifyPassword(user.passwordHash, parsed.data.password);
      if (!valid) {
        await recordAuditLog(prisma, {
          actorUserId: user.id,
          action: 'auth.login_failed',
          entityType: 'user',
          entityId: user.id,
          request,
        });
        return reply.code(401).send({ error: 'InvalidCredentials', message: 'Invalid email or password.' });
      }

      const token = await signSessionToken(
        { sub: user.id, email: user.email, roleCode: user.role.code },
        config.jwtSecret,
        config.sessionTtlSeconds
      );
      const csrfToken = generateCsrfToken();

      const authUserPayload = {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        roleId: user.roleId,
        roleCode: user.role.code,
        roleName: user.role.name,
        permissions: user.role.rolePermissions.map((rp) => rp.permission.code),
      };

      // Prime server auth cache immediately so the follow-up /auth/me & admin calls skip DB join
      primeAuthUserCache(authUserPayload);

      // Update lastLoginAt and audit log asynchronously so login responds without extra DB round trips
      void prisma.user
        .update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        })
        .catch(() => {});

      void recordAuditLog(prisma, {
        actorUserId: user.id,
        action: 'auth.login',
        entityType: 'user',
        entityId: user.id,
        request,
      }).catch(() => {});

      reply.setCookie(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        secure: config.cookieSecure,
        sameSite: 'lax',
        path: '/',
        maxAge: config.sessionTtlSeconds,
      });

      reply.setCookie(CSRF_COOKIE_NAME, csrfToken, {
        httpOnly: false,
        secure: config.cookieSecure,
        sameSite: 'lax',
        path: '/',
        maxAge: config.sessionTtlSeconds,
      });

      return {
        user: {
          id: authUserPayload.id,
          email: authUserPayload.email,
          fullName: authUserPayload.fullName,
          roleCode: authUserPayload.roleCode,
          roleName: authUserPayload.roleName,
          permissions: authUserPayload.permissions,
        },
        csrfToken,
      };
    }
  );

  app.post(
    '/api/v1/auth/logout',
    {
      schema: {
        tags: ['Authentication'],
        summary: 'Clear session cookie',
      },
    },
    async (_request, reply) => {
      invalidateAuthUserCache();
      reply.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
      reply.clearCookie(CSRF_COOKIE_NAME, { path: '/' });
      return { success: true };
    }
  );

  app.get(
    '/api/v1/auth/me',
    {
      preHandler: [guards.authenticate],
      schema: {
        tags: ['Authentication'],
        summary: 'Get currently authenticated admin user profile and permissions',
      },
    },
    async (request) => {
      return {
        user: request.authUser,
        csrfToken: request.cookies?.[CSRF_COOKIE_NAME] || null,
      };
    }
  );

  app.post(
    '/api/v1/auth/change-password',
    {
      preHandler: [guards.authenticate],
      schema: {
        tags: ['Authentication'],
        summary: 'Change current user password',
      },
    },
    async (request, reply) => {
      const parsed = changePasswordSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }

      const user = await prisma.user.findUnique({ where: { id: request.authUser!.id } });
      if (!user) {
        return reply.code(404).send({ error: 'NotFound' });
      }

      const ok = await verifyPassword(user.passwordHash, parsed.data.currentPassword);
      if (!ok) {
        return reply.code(400).send({ error: 'InvalidPassword', message: 'Current password is incorrect.' });
      }

      const newHash = await hashPassword(parsed.data.newPassword);
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash },
      });

      await recordAuditLog(prisma, {
        actorUserId: user.id,
        action: 'auth.change_password',
        entityType: 'user',
        entityId: user.id,
        request,
      });

      return { success: true };
    }
  );
}

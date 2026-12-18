import type { FastifyInstance } from 'fastify';
import type { PrismaClient } from '@gknit/database';
import {
  createUserSchema,
  updateRolePermissionsSchema,
  updateUserSchema,
  uuidSchema,
} from '@gknit/shared';
import type { createAuthGuards } from '../plugins/auth.js';
import { hashPassword } from '../lib/security.js';
import { recordAuditLog } from '../lib/audit.js';

export async function registerAdminUserRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
  guards: ReturnType<typeof createAuthGuards>
) {
  app.get(
    '/api/v1/admin/users',
    {
      preHandler: [guards.requirePermission('users:read')],
      schema: { tags: ['Admin - Users'], summary: 'List users and their roles' },
    },
    async () => {
      const users = await prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          fullName: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
          role: { select: { id: true, code: true, name: true } },
        },
      });
      return { users };
    }
  );

  app.post(
    '/api/v1/admin/users',
    {
      preHandler: [guards.requirePermission('users:write')],
      schema: { tags: ['Admin - Users'], summary: 'Create a new admin or staff user' },
    },
    async (request, reply) => {
      const parsed = createUserSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }
      const email = parsed.data.email.toLowerCase();
      const exists = await prisma.user.findUnique({ where: { email } });
      if (exists) {
        return reply.code(409).send({ error: 'Conflict', message: 'A user with this email already exists.' });
      }

      const passwordHash = await hashPassword(parsed.data.password);
      const user = await prisma.user.create({
        data: {
          email,
          fullName: parsed.data.fullName,
          passwordHash,
          roleId: parsed.data.roleId,
          isActive: parsed.data.isActive,
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          isActive: true,
          createdAt: true,
          role: { select: { id: true, code: true, name: true } },
        },
      });

      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'user.created',
        entityType: 'user',
        entityId: user.id,
        newValues: { email: user.email, roleId: parsed.data.roleId },
        request,
      });

      return reply.code(201).send({ user });
    }
  );

  app.patch<{ Params: { id: string } }>(
    '/api/v1/admin/users/:id',
    {
      preHandler: [guards.requirePermission('users:write')],
      schema: { tags: ['Admin - Users'], summary: 'Update user details, role, or status' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) return reply.code(400).send({ error: 'InvalidId' });
      const parsed = updateUserSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }

      const existing = await prisma.user.findUnique({ where: { id: request.params.id } });
      if (!existing) return reply.code(404).send({ error: 'NotFound' });

      const updateData: { fullName?: string; roleId?: string; isActive?: boolean; passwordHash?: string } = {};
      if (parsed.data.fullName !== undefined) updateData.fullName = parsed.data.fullName;
      if (parsed.data.roleId !== undefined) updateData.roleId = parsed.data.roleId;
      if (parsed.data.isActive !== undefined) updateData.isActive = parsed.data.isActive;
      if (parsed.data.password) updateData.passwordHash = await hashPassword(parsed.data.password);

      const user = await prisma.user.update({
        where: { id: existing.id },
        data: updateData,
        select: {
          id: true,
          email: true,
          fullName: true,
          isActive: true,
          role: { select: { id: true, code: true, name: true } },
        },
      });

      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'user.updated',
        entityType: 'user',
        entityId: user.id,
        oldValues: { roleId: existing.roleId, isActive: existing.isActive },
        newValues: { roleId: parsed.data.roleId, isActive: parsed.data.isActive },
        request,
      });

      return { user };
    }
  );

  app.get(
    '/api/v1/admin/roles',
    {
      preHandler: [guards.requirePermission('users:read')],
      schema: { tags: ['Admin - Users'], summary: 'List roles with attached permissions and all available permissions' },
    },
    async () => {
      const [roles, permissions] = await Promise.all([
        prisma.role.findMany({
          orderBy: { name: 'asc' },
          include: {
            rolePermissions: { include: { permission: true } },
            _count: { select: { users: true } },
          },
        }),
        prisma.permission.findMany({ orderBy: [{ module: 'asc' }, { code: 'asc' }] }),
      ]);
      return { roles, permissions };
    }
  );

  app.put<{ Params: { id: string } }>(
    '/api/v1/admin/roles/:id/permissions',
    {
      preHandler: [guards.requirePermission('roles:write')],
      schema: { tags: ['Admin - Users'], summary: 'Update permission assignments for a role' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) return reply.code(400).send({ error: 'InvalidId' });
      const parsed = updateRolePermissionsSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }
      const role = await prisma.role.findUnique({ where: { id: request.params.id } });
      if (!role) return reply.code(404).send({ error: 'NotFound' });
      if (role.code === 'super_admin') {
        return reply.code(400).send({ error: 'ProtectedRole', message: 'Super Admin permissions cannot be restricted.' });
      }

      await prisma.$transaction(async (tx) => {
        await tx.rolePermission.deleteMany({ where: { roleId: role.id } });
        if (parsed.data.permissionIds.length > 0) {
          await tx.rolePermission.createMany({
            data: parsed.data.permissionIds.map((permissionId) => ({
              roleId: role.id,
              permissionId,
            })),
          });
        }
      });

      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'role.permissions_updated',
        entityType: 'role',
        entityId: role.id,
        newValues: { permissionCount: parsed.data.permissionIds.length },
        request,
      });

      return { success: true };
    }
  );
}

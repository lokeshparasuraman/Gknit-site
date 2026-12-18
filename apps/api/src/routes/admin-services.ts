import type { FastifyInstance } from 'fastify';
import type { PrismaClient } from '@gknit/database';
import { serviceCategorySchema, serviceSchema, uuidSchema } from '@gknit/shared';
import type { createAuthGuards } from '../plugins/auth.js';
import { recordAuditLog } from '../lib/audit.js';

export async function registerAdminServiceRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
  guards: ReturnType<typeof createAuthGuards>
) {
  app.get(
    '/api/v1/admin/service-categories',
    {
      preHandler: [guards.requirePermission('services:read')],
      schema: { tags: ['Admin - Services'], summary: 'List all service categories with services' },
    },
    async () => {
      const categories = await prisma.serviceCategory.findMany({
        orderBy: { displayOrder: 'asc' },
        include: {
          services: { orderBy: { displayOrder: 'asc' } },
        },
      });
      return { categories };
    }
  );

  app.post(
    '/api/v1/admin/service-categories',
    {
      preHandler: [guards.requirePermission('services:write')],
      schema: { tags: ['Admin - Services'], summary: 'Create a service category' },
    },
    async (request, reply) => {
      const parsed = serviceCategorySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }
      const category = await prisma.serviceCategory.create({ data: parsed.data });
      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'service_category.created',
        entityType: 'service_category',
        entityId: category.id,
        newValues: parsed.data,
        request,
      });
      return reply.code(201).send({ category });
    }
  );

  app.patch<{ Params: { id: string } }>(
    '/api/v1/admin/service-categories/:id',
    {
      preHandler: [guards.requirePermission('services:write')],
      schema: { tags: ['Admin - Services'], summary: 'Update a service category' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) return reply.code(400).send({ error: 'InvalidId' });
      const parsed = serviceCategorySchema.partial().safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }
      const existing = await prisma.serviceCategory.findUnique({ where: { id: request.params.id } });
      if (!existing) return reply.code(404).send({ error: 'NotFound' });

      const category = await prisma.serviceCategory.update({
        where: { id: existing.id },
        data: parsed.data,
      });
      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'service_category.updated',
        entityType: 'service_category',
        entityId: category.id,
        oldValues: { name: existing.name, headline: existing.headline },
        newValues: parsed.data,
        request,
      });
      return { category };
    }
  );

  app.delete<{ Params: { id: string } }>(
    '/api/v1/admin/service-categories/:id',
    {
      preHandler: [guards.requirePermission('services:write')],
      schema: { tags: ['Admin - Services'], summary: 'Delete or deactivate a service category' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) return reply.code(400).send({ error: 'InvalidId' });
      const existing = await prisma.serviceCategory.findUnique({
        where: { id: request.params.id },
        include: { services: { select: { id: true } } },
      });
      if (!existing) return reply.code(404).send({ error: 'NotFound' });

      const serviceIds = existing.services.map((s) => s.id);

      await prisma.$transaction([
        ...(serviceIds.length
          ? [prisma.leadService.deleteMany({ where: { serviceId: { in: serviceIds } } })]
          : []),
        prisma.caseStudy.updateMany({
          where: { serviceCategoryId: existing.id },
          data: { serviceCategoryId: null },
        }),
        prisma.service.deleteMany({ where: { categoryId: existing.id } }),
        prisma.serviceCategory.delete({ where: { id: existing.id } }),
      ]);
      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'service_category.deleted',
        entityType: 'service_category',
        entityId: existing.id,
        oldValues: { name: existing.name, slug: existing.slug },
        request,
      });
      return { success: true };
    }
  );

  app.post(
    '/api/v1/admin/services',
    {
      preHandler: [guards.requirePermission('services:write')],
      schema: { tags: ['Admin - Services'], summary: 'Create a service item' },
    },
    async (request, reply) => {
      const parsed = serviceSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }
      const service = await prisma.service.create({ data: parsed.data });
      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'service.created',
        entityType: 'service',
        entityId: service.id,
        newValues: { slug: service.slug, name: service.name },
        request,
      });
      return reply.code(201).send({ service });
    }
  );

  app.patch<{ Params: { id: string } }>(
    '/api/v1/admin/services/:id',
    {
      preHandler: [guards.requirePermission('services:write')],
      schema: { tags: ['Admin - Services'], summary: 'Update a service item' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) return reply.code(400).send({ error: 'InvalidId' });
      const parsed = serviceSchema.partial().safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }
      const existing = await prisma.service.findUnique({ where: { id: request.params.id } });
      if (!existing) return reply.code(404).send({ error: 'NotFound' });

      const service = await prisma.service.update({
        where: { id: existing.id },
        data: parsed.data,
      });
      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'service.updated',
        entityType: 'service',
        entityId: service.id,
        oldValues: { name: existing.name, isActive: existing.isActive },
        newValues: parsed.data,
        request,
      });
      return { service };
    }
  );

  app.delete<{ Params: { id: string } }>(
    '/api/v1/admin/services/:id',
    {
      preHandler: [guards.requirePermission('services:write')],
      schema: { tags: ['Admin - Services'], summary: 'Delete or deactivate a service item' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) return reply.code(400).send({ error: 'InvalidId' });
      const existing = await prisma.service.findUnique({ where: { id: request.params.id } });
      if (!existing) return reply.code(404).send({ error: 'NotFound' });

      await prisma.$transaction([
        prisma.leadService.deleteMany({ where: { serviceId: existing.id } }),
        prisma.service.delete({ where: { id: existing.id } }),
      ]);
      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'service.deleted',
        entityType: 'service',
        entityId: existing.id,
        oldValues: { name: existing.name, slug: existing.slug },
        request,
      });
      return { success: true };
    }
  );
}

import type { FastifyInstance } from 'fastify';
import type { Prisma, PrismaClient } from '@gknit/database';
import {
  assignLeadSchema,
  createLeadActivitySchema,
  leadFilterSchema,
  updateLeadSchema,
  uuidSchema,
} from '@gknit/shared';
import type { createAuthGuards } from '../plugins/auth.js';
import { recordAuditLog } from '../lib/audit.js';
import { safeText } from '../lib/security.js';

export async function registerAdminLeadRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
  guards: ReturnType<typeof createAuthGuards>
) {
  // Metadata for lead management UI (statuses, budgets, team members)
  app.get(
    '/api/v1/admin/leads/meta',
    {
      preHandler: [guards.requirePermission('leads:read')],
      schema: { tags: ['Admin - Leads'], summary: 'Fetch lead statuses, budget ranges, and assignable team members' },
    },
    async () => {
      const [statuses, budgetRanges, assignees, services] = await Promise.all([
        prisma.leadStatus.findMany({ orderBy: { displayOrder: 'asc' } }),
        prisma.budgetRange.findMany({ orderBy: { displayOrder: 'asc' } }),
        prisma.user.findMany({
          where: { isActive: true },
          select: { id: true, fullName: true, email: true, role: { select: { name: true, code: true } } },
          orderBy: { fullName: 'asc' },
        }),
        prisma.service.findMany({
          where: { isActive: true },
          select: { id: true, name: true, category: { select: { name: true } } },
          orderBy: { displayOrder: 'asc' },
        }),
      ]);
      return { statuses, budgetRanges, assignees, services };
    }
  );

  // List leads with pagination, filtering & search
  app.get(
    '/api/v1/admin/leads',
    {
      preHandler: [guards.requirePermission('leads:read')],
      schema: { tags: ['Admin - Leads'], summary: 'List leads with search, filters, and pagination' },
    },
    async (request, reply) => {
      const parsed = leadFilterSchema.safeParse(request.query);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }

      const { page, limit, search, statusId, assignedToId, priority, serviceId, source, excludeSource, sortOrder } = parsed.data;
      const where: Prisma.LeadWhereInput = {};

      if (statusId) where.statusId = statusId;
      if (assignedToId) where.assignedToId = assignedToId;
      if (priority) where.priority = priority;
      if (serviceId) where.services = { some: { serviceId } };
      if (source) where.source = source;
      else if (excludeSource) where.source = { not: excludeSource };
      if (search) {
        where.OR = [
          { referenceCode: { contains: search, mode: 'insensitive' } },
          { fullName: { contains: search, mode: 'insensitive' } },
          { companyName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } },
        ];
      }

      const [total, items] = await Promise.all([
        prisma.lead.count({ where }),
        prisma.lead.findMany({
          where,
          orderBy: { createdAt: sortOrder },
          skip: (page - 1) * limit,
          take: limit,
          include: {
            status: true,
            budgetRange: true,
            assignedTo: { select: { id: true, fullName: true, email: true } },
            services: { include: { service: { select: { id: true, name: true, slug: true } } } },
            _count: { select: { activities: true } },
          },
        }),
      ]);

      return {
        items,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      };
    }
  );

  // Get lead detail with full activity history
  app.get<{ Params: { id: string } }>(
    '/api/v1/admin/leads/:id',
    {
      preHandler: [guards.requirePermission('leads:read')],
      schema: { tags: ['Admin - Leads'], summary: 'Get full lead details and inquiry activity history' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) {
        return reply.code(400).send({ error: 'InvalidId' });
      }
      const lead = await prisma.lead.findUnique({
        where: { id: request.params.id },
        include: {
          status: true,
          budgetRange: true,
          assignedTo: { select: { id: true, fullName: true, email: true } },
          services: {
            include: {
              service: {
                select: { id: true, name: true, slug: true, category: { select: { name: true, slug: true } } },
              },
            },
          },
          activities: {
            orderBy: { createdAt: 'desc' },
            include: { actorUser: { select: { id: true, fullName: true, email: true } } },
          },
        },
      });

      if (!lead) {
        return reply.code(404).send({ error: 'NotFound', message: 'Lead not found.' });
      }
      return { lead };
    }
  );

  // Update lead status, priority, notes, services
  app.patch<{ Params: { id: string } }>(
    '/api/v1/admin/leads/:id',
    {
      preHandler: [guards.requirePermission('leads:write')],
      schema: { tags: ['Admin - Leads'], summary: 'Update lead status, priority, notes, or services' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) {
        return reply.code(400).send({ error: 'InvalidId' });
      }
      const parsed = updateLeadSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }

      const existing = await prisma.lead.findUnique({
        where: { id: request.params.id },
        include: { status: true },
      });
      if (!existing) {
        return reply.code(404).send({ error: 'NotFound' });
      }

      const data = parsed.data;

      const updated = await prisma.$transaction(async (tx) => {
        const lead = await tx.lead.update({
          where: { id: existing.id },
          data: {
            statusId: data.statusId ?? existing.statusId,
            assignedToId: data.assignedToId !== undefined ? data.assignedToId : existing.assignedToId,
            priority: data.priority ?? existing.priority,
            notes: data.notes !== undefined ? (data.notes ? safeText(data.notes) : null) : existing.notes,
            budgetRangeId: data.budgetRangeId !== undefined ? data.budgetRangeId : existing.budgetRangeId,
          },
          include: {
            status: true,
            budgetRange: true,
            assignedTo: { select: { id: true, fullName: true, email: true } },
            services: { include: { service: { select: { id: true, name: true } } } },
          },
        });

        if (data.serviceIds) {
          await tx.leadService.deleteMany({ where: { leadId: existing.id } });
          await tx.leadService.createMany({
            data: data.serviceIds.map((serviceId) => ({ leadId: existing.id, serviceId })),
          });
        }

        if (data.statusId && data.statusId !== existing.statusId) {
          await tx.leadActivity.create({
            data: {
              leadId: existing.id,
              actorUserId: request.authUser!.id,
              activityType: 'status_change',
              summary: `Status changed from ${existing.status.label} to ${lead.status.label}`,
              metadata: { fromStatusId: existing.statusId, toStatusId: lead.statusId },
            },
          });
        }

        return lead;
      });

      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'lead.updated',
        entityType: 'lead',
        entityId: existing.id,
        oldValues: { statusId: existing.statusId, priority: existing.priority, assignedToId: existing.assignedToId },
        newValues: data,
        request,
      });

      return { lead: updated };
    }
  );

  // Assign lead to a team member
  app.post<{ Params: { id: string } }>(
    '/api/v1/admin/leads/:id/assign',
    {
      preHandler: [guards.requirePermission('leads:assign')],
      schema: { tags: ['Admin - Leads'], summary: 'Assign lead to a team member' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) {
        return reply.code(400).send({ error: 'InvalidId' });
      }
      const parsed = assignLeadSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }

      const existing = await prisma.lead.findUnique({ where: { id: request.params.id } });
      if (!existing) return reply.code(404).send({ error: 'NotFound' });

      let assigneeName = 'Unassigned';
      if (parsed.data.assignedToId) {
        const assignee = await prisma.user.findUnique({ where: { id: parsed.data.assignedToId } });
        if (!assignee) return reply.code(400).send({ error: 'InvalidAssignee' });
        assigneeName = assignee.fullName;
      }

      const updated = await prisma.$transaction(async (tx) => {
        const lead = await tx.lead.update({
          where: { id: existing.id },
          data: { assignedToId: parsed.data.assignedToId },
          include: { assignedTo: { select: { id: true, fullName: true, email: true } }, status: true },
        });

        await tx.leadActivity.create({
          data: {
            leadId: existing.id,
            actorUserId: request.authUser!.id,
            activityType: 'assignment',
            summary: `Lead assigned to ${assigneeName}`,
            details: parsed.data.note ? safeText(parsed.data.note) : null,
          },
        });

        return lead;
      });

      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'lead.assigned',
        entityType: 'lead',
        entityId: existing.id,
        oldValues: { assignedToId: existing.assignedToId },
        newValues: { assignedToId: parsed.data.assignedToId },
        request,
      });

      return { lead: updated };
    }
  );

  // Add lead activity note / call / whatsapp log
  app.post<{ Params: { id: string } }>(
    '/api/v1/admin/leads/:id/activities',
    {
      preHandler: [guards.requirePermission('leads:write')],
      schema: { tags: ['Admin - Leads'], summary: 'Record a lead activity entry' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) {
        return reply.code(400).send({ error: 'InvalidId' });
      }
      const parsed = createLeadActivitySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }

      const lead = await prisma.lead.findUnique({ where: { id: request.params.id } });
      if (!lead) return reply.code(404).send({ error: 'NotFound' });

      const activity = await prisma.leadActivity.create({
        data: {
          leadId: lead.id,
          actorUserId: request.authUser!.id,
          activityType: parsed.data.activityType,
          summary: safeText(parsed.data.summary),
          details: parsed.data.details ? safeText(parsed.data.details) : null,
        },
        include: { actorUser: { select: { id: true, fullName: true, email: true } } },
      });

      return reply.code(201).send({ activity });
    }
  );

  // Delete lead
  app.delete<{ Params: { id: string } }>(
    '/api/v1/admin/leads/:id',
    {
      preHandler: [guards.requirePermission('leads:delete')],
      schema: { tags: ['Admin - Leads'], summary: 'Delete a lead record' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) {
        return reply.code(400).send({ error: 'InvalidId' });
      }
      const existing = await prisma.lead.findUnique({ where: { id: request.params.id } });
      if (!existing) return reply.code(404).send({ error: 'NotFound' });

      await prisma.lead.delete({ where: { id: existing.id } });

      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'lead.deleted',
        entityType: 'lead',
        entityId: existing.id,
        oldValues: { referenceCode: existing.referenceCode, email: existing.email },
        request,
      });

      return { success: true };
    }
  );
}

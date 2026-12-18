import type { FastifyInstance } from 'fastify';
import type { PrismaClient } from '@gknit/database';
import { paginationQuerySchema } from '@gknit/shared';
import type { createAuthGuards } from '../plugins/auth.js';

const OVERVIEW_CACHE_TTL_MS = 15_000;
let overviewCache: { payload: unknown; expiresAt: number } | null = null;

export function invalidateOverviewCache(): void {
  overviewCache = null;
}

export async function registerAdminAnalyticsRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
  guards: ReturnType<typeof createAuthGuards>
) {
  app.get(
    '/api/v1/admin/analytics/overview',
    {
      preHandler: [guards.requirePermission('analytics:read')],
      schema: { tags: ['Admin - Analytics'], summary: 'Get real-time operational analytics from PostgreSQL' },
    },
    async () => {
      if (overviewCache && overviewCache.expiresAt > Date.now()) {
        return overviewCache.payload;
      }

      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      const [
        summaryRows,
        statuses,
        leadCountsByStatus,
        recentLeads,
        serviceInterests,
      ] = await Promise.all([
        prisma.$queryRaw<
          Array<{
            totalLeads: number;
            leadsLast30Days: number;
            leadsLast7Days: number;
            totalServices: number;
            totalCategories: number;
            totalSubscribers: number;
            totalPages: number;
            totalMedia: number;
          }>
        >`
          SELECT
            (SELECT count(*)::int FROM leads) AS "totalLeads",
            (SELECT count(*)::int FROM leads WHERE created_at >= ${thirtyDaysAgo}) AS "leadsLast30Days",
            (SELECT count(*)::int FROM leads WHERE created_at >= ${sevenDaysAgo}) AS "leadsLast7Days",
            (SELECT count(*)::int FROM services WHERE is_active = true) AS "totalServices",
            (SELECT count(*)::int FROM service_categories WHERE is_active = true) AS "totalCategories",
            (SELECT count(*)::int FROM newsletter_subscribers WHERE status = 'subscribed') AS "totalSubscribers",
            (SELECT count(*)::int FROM pages) AS "totalPages",
            (SELECT count(*)::int FROM media_assets) AS "totalMedia"
        `,
        prisma.leadStatus.findMany({ orderBy: { displayOrder: 'asc' } }),
        prisma.lead.groupBy({ by: ['statusId'], _count: { _all: true } }),
        prisma.lead.findMany({
          orderBy: { createdAt: 'desc' },
          take: 6,
          include: {
            status: true,
            services: { include: { service: { select: { name: true } } } },
          },
        }),
        prisma.leadService.groupBy({
          by: ['serviceId'],
          _count: { _all: true },
          orderBy: { _count: { serviceId: 'desc' } },
          take: 8,
        }),
      ]);

      const counts = summaryRows[0] ?? {
        totalLeads: 0,
        leadsLast30Days: 0,
        leadsLast7Days: 0,
        totalServices: 0,
        totalCategories: 0,
        totalSubscribers: 0,
        totalPages: 0,
        totalMedia: 0,
      };
      const {
        totalLeads,
        leadsLast30Days,
        leadsLast7Days,
        totalServices,
        totalCategories,
        totalSubscribers,
        totalPages,
        totalMedia,
      } = counts;

      const countMap = new Map(leadCountsByStatus.map((row) => [row.statusId, row._count._all]));
      const leadsByStatus = statuses.map((s) => ({
        id: s.id,
        code: s.code,
        label: s.label,
        colorHex: s.colorHex,
        count: countMap.get(s.id) ?? 0,
      }));

      const topServiceIds = serviceInterests.map((s) => s.serviceId);
      const topServicesMeta = topServiceIds.length
        ? await prisma.service.findMany({
            where: { id: { in: topServiceIds } },
            select: { id: true, name: true },
          })
        : [];
      const serviceNameMap = new Map(topServicesMeta.map((s) => [s.id, s.name]));
      const topRequestedServices = serviceInterests.map((row) => ({
        serviceId: row.serviceId,
        serviceName: serviceNameMap.get(row.serviceId) ?? 'Service',
        count: row._count._all,
      }));

      const payload = {
        summary: {
          totalLeads,
          leadsLast30Days,
          leadsLast7Days,
          totalServices,
          totalCategories,
          totalSubscribers,
          totalPages,
          totalMedia,
        },
        leadsByStatus,
        topRequestedServices,
        recentLeads,
      };
      overviewCache = { payload, expiresAt: Date.now() + OVERVIEW_CACHE_TTL_MS };
      return payload;
    }
  );

  app.get(
    '/api/v1/admin/audit-logs',
    {
      preHandler: [guards.requirePermission('audit_logs:read')],
      schema: { tags: ['Admin - Security'], summary: 'List paginated security and administrative audit logs' },
    },
    async (request, reply) => {
      const parsed = paginationQuerySchema.safeParse(request.query);
      if (!parsed.success) return reply.code(400).send({ error: 'ValidationError' });
      const { page, limit, search } = parsed.data;

      const where = search
        ? {
            OR: [
              { action: { contains: search, mode: 'insensitive' as const } },
              { entityType: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {};

      const [total, items] = await Promise.all([
        prisma.auditLog.count({ where }),
        prisma.auditLog.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
          include: {
            actorUser: { select: { id: true, fullName: true, email: true } },
          },
        }),
      ]);

      return {
        items,
        pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      };
    }
  );
}

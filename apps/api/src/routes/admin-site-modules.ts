import type { FastifyInstance } from 'fastify';
import { Prisma, type PrismaClient } from '@gknit/database';
import { z } from 'zod';
import type { createAuthGuards } from '../plugins/auth.js';
import { recordAuditLog } from '../lib/audit.js';

export const SITE_MODULES_PAGE_SLUG = '__site_modules__';

const careerRoleSchema = z.object({
  id: z.string().trim().min(1).max(80),
  slug: z.string().trim().min(1).max(120),
  title: z.string().trim().min(2).max(160),
  department: z.string().trim().min(2).max(80),
  location: z.string().trim().min(2).max(120),
  workMode: z.string().trim().min(2).max(80),
  experience: z.string().trim().min(2).max(80),
  employmentType: z.string().trim().min(2).max(60).default('Full-time'),
  summary: z.string().trim().min(4).max(1000),
  responsibilities: z.array(z.string().trim().min(1).max(400)).default([]),
  requirements: z.array(z.string().trim().min(1).max(400)).default([]),
  skills: z.array(z.string().trim().min(1).max(80)).default([]),
});

const industrySolutionSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(500),
  serviceHref: z.string().trim().min(1).max(200),
});

const industryOutcomeSchema = z.object({
  label: z.string().trim().min(1).max(120),
  detail: z.string().trim().min(1).max(400),
});

const enterpriseIndustrySchema = z.object({
  slug: z.string().trim().min(1).max(120),
  name: z.string().trim().min(2).max(160),
  shortName: z.string().trim().min(2).max(80),
  eyebrow: z.string().trim().min(2).max(120),
  headline: z.string().trim().min(4).max(240),
  summary: z.string().trim().min(4).max(1000),
  overview: z.string().trim().min(4).max(2000),
  imageUrl: z.string().trim().min(1).max(500),
  accentColor: z.string().trim().min(3).max(40).default('#2f78c4'),
  challenges: z.array(z.string().trim().min(1).max(400)).default([]),
  solutions: z.array(industrySolutionSchema).default([]),
  outcomes: z.array(industryOutcomeSchema).default([]),
  recommendedServiceSlug: z.string().trim().min(1).max(120).default('digital-growth'),
});

const updateCareersSchema = z.object({
  items: z.array(careerRoleSchema).max(100),
});

const updateIndustriesSchema = z.object({
  items: z.array(enterpriseIndustrySchema).max(50),
});

async function ensureSiteModulesPage(prisma: PrismaClient) {
  return prisma.page.upsert({
    where: { slug: SITE_MODULES_PAGE_SLUG },
    update: {},
    create: {
      slug: SITE_MODULES_PAGE_SLUG,
      title: 'Site Modules Configuration',
      subtitle: 'Managed Careers and Industries data',
      status: 'PUBLISHED',
      seoTitle: 'Site Modules Configuration',
    },
  });
}

export async function readSiteModules(prisma: PrismaClient) {
  const page = await prisma.page.findUnique({
    where: { slug: SITE_MODULES_PAGE_SLUG },
    include: { sections: true },
  });

  const careersSection = page?.sections.find((s) => s.sectionKey === 'careers_roles');
  const industriesSection = page?.sections.find((s) => s.sectionKey === 'industries');

  const careersMeta = careersSection?.metadata as { items?: unknown[] } | null | undefined;
  const industriesMeta = industriesSection?.metadata as { items?: unknown[] } | null | undefined;

  return {
    careersRoles: Array.isArray(careersMeta?.items) ? careersMeta.items : null,
    industries: Array.isArray(industriesMeta?.items) ? industriesMeta.items : null,
  };
}

export async function registerAdminSiteModuleRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
  guards: ReturnType<typeof createAuthGuards>
) {
  app.get(
    '/api/v1/admin/site-modules',
    {
      preHandler: [guards.requirePermission('pages:read')],
      schema: {
        tags: ['Admin Site Modules'],
        summary: 'Read editable Careers roles and Industries stored in PostgreSQL',
      },
    },
    async () => {
      return readSiteModules(prisma);
    }
  );

  app.put(
    '/api/v1/admin/site-modules/careers',
    {
      preHandler: [guards.requirePermission('pages:write')],
      schema: {
        tags: ['Admin Site Modules'],
        summary: 'Save full list of Careers open roles to PostgreSQL',
      },
    },
    async (request, reply) => {
      const parsed = updateCareersSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'ValidationError',
          message: 'Please check all career role fields and try again.',
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const page = await ensureSiteModulesPage(prisma);
      const metadata = { items: parsed.data.items } as unknown as Prisma.InputJsonValue;

      await prisma.pageSection.upsert({
        where: {
          pageId_sectionKey: {
            pageId: page.id,
            sectionKey: 'careers_roles',
          },
        },
        update: {
          title: 'Careers Open Roles',
          metadata,
          isVisible: true,
        },
        create: {
          pageId: page.id,
          sectionKey: 'careers_roles',
          title: 'Careers Open Roles',
          metadata,
          displayOrder: 1,
          isVisible: true,
        },
      });

      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'site_modules.careers_update',
        entityType: 'page_section',
        entityId: page.id,
        newValues: { count: parsed.data.items.length },
        request,
      });

      return { items: parsed.data.items };
    }
  );

  app.put(
    '/api/v1/admin/site-modules/industries',
    {
      preHandler: [guards.requirePermission('pages:write')],
      schema: {
        tags: ['Admin Site Modules'],
        summary: 'Save full list of Industries to PostgreSQL',
      },
    },
    async (request, reply) => {
      const parsed = updateIndustriesSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'ValidationError',
          message: 'Please check all industry fields and try again.',
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const page = await ensureSiteModulesPage(prisma);
      const metadata = { items: parsed.data.items } as unknown as Prisma.InputJsonValue;

      await prisma.pageSection.upsert({
        where: {
          pageId_sectionKey: {
            pageId: page.id,
            sectionKey: 'industries',
          },
        },
        update: {
          title: 'Enterprise Industries',
          metadata,
          isVisible: true,
        },
        create: {
          pageId: page.id,
          sectionKey: 'industries',
          title: 'Enterprise Industries',
          metadata,
          displayOrder: 2,
          isVisible: true,
        },
      });

      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'site_modules.industries_update',
        entityType: 'page_section',
        entityId: page.id,
        newValues: { count: parsed.data.items.length },
        request,
      });

      return { items: parsed.data.items };
    }
  );
}

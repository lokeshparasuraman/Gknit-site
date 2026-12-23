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

const insightSectionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  heading: z.string().trim().min(1).max(240),
  paragraphs: z.array(z.string().trim().min(1).max(4000)).default([]),
});

const insightArticleSchema = z.object({
  slug: z.string().trim().min(1).max(160),
  title: z.string().trim().min(2).max(240),
  subtitle: z.string().trim().max(500).default(''),
  category: z.string().trim().min(2).max(80),
  type: z.string().trim().min(2).max(80),
  publishedDate: z.string().trim().min(2).max(80),
  readTime: z.string().trim().min(2).max(40).default('5 min read'),
  author: z.string().trim().min(2).max(120).default('GKNIT Team'),
  authorRole: z.string().trim().max(120).default('Engineering & Growth Practice'),
  imageUrl: z.string().trim().min(1).max(500),
  featured: z.boolean().optional(),
  summary: z.string().trim().min(4).max(1000),
  keyTakeaways: z.array(z.string().trim().min(1).max(500)).default([]),
  sections: z.array(insightSectionSchema).default([]),
  relatedServiceSlug: z.string().trim().min(1).max(120).default('digital-growth'),
});

const newsroomItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  slug: z.string().trim().min(1).max(160),
  category: z.string().trim().min(2).max(80),
  date: z.string().trim().min(2).max(80),
  title: z.string().trim().min(2).max(240),
  summary: z.string().trim().min(4).max(1200),
  locationOrFormat: z.string().trim().min(2).max(160),
  imageUrl: z.string().trim().min(1).max(500),
  ctaLabel: z.string().trim().min(1).max(80).default('Learn More'),
  ctaHref: z.string().trim().min(1).max(300).default('/contact'),
});

const heroSlideSchema = z.object({
  id: z.string().trim().min(1).max(80),
  eyebrow: z.string().trim().max(180).default(''),
  title: z.string().trim().min(2).max(240),
  subtitle: z.string().trim().max(600).default(''),
  primaryCta: z.string().trim().min(1).max(80).default('Learn More'),
  primaryHref: z.string().trim().min(1).max(300).default('/solutions'),
  secondaryCta: z.string().trim().max(80).default(''),
  secondaryHref: z.string().trim().max(300).default('/contact'),
  imageUrl: z.string().trim().min(1).max(500),
  tag: z.string().trim().min(1).max(60),
});

const homeSectionSchema = z.object({
  key: z.enum([
    'featured_strip',
    'industries_explorer',
    'capabilities',
    'experience_lab',
    'readiness_assessment',
    'case_studies',
    'insights_hub',
    'careers_news',
    'final_cta',
  ]),
  label: z.string().trim().min(1).max(120),
  description: z.string().trim().max(300).default(''),
  enabled: z.boolean(),
});

const updateHomeSectionsSchema = z.object({
  items: z.array(homeSectionSchema).max(20),
});

const navMenuItemSchema = z.object({
  id: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(60),
  href: z.string().trim().min(1).max(200),
  enabled: z.boolean().default(true),
});

const updateNavMenusSchema = z.object({
  items: z.array(navMenuItemSchema).max(16),
});

const updateHeroSlidesSchema = z.object({
  items: z.array(heroSlideSchema).min(1).max(12),
});

const updateCareersSchema = z.object({
  items: z.array(careerRoleSchema).max(100),
});

const updateIndustriesSchema = z.object({
  items: z.array(enterpriseIndustrySchema).max(50),
});

const updateInsightsSchema = z.object({
  items: z.array(insightArticleSchema).max(100),
});

const updateNewsroomSchema = z.object({
  items: z.array(newsroomItemSchema).max(100),
});

let cachedSiteModulesPageId: string | null = null;

async function ensureSiteModulesPage(prisma: PrismaClient): Promise<{ id: string }> {
  if (cachedSiteModulesPageId) {
    return { id: cachedSiteModulesPageId };
  }
  const existing = await prisma.page.findUnique({
    where: { slug: SITE_MODULES_PAGE_SLUG },
    select: { id: true },
  });
  if (existing) {
    cachedSiteModulesPageId = existing.id;
    return existing;
  }
  const created = await prisma.page.upsert({
    where: { slug: SITE_MODULES_PAGE_SLUG },
    update: {},
    create: {
      slug: SITE_MODULES_PAGE_SLUG,
      title: 'Site Modules Configuration',
      subtitle: 'Managed Careers, Industries, Insights, and Newsroom data',
      status: 'published',
      seoTitle: 'Site Modules Configuration',
    },
    select: { id: true },
  });
  cachedSiteModulesPageId = created.id;
  return created;
}

export async function readSiteModules(prisma: PrismaClient) {
  const page = await prisma.page.findUnique({
    where: { slug: SITE_MODULES_PAGE_SLUG },
    include: { sections: true },
  });

  const careersSection = page?.sections.find((s) => s.sectionKey === 'careers_roles');
  const industriesSection = page?.sections.find((s) => s.sectionKey === 'industries');
  const insightsSection = page?.sections.find((s) => s.sectionKey === 'insights');
  const newsroomSection = page?.sections.find((s) => s.sectionKey === 'newsroom');
  const heroSlidesSection = page?.sections.find((s) => s.sectionKey === 'hero_slides');
  const homeSectionsSection = page?.sections.find((s) => s.sectionKey === 'home_sections');
  const navMenusSection = page?.sections.find((s) => s.sectionKey === 'nav_menus');

  const careersMeta = careersSection?.metadata as { items?: unknown[] } | null | undefined;
  const industriesMeta = industriesSection?.metadata as { items?: unknown[] } | null | undefined;
  const insightsMeta = insightsSection?.metadata as { items?: unknown[] } | null | undefined;
  const newsroomMeta = newsroomSection?.metadata as { items?: unknown[] } | null | undefined;
  const heroSlidesMeta = heroSlidesSection?.metadata as { items?: unknown[] } | null | undefined;
  const homeSectionsMeta = homeSectionsSection?.metadata as { items?: unknown[] } | null | undefined;
  const navMenusMeta = navMenusSection?.metadata as { items?: unknown[] } | null | undefined;

  return {
    careersRoles: Array.isArray(careersMeta?.items) ? careersMeta.items : null,
    industries: Array.isArray(industriesMeta?.items) ? industriesMeta.items : null,
    insights: Array.isArray(insightsMeta?.items) ? insightsMeta.items : null,
    newsroom: Array.isArray(newsroomMeta?.items) ? newsroomMeta.items : null,
    heroSlides: Array.isArray(heroSlidesMeta?.items) ? heroSlidesMeta.items : null,
    homeSections: Array.isArray(homeSectionsMeta?.items) ? homeSectionsMeta.items : null,
    navMenus: Array.isArray(navMenusMeta?.items) ? navMenusMeta.items : null,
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

  app.put(
    '/api/v1/admin/site-modules/insights',
    {
      preHandler: [guards.requirePermission('pages:write')],
      schema: {
        tags: ['Admin Site Modules'],
        summary: 'Save full list of Insights articles to PostgreSQL',
      },
    },
    async (request, reply) => {
      const parsed = updateInsightsSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'ValidationError',
          message: 'Please check all insight article fields and try again.',
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const page = await ensureSiteModulesPage(prisma);
      const metadata = { items: parsed.data.items } as unknown as Prisma.InputJsonValue;

      await prisma.pageSection.upsert({
        where: {
          pageId_sectionKey: {
            pageId: page.id,
            sectionKey: 'insights',
          },
        },
        update: {
          title: 'Insights & Research',
          metadata,
          isVisible: true,
        },
        create: {
          pageId: page.id,
          sectionKey: 'insights',
          title: 'Insights & Research',
          metadata,
          displayOrder: 3,
          isVisible: true,
        },
      });

      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'site_modules.insights_update',
        entityType: 'page_section',
        entityId: page.id,
        newValues: { count: parsed.data.items.length },
        request,
      });

      return { items: parsed.data.items };
    }
  );

  app.put(
    '/api/v1/admin/site-modules/newsroom',
    {
      preHandler: [guards.requirePermission('pages:write')],
      schema: {
        tags: ['Admin Site Modules'],
        summary: 'Save full list of Newsroom & Events items to PostgreSQL',
      },
    },
    async (request, reply) => {
      const parsed = updateNewsroomSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'ValidationError',
          message: 'Please check all newsroom fields and try again.',
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const page = await ensureSiteModulesPage(prisma);
      const metadata = { items: parsed.data.items } as unknown as Prisma.InputJsonValue;

      await prisma.pageSection.upsert({
        where: {
          pageId_sectionKey: {
            pageId: page.id,
            sectionKey: 'newsroom',
          },
        },
        update: {
          title: 'Newsroom & Events',
          metadata,
          isVisible: true,
        },
        create: {
          pageId: page.id,
          sectionKey: 'newsroom',
          title: 'Newsroom & Events',
          metadata,
          displayOrder: 4,
          isVisible: true,
        },
      });

      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'site_modules.newsroom_update',
        entityType: 'page_section',
        entityId: page.id,
        newValues: { count: parsed.data.items.length },
        request,
      });

      return { items: parsed.data.items };
    }
  );

  app.put(
    '/api/v1/admin/site-modules/hero-slides',
    {
      preHandler: [guards.requirePermission('pages:write')],
      schema: {
        tags: ['Admin Site Modules'],
        summary: 'Save full list of Home Hero Carousel slides to PostgreSQL',
      },
    },
    async (request, reply) => {
      const parsed = updateHeroSlidesSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'ValidationError',
          message: 'Please check all hero slide fields (title, tag, image, and primary button are required).',
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const page = await ensureSiteModulesPage(prisma);
      const metadata = { items: parsed.data.items } as unknown as Prisma.InputJsonValue;

      await prisma.pageSection.upsert({
        where: {
          pageId_sectionKey: {
            pageId: page.id,
            sectionKey: 'hero_slides',
          },
        },
        update: {
          title: 'Home Hero Carousel Slides',
          metadata,
          isVisible: true,
        },
        create: {
          pageId: page.id,
          sectionKey: 'hero_slides',
          title: 'Home Hero Carousel Slides',
          metadata,
          displayOrder: 5,
          isVisible: true,
        },
      });

      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'site_modules.hero_slides_update',
        entityType: 'page_section',
        entityId: page.id,
        newValues: { count: parsed.data.items.length },
        request,
      });

      return { items: parsed.data.items };
    }
  );

  app.put(
    '/api/v1/admin/site-modules/home-sections',
    {
      preHandler: [guards.requirePermission('pages:write')],
      schema: {
        tags: ['Admin Site Modules'],
        summary: 'Save homepage section visibility settings to PostgreSQL',
      },
    },
    async (request, reply) => {
      const parsed = updateHomeSectionsSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'ValidationError',
          message: 'Please check the homepage section settings and try again.',
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const page = await ensureSiteModulesPage(prisma);
      const metadata = { items: parsed.data.items } as unknown as Prisma.InputJsonValue;

      await prisma.pageSection.upsert({
        where: {
          pageId_sectionKey: {
            pageId: page.id,
            sectionKey: 'home_sections',
          },
        },
        update: {
          title: 'Homepage Section Visibility',
          metadata,
          isVisible: true,
        },
        create: {
          pageId: page.id,
          sectionKey: 'home_sections',
          title: 'Homepage Section Visibility',
          metadata,
          displayOrder: 6,
          isVisible: true,
        },
      });

      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'site_modules.home_sections_update',
        entityType: 'page_section',
        entityId: page.id,
        newValues: {
          enabledCount: parsed.data.items.filter((i) => i.enabled).length,
          totalCount: parsed.data.items.length,
        },
        request,
      });

      return { items: parsed.data.items };
    }
  );

  app.put(
    '/api/v1/admin/site-modules/nav-menus',
    {
      preHandler: [guards.requirePermission('pages:write')],
      schema: {
        tags: ['Admin Site Modules'],
        summary: 'Save top navigation menu configuration to PostgreSQL',
      },
    },
    async (request, reply) => {
      const parsed = updateNavMenusSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'ValidationError',
          message: 'Please check the navigation menu entries and try again.',
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const page = await ensureSiteModulesPage(prisma);
      const metadata = { items: parsed.data.items } as unknown as Prisma.InputJsonValue;

      await prisma.pageSection.upsert({
        where: {
          pageId_sectionKey: {
            pageId: page.id,
            sectionKey: 'nav_menus',
          },
        },
        update: {
          title: 'Navigation Menus',
          metadata,
          isVisible: true,
        },
        create: {
          pageId: page.id,
          sectionKey: 'nav_menus',
          title: 'Navigation Menus',
          metadata,
          displayOrder: 7,
          isVisible: true,
        },
      });

      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'site_modules.nav_menus_update',
        entityType: 'page_section',
        entityId: page.id,
        newValues: { count: parsed.data.items.length },
        request,
      });

      return { items: parsed.data.items };
    }
  );
}

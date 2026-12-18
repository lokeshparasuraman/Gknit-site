import type { FastifyInstance } from 'fastify';
import type { Prisma, PrismaClient } from '@gknit/database';
import {
  caseStudySchema,
  pageSchema,
  pageSectionSchema,
  paginationQuerySchema,
  socialLinkSchema,
  testimonialSchema,
  updateCompanySettingsSchema,
  uuidSchema,
} from '@gknit/shared';
import type { createAuthGuards } from '../plugins/auth.js';
import { recordAuditLog } from '../lib/audit.js';

export async function registerAdminCmsRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
  guards: ReturnType<typeof createAuthGuards>
) {
  // ---- Company Settings ----
  app.get(
    '/api/v1/admin/settings',
    {
      preHandler: [guards.requirePermission('settings:read')],
      schema: { tags: ['Admin - Settings'], summary: 'Get company settings' },
    },
    async () => {
      const settings = await prisma.companySetting.findUnique({ where: { singletonKey: 'default' } });
      return { settings };
    }
  );

  app.patch(
    '/api/v1/admin/settings',
    {
      preHandler: [guards.requirePermission('settings:write')],
      schema: { tags: ['Admin - Settings'], summary: 'Update company settings including editable street address' },
    },
    async (request, reply) => {
      const parsed = updateCompanySettingsSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }
      const existing = await prisma.companySetting.findUnique({ where: { singletonKey: 'default' } });
      const settings = await prisma.companySetting.upsert({
        where: { singletonKey: 'default' },
        update: parsed.data,
        create: { singletonKey: 'default', ...parsed.data },
      });
      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'company_settings.updated',
        entityType: 'company_setting',
        entityId: settings.id,
        oldValues: existing ?? undefined,
        newValues: parsed.data,
        request,
      });
      return { settings };
    }
  );

  // ---- Social Links ----
  app.get(
    '/api/v1/admin/social-links',
    {
      preHandler: [guards.requirePermission('settings:read')],
      schema: { tags: ['Admin - Settings'], summary: 'List social media links' },
    },
    async () => {
      const links = await prisma.socialLink.findMany({ orderBy: { displayOrder: 'asc' } });
      return { links };
    }
  );

  app.post(
    '/api/v1/admin/social-links',
    {
      preHandler: [guards.requirePermission('settings:write')],
      schema: { tags: ['Admin - Settings'], summary: 'Create a social media link' },
    },
    async (request, reply) => {
      const parsed = socialLinkSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }
      const link = await prisma.socialLink.create({ data: parsed.data });
      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'social_link.created',
        entityType: 'social_link',
        entityId: link.id,
        newValues: parsed.data,
        request,
      });
      return reply.code(201).send({ link });
    }
  );

  app.patch<{ Params: { id: string } }>(
    '/api/v1/admin/social-links/:id',
    {
      preHandler: [guards.requirePermission('settings:write')],
      schema: { tags: ['Admin - Settings'], summary: 'Update a social media link' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) return reply.code(400).send({ error: 'InvalidId' });
      const parsed = socialLinkSchema.partial().safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }
      const link = await prisma.socialLink.update({ where: { id: request.params.id }, data: parsed.data });
      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'social_link.updated',
        entityType: 'social_link',
        entityId: link.id,
        newValues: parsed.data,
        request,
      });
      return { link };
    }
  );

  app.delete<{ Params: { id: string } }>(
    '/api/v1/admin/social-links/:id',
    {
      preHandler: [guards.requirePermission('settings:write')],
      schema: { tags: ['Admin - Settings'], summary: 'Delete a social media link' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) return reply.code(400).send({ error: 'InvalidId' });
      await prisma.socialLink.delete({ where: { id: request.params.id } });
      return { success: true };
    }
  );

  // ---- CMS Pages & Sections ----
  app.get(
    '/api/v1/admin/pages',
    {
      preHandler: [guards.requirePermission('pages:read')],
      schema: { tags: ['Admin - CMS'], summary: 'List all CMS pages and sections' },
    },
    async () => {
      const pages = await prisma.page.findMany({
        where: { slug: { not: '__site_modules__' } },
        orderBy: { slug: 'asc' },
        include: { sections: { orderBy: { displayOrder: 'asc' } } },
      });
      return { pages };
    }
  );

  app.post(
    '/api/v1/admin/pages',
    {
      preHandler: [guards.requirePermission('pages:write')],
      schema: { tags: ['Admin - CMS'], summary: 'Create a CMS page' },
    },
    async (request, reply) => {
      const parsed = pageSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }
      const page = await prisma.page.create({ data: parsed.data });
      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'page.created',
        entityType: 'page',
        entityId: page.id,
        newValues: { slug: page.slug, title: page.title },
        request,
      });
      return reply.code(201).send({ page });
    }
  );

  app.patch<{ Params: { id: string } }>(
    '/api/v1/admin/pages/:id',
    {
      preHandler: [guards.requirePermission('pages:write')],
      schema: { tags: ['Admin - CMS'], summary: 'Update a CMS page' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) return reply.code(400).send({ error: 'InvalidId' });
      const parsed = pageSchema.partial().safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }
      const page = await prisma.page.update({ where: { id: request.params.id }, data: parsed.data });
      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'page.updated',
        entityType: 'page',
        entityId: page.id,
        newValues: parsed.data,
        request,
      });
      return { page };
    }
  );

  app.post(
    '/api/v1/admin/page-sections',
    {
      preHandler: [guards.requirePermission('pages:write')],
      schema: { tags: ['Admin - CMS'], summary: 'Create a CMS page section' },
    },
    async (request, reply) => {
      const parsed = pageSectionSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }
      const section = await prisma.pageSection.create({
        data: {
          ...parsed.data,
          metadata: (parsed.data.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
        },
      });
      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'page_section.created',
        entityType: 'page_section',
        entityId: section.id,
        newValues: { pageId: section.pageId, sectionKey: section.sectionKey },
        request,
      });
      return reply.code(201).send({ section });
    }
  );

  app.patch<{ Params: { id: string } }>(
    '/api/v1/admin/page-sections/:id',
    {
      preHandler: [guards.requirePermission('pages:write')],
      schema: { tags: ['Admin - CMS'], summary: 'Update a CMS page section' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) return reply.code(400).send({ error: 'InvalidId' });
      const parsed = pageSectionSchema.partial().safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }
      const { metadata, ...rest } = parsed.data;
      const section = await prisma.pageSection.update({
        where: { id: request.params.id },
        data: {
          ...rest,
          ...(metadata !== undefined ? { metadata: metadata as Prisma.InputJsonValue } : {}),
        },
      });
      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'page_section.updated',
        entityType: 'page_section',
        entityId: section.id,
        newValues: { sectionKey: section.sectionKey, title: section.title },
        request,
      });
      return { section };
    }
  );

  app.delete<{ Params: { id: string } }>(
    '/api/v1/admin/page-sections/:id',
    {
      preHandler: [guards.requirePermission('pages:write')],
      schema: { tags: ['Admin - CMS'], summary: 'Delete a CMS page section' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) return reply.code(400).send({ error: 'InvalidId' });
      await prisma.pageSection.delete({ where: { id: request.params.id } });
      return { success: true };
    }
  );

  // ---- Testimonials ----
  app.get(
    '/api/v1/admin/testimonials',
    {
      preHandler: [guards.requirePermission('pages:read')],
      schema: { tags: ['Admin - Content'], summary: 'List testimonials' },
    },
    async () => {
      const items = await prisma.testimonial.findMany({ orderBy: { displayOrder: 'asc' } });
      return { items };
    }
  );

  app.post(
    '/api/v1/admin/testimonials',
    {
      preHandler: [guards.requirePermission('testimonials:write')],
      schema: { tags: ['Admin - Content'], summary: 'Create a verified client testimonial' },
    },
    async (request, reply) => {
      const parsed = testimonialSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }
      const item = await prisma.testimonial.create({ data: parsed.data });
      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'testimonial.created',
        entityType: 'testimonial',
        entityId: item.id,
        newValues: { authorName: item.authorName },
        request,
      });
      return reply.code(201).send({ item });
    }
  );

  app.patch<{ Params: { id: string } }>(
    '/api/v1/admin/testimonials/:id',
    {
      preHandler: [guards.requirePermission('testimonials:write')],
      schema: { tags: ['Admin - Content'], summary: 'Update a testimonial' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) return reply.code(400).send({ error: 'InvalidId' });
      const parsed = testimonialSchema.partial().safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }
      const item = await prisma.testimonial.update({ where: { id: request.params.id }, data: parsed.data });
      return { item };
    }
  );

  app.delete<{ Params: { id: string } }>(
    '/api/v1/admin/testimonials/:id',
    {
      preHandler: [guards.requirePermission('testimonials:write')],
      schema: { tags: ['Admin - Content'], summary: 'Delete a testimonial' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) return reply.code(400).send({ error: 'InvalidId' });
      await prisma.testimonial.delete({ where: { id: request.params.id } });
      return { success: true };
    }
  );

  // ---- Case Studies ----
  app.get(
    '/api/v1/admin/case-studies',
    {
      preHandler: [guards.requirePermission('pages:read')],
      schema: { tags: ['Admin - Content'], summary: 'List case studies' },
    },
    async () => {
      const items = await prisma.caseStudy.findMany({
        orderBy: { createdAt: 'desc' },
        include: { serviceCategory: { select: { id: true, name: true, slug: true } } },
      });
      return { items };
    }
  );

  app.post(
    '/api/v1/admin/case-studies',
    {
      preHandler: [guards.requirePermission('case_studies:write')],
      schema: { tags: ['Admin - Content'], summary: 'Create a case study' },
    },
    async (request, reply) => {
      const parsed = caseStudySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }
      const { publishedAt, ...rest } = parsed.data;
      const item = await prisma.caseStudy.create({
        data: {
          ...rest,
          publishedAt: publishedAt ? new Date(publishedAt) : rest.isPublished ? new Date() : null,
        },
      });
      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'case_study.created',
        entityType: 'case_study',
        entityId: item.id,
        newValues: { slug: item.slug, title: item.title },
        request,
      });
      return reply.code(201).send({ item });
    }
  );

  app.patch<{ Params: { id: string } }>(
    '/api/v1/admin/case-studies/:id',
    {
      preHandler: [guards.requirePermission('case_studies:write')],
      schema: { tags: ['Admin - Content'], summary: 'Update a case study' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) return reply.code(400).send({ error: 'InvalidId' });
      const parsed = caseStudySchema.partial().safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }
      const { publishedAt, ...rest } = parsed.data;
      const item = await prisma.caseStudy.update({
        where: { id: request.params.id },
        data: {
          ...rest,
          ...(publishedAt !== undefined ? { publishedAt: publishedAt ? new Date(publishedAt) : null } : {}),
        },
      });
      return { item };
    }
  );

  app.delete<{ Params: { id: string } }>(
    '/api/v1/admin/case-studies/:id',
    {
      preHandler: [guards.requirePermission('case_studies:write')],
      schema: { tags: ['Admin - Content'], summary: 'Delete a case study' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) return reply.code(400).send({ error: 'InvalidId' });
      await prisma.caseStudy.delete({ where: { id: request.params.id } });
      return { success: true };
    }
  );

  // ---- Newsletter Subscribers ----
  app.get(
    '/api/v1/admin/newsletter',
    {
      preHandler: [guards.requirePermission('newsletter:read')],
      schema: { tags: ['Admin - Content'], summary: 'List newsletter subscribers with pagination and search' },
    },
    async (request, reply) => {
      const parsed = paginationQuerySchema.safeParse(request.query);
      if (!parsed.success) return reply.code(400).send({ error: 'ValidationError' });
      const { page, limit, search } = parsed.data;
      const where: Prisma.NewsletterSubscriberWhereInput = search
        ? {
            OR: [
              { email: { contains: search, mode: 'insensitive' } },
              { fullName: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {};
      const [total, items] = await Promise.all([
        prisma.newsletterSubscriber.count({ where }),
        prisma.newsletterSubscriber.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
      ]);
      return { items, pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
    }
  );

  app.delete<{ Params: { id: string } }>(
    '/api/v1/admin/newsletter/:id',
    {
      preHandler: [guards.requirePermission('newsletter:write')],
      schema: { tags: ['Admin - Content'], summary: 'Remove a newsletter subscriber' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) return reply.code(400).send({ error: 'InvalidId' });
      await prisma.newsletterSubscriber.delete({ where: { id: request.params.id } });
      return { success: true };
    }
  );
}

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import type { PrismaClient } from '@gknit/database';
import { createLeadSchema, newsletterSubscribeSchema } from '@gknit/shared';
import { z } from 'zod';
import type { AppConfig } from '../config/env.js';
import {
  detectSafeResumeType,
  generateCareerReferenceCode,
  generateLeadReferenceCode,
  safeText,
} from '../lib/security.js';
import { recordAuditLog } from '../lib/audit.js';
import { readSiteModules } from './admin-site-modules.js';

const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB

const careerApplicationFieldsSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name').max(120),
  phone: z
    .string()
    .trim()
    .regex(/^(\+\d{1,4}\s?)?\d{10}$/, 'Phone number must be a valid 10-digit number with country code'),
  email: z.string().trim().email('Please enter a valid email address').max(160),
  roleTitle: z.string().trim().min(2, 'Role title is required').max(160),
  roleId: z.string().trim().max(80).optional().default(''),
  roleSlug: z.string().trim().max(120).optional().default(''),
  department: z.string().trim().max(80).optional().default(''),
  portfolioUrl: z
    .string()
    .trim()
    .max(400)
    .optional()
    .default('')
    .refine(
      (val) => !val || /^https?:\/\/.+/i.test(val),
      'Portfolio URL must start with http:// or https://'
    ),
  coverNote: z.string().trim().max(4000).optional().default(''),
  websiteUrl: z.string().max(0, 'Spam check failed').optional().default(''),
});

const PUBLIC_CACHE_TTL_MS = 300_000; // 5 min; synchronously invalidated on every admin mutation
const SERVER_BOOT_ID = crypto.randomBytes(6).toString('hex');
let publicContentVersion = String(Date.now());
let bootstrapCache: { payload: unknown; expiresAt: number } | null = null;
let servicesListCache: { payload: unknown; expiresAt: number } | null = null;
const serviceBySlugCache = new Map<string, { payload: unknown; notFound?: boolean; expiresAt: number }>();
const pageBySlugCache = new Map<string, { payload: unknown; notFound?: boolean; expiresAt: number }>();

export function invalidatePublicBootstrapCache(): void {
  publicContentVersion = String(Date.now());
  bootstrapCache = null;
  servicesListCache = null;
  serviceBySlugCache.clear();
  pageBySlugCache.clear();
}

export async function registerPublicRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
  config: AppConfig
) {
  // Lightweight public content & deployment version endpoint for live auto-reload across all clients
  app.get(
    '/api/v1/public/version',
    {
      schema: {
        tags: ['Public'],
        summary: 'Return current public content version and API boot identifier',
      },
    },
    async (_request, reply) => {
      reply.header('Cache-Control', 'no-store, no-cache, must-revalidate');
      return {
        contentVersion: publicContentVersion,
        apiBootId: SERVER_BOOT_ID,
      };
    }
  );

  // Public bootstrap data for SSR & public site hydration (fast in-memory cache)
  app.get(
    '/api/v1/public/bootstrap',
    {
      schema: {
        tags: ['Public'],
        summary: 'Fetch public site configuration, categories, services, budget ranges, and published CMS content',
      },
    },
    async () => {
      if (bootstrapCache && bootstrapCache.expiresAt > Date.now()) {
        return bootstrapCache.payload;
      }

      const [
        companySettings,
        socialLinks,
        serviceCategories,
        budgetRanges,
        homePage,
        testimonials,
        caseStudies,
        siteModules,
      ] = await Promise.all([
        prisma.companySetting.findUnique({ where: { singletonKey: 'default' } }),
        prisma.socialLink.findMany({ where: { isActive: true }, orderBy: { displayOrder: 'asc' } }),
        prisma.serviceCategory.findMany({
          where: { isActive: true },
          orderBy: { displayOrder: 'asc' },
          include: {
            services: {
              where: { isActive: true },
              orderBy: { displayOrder: 'asc' },
            },
          },
        }),
        prisma.budgetRange.findMany({ where: { isActive: true }, orderBy: { displayOrder: 'asc' } }),
        prisma.page.findUnique({
          where: { slug: 'home' },
          include: {
            sections: {
              where: { isVisible: true },
              orderBy: { displayOrder: 'asc' },
            },
          },
        }),
        prisma.testimonial.findMany({
          where: { isPublished: true },
          orderBy: { displayOrder: 'asc' },
        }),
        prisma.caseStudy.findMany({
          where: { isPublished: true },
          orderBy: { publishedAt: 'desc' },
          include: { serviceCategory: { select: { id: true, name: true, slug: true } } },
        }),
        readSiteModules(prisma),
      ]);

      const payload = {
        companySettings,
        socialLinks,
        serviceCategories,
        budgetRanges,
        homePage,
        testimonials,
        caseStudies,
        siteModules,
      };
      bootstrapCache = { payload, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
      return payload;
    }
  );

  // List active service categories & services (cached; invalidated on write)
  app.get(
    '/api/v1/public/services',
    { schema: { tags: ['Public'], summary: 'List active solution categories and services' } },
    async () => {
      if (servicesListCache && servicesListCache.expiresAt > Date.now()) {
        return servicesListCache.payload;
      }
      const categories = await prisma.serviceCategory.findMany({
        where: { isActive: true },
        orderBy: { displayOrder: 'asc' },
        include: {
          services: {
            where: { isActive: true },
            orderBy: { displayOrder: 'asc' },
          },
        },
      });
      const payload = { categories };
      servicesListCache = { payload, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
      return payload;
    }
  );

  // Get single solution category by slug (cached; invalidated on write)
  app.get<{ Params: { slug: string } }>(
    '/api/v1/public/services/:slug',
    { schema: { tags: ['Public'], summary: 'Get a solution category and its services by slug' } },
    async (request, reply) => {
      const slug = request.params.slug;
      const hit = serviceBySlugCache.get(slug);
      if (hit && hit.expiresAt > Date.now()) {
        if (hit.notFound) {
          return reply.code(404).send({ error: 'NotFound', message: 'Solution category not found.' });
        }
        return hit.payload;
      }

      const category = await prisma.serviceCategory.findUnique({
        where: { slug },
        include: {
          services: {
            where: { isActive: true },
            orderBy: { displayOrder: 'asc' },
          },
        },
      });
      if (!category || !category.isActive) {
        serviceBySlugCache.set(slug, { payload: null, notFound: true, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS });
        return reply.code(404).send({ error: 'NotFound', message: 'Solution category not found.' });
      }
      const relatedCategories = await prisma.serviceCategory.findMany({
        where: { isActive: true, id: { not: category.id } },
        orderBy: { displayOrder: 'asc' },
        select: { id: true, slug: true, name: true, tagline: true, headline: true, accentColor: true },
      });
      const payload = { category, relatedCategories };
      serviceBySlugCache.set(slug, { payload, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS });
      return payload;
    }
  );

  // Get published CMS page by slug (cached; invalidated on write)
  app.get<{ Params: { slug: string } }>(
    '/api/v1/public/pages/:slug',
    { schema: { tags: ['Public'], summary: 'Get published CMS page content by slug' } },
    async (request, reply) => {
      const slug = request.params.slug;
      const hit = pageBySlugCache.get(slug);
      if (hit && hit.expiresAt > Date.now()) {
        if (hit.notFound) {
          return reply.code(404).send({ error: 'NotFound', message: 'Page not found.' });
        }
        return hit.payload;
      }

      const page = await prisma.page.findUnique({
        where: { slug },
        include: {
          sections: {
            where: { isVisible: true },
            orderBy: { displayOrder: 'asc' },
          },
        },
      });
      if (!page || page.status !== 'published') {
        pageBySlugCache.set(slug, { payload: null, notFound: true, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS });
        return reply.code(404).send({ error: 'NotFound', message: 'Page not found.' });
      }
      const payload = { page };
      pageBySlugCache.set(slug, { payload, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS });
      return payload;
    }
  );

  // Global navigation functional search
  app.get<{ Querystring: { q?: string } }>(
    '/api/v1/public/search',
    { schema: { tags: ['Public'], summary: 'Search services, categories, and public pages' } },
    async (request) => {
      const q = (request.query.q || '').trim();
      if (q.length < 2) {
        return { categories: [], services: [], pages: [] };
      }

      const [categories, services, pages] = await Promise.all([
        prisma.serviceCategory.findMany({
          where: {
            isActive: true,
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { headline: { contains: q, mode: 'insensitive' } },
              { description: { contains: q, mode: 'insensitive' } },
            ],
          },
          select: { id: true, slug: true, name: true, tagline: true },
          take: 5,
        }),
        prisma.service.findMany({
          where: {
            isActive: true,
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { shortDescription: { contains: q, mode: 'insensitive' } },
            ],
          },
          select: {
            id: true,
            slug: true,
            name: true,
            shortDescription: true,
            category: { select: { slug: true, name: true } },
          },
          take: 8,
        }),
        prisma.page.findMany({
          where: {
            status: 'published',
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { subtitle: { contains: q, mode: 'insensitive' } },
            ],
          },
          select: { id: true, slug: true, title: true, subtitle: true },
          take: 4,
        }),
      ]);

      return { categories, services, pages };
    }
  );

  // Public Lead Submission (rate-limited, spam-protected, transactional)
  app.post(
    '/api/v1/leads',
    {
      config: {
        rateLimit: {
          max: 8,
          timeWindow: '10 minutes',
        },
      },
      schema: {
        tags: ['Public'],
        summary: 'Submit a new project or service inquiry lead',
      },
    },
    async (request, reply) => {
      const parsed = createLeadSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'ValidationError',
          message: 'Please review the highlighted fields and try again.',
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const data = parsed.data;
      const defaultStatus = await prisma.leadStatus.findFirst({
        where: { isDefault: true },
        orderBy: { displayOrder: 'asc' },
      });

      if (!defaultStatus) {
        return reply.code(500).send({
          error: 'ConfigurationError',
          message: 'Default lead status is not configured.',
        });
      }

      // Verify requested services exist and are active (sorted deterministically by id to prevent FK lock-order deadlocks)
      const validServices = await prisma.service.findMany({
        where: { id: { in: data.serviceIds }, isActive: true },
        orderBy: { id: 'asc' },
        select: { id: true, name: true },
      });

      if (validServices.length === 0) {
        return reply.code(400).send({
          error: 'ValidationError',
          message: 'Please select at least one valid service.',
        });
      }

      const budgetRangeId =
        data.budgetRangeId && data.budgetRangeId.length > 0 ? data.budgetRangeId : null;

      if (budgetRangeId) {
        const exists = await prisma.budgetRange.findUnique({ where: { id: budgetRangeId } });
        if (!exists) {
          return reply.code(400).send({ error: 'ValidationError', message: 'Invalid budget range selected.' });
        }
      }

      const referenceCode = generateLeadReferenceCode();

      const createdLead = await prisma.$transaction(
        async (tx) => {
          const lead = await tx.lead.create({
            data: {
              referenceCode,
              fullName: safeText(data.fullName),
              companyName: data.companyName ? safeText(data.companyName) : null,
              phone: safeText(data.phone),
              email: data.email.toLowerCase(),
              message: safeText(data.message),
              consentGiven: true,
              consentAt: new Date(),
              source: safeText(data.source || 'website'),
              priority: 'medium',
              statusId: defaultStatus.id,
              budgetRangeId,
              ipAddress: request.ip?.slice(0, 64) ?? null,
              userAgent:
                typeof request.headers['user-agent'] === 'string'
                  ? request.headers['user-agent'].slice(0, 300)
                  : null,
            },
          });

          await tx.leadService.createMany({
            data: validServices.map((s) => ({
              leadId: lead.id,
              serviceId: s.id,
            })),
            skipDuplicates: true,
          });

          await tx.leadActivity.create({
            data: {
              leadId: lead.id,
              activityType: 'status_change',
              summary: 'Inquiry submitted via GKNIT website',
              details: `Selected services: ${validServices.map((s) => s.name).join(', ')}`,
              metadata: {
                source: data.source || 'website',
                statusCode: defaultStatus.code,
              },
            },
          });

          return lead;
        },
        { maxWait: 5000, timeout: 10000 }
      );

      await recordAuditLog(prisma, {
        action: 'lead.created_public',
        entityType: 'lead',
        entityId: createdLead.id,
        newValues: {
          referenceCode: createdLead.referenceCode,
          serviceCount: validServices.length,
        },
        request,
      });

      return reply.code(201).send({
        id: createdLead.id,
        referenceCode: createdLead.referenceCode,
        status: defaultStatus.label,
        message: 'Thank you. Your inquiry has been received by the GKNIT team.',
      });
    }
  );

  // Newsletter subscription
  app.post(
    '/api/v1/newsletter/subscribe',
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '15 minutes',
        },
      },
      schema: {
        tags: ['Public'],
        summary: 'Subscribe to GKNIT product and technology updates',
      },
    },
    async (request, reply) => {
      const parsed = newsletterSubscribeSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'ValidationError',
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const email = parsed.data.email.toLowerCase();
      const subscriber = await prisma.newsletterSubscriber.upsert({
        where: { email },
        update: {
          status: 'subscribed',
          unsubscribedAt: null,
          fullName: parsed.data.fullName ? safeText(parsed.data.fullName) : undefined,
        },
        create: {
          email,
          fullName: parsed.data.fullName ? safeText(parsed.data.fullName) : null,
          status: 'subscribed',
          source: safeText(parsed.data.source || 'footer'),
        },
      });

      return reply.code(201).send({
        id: subscriber.id,
        email: subscriber.email,
        status: subscriber.status,
        message: 'You are subscribed to GKNIT updates.',
      });
    }
  );

  // Public Career Role Application with optional Resume upload (PDF / DOC / DOCX, mobile & desktop compatible)
  app.post(
    '/api/v1/careers/apply',
    {
      config: {
        rateLimit: {
          max: 8,
          timeWindow: '10 minutes',
        },
      },
      schema: {
        tags: ['Public'],
        summary: 'Submit a career role application with a required resume upload (PDF, DOC, DOCX)',
      },
    },
    async (request, reply) => {
      if (!request.isMultipart()) {
        return reply.code(400).send({
          error: 'InvalidContentType',
          message: 'Application must be submitted as multipart/form-data.',
        });
      }

      const rawFields: Record<string, string> = {};
      let resumeUpload: {
        buffer: Buffer;
        originalName: string;
        mimeType: string;
      } | null = null;

      try {
        for await (const part of request.parts()) {
          if (part.type === 'file') {
            if (part.fieldname === 'resume' && part.filename) {
              const buffer = await part.toBuffer();
              if (buffer.length > 0) {
                resumeUpload = {
                  buffer,
                  originalName: part.filename,
                  mimeType: part.mimetype || '',
                };
              }
            } else {
              // Drain any unexpected file stream so the request finishes cleanly
              await part.toBuffer();
            }
          } else {
            rawFields[part.fieldname] = typeof part.value === 'string' ? part.value : String(part.value ?? '');
          }
        }
      } catch (err) {
        const errorObj = err as { code?: string };
        if (errorObj.code === 'FST_REQ_FILE_TOO_LARGE' || errorObj.code === 'FST_FILES_LIMIT') {
          return reply.code(413).send({
            error: 'FileTooLarge',
            message: 'Resume file is too large. Maximum allowed size is 5 MB.',
          });
        }
        throw err;
      }

      const parsed = careerApplicationFieldsSchema.safeParse(rawFields);
      if (!parsed.success) {
        const fieldErrors = parsed.error.flatten().fieldErrors;
        const firstError = Object.values(fieldErrors).flat()[0];
        return reply.code(400).send({
          error: 'ValidationError',
          message: firstError || 'Please review the highlighted fields and try again.',
          details: fieldErrors,
        });
      }

      const data = parsed.data;
      const maxResumeLimit = Math.min(config.maxUploadSizeBytes, MAX_RESUME_BYTES);

      let savedResume: {
        fileName: string;
        originalName: string;
        mimeType: string;
        sizeBytes: number;
        storagePath: string;
        publicUrl: string;
      } | null = null;

      if (!resumeUpload) {
        return reply.code(400).send({
          error: 'ResumeRequired',
          message: 'Please attach your resume (PDF, DOC, or DOCX) to submit your application.',
        });
      }

      if (resumeUpload) {
        if (resumeUpload.buffer.length > maxResumeLimit) {
          return reply.code(413).send({
            error: 'FileTooLarge',
            message: `Resume file exceeds the ${Math.round(maxResumeLimit / (1024 * 1024))} MB limit.`,
          });
        }

        const detected = detectSafeResumeType(
          resumeUpload.originalName,
          resumeUpload.mimeType,
          resumeUpload.buffer
        );
        if (!detected) {
          return reply.code(400).send({
            error: 'UnsupportedMediaType',
            message: 'Please upload a valid PDF, DOC, or DOCX resume file.',
          });
        }

        const safeOriginalName = path
          .basename(resumeUpload.originalName)
          .replace(/[^\w.\-\s()]/g, '_')
          .slice(0, 200) || `resume${detected.ext}`;
        const fileName = `${Date.now()}-${crypto.randomBytes(16).toString('hex')}${detected.ext}`;
        const targetDir = path.join(config.uploadDir, 'resumes');
        await fs.mkdir(targetDir, { recursive: true });
        await fs.writeFile(path.join(targetDir, fileName), resumeUpload.buffer);

        const storagePath = `resumes/${fileName}`;
        savedResume = {
          fileName,
          originalName: safeOriginalName,
          mimeType: detected.mimeType,
          sizeBytes: resumeUpload.buffer.length,
          storagePath,
          publicUrl: `/uploads/${storagePath}`,
        };
      }

      const defaultStatus = await prisma.leadStatus.findFirst({
        where: { isDefault: true },
        orderBy: { displayOrder: 'asc' },
      });

      if (!defaultStatus) {
        return reply.code(500).send({
          error: 'ConfigurationError',
          message: 'Default lead status is not configured.',
        });
      }

      const referenceCode = generateCareerReferenceCode();
      const messageLines = [
        `Role Applied: ${safeText(data.roleTitle)}${data.department ? ` (${safeText(data.department)})` : ''}`,
        data.portfolioUrl ? `Portfolio / LinkedIn: ${safeText(data.portfolioUrl)}` : null,
        savedResume ? `Resume Attached: ${savedResume.originalName} (${savedResume.publicUrl})` : 'Resume Attached: None',
        data.coverNote ? `\nExperience & Note:\n${safeText(data.coverNote)}` : null,
      ].filter(Boolean);

      const createdLead = await prisma.$transaction(
        async (tx) => {
          if (savedResume) {
            await tx.mediaAsset.create({
              data: {
                fileName: savedResume.fileName,
                originalName: savedResume.originalName,
                mimeType: savedResume.mimeType,
                sizeBytes: savedResume.sizeBytes,
                storagePath: savedResume.storagePath,
                publicUrl: savedResume.publicUrl,
                altText: `Resume - ${safeText(data.fullName)} (${safeText(data.roleTitle)})`.slice(0, 255),
                folder: 'resumes',
                uploadedById: null,
              },
            });
          }

          const lead = await tx.lead.create({
            data: {
              referenceCode,
              fullName: safeText(data.fullName),
              companyName: `Career: ${safeText(data.roleTitle)}`.slice(0, 150),
              phone: safeText(data.phone),
              email: data.email.toLowerCase(),
              message: messageLines.join('\n'),
              consentGiven: true,
              consentAt: new Date(),
              source: 'careers',
              priority: 'medium',
              statusId: defaultStatus.id,
              ipAddress: request.ip?.slice(0, 64) ?? null,
              userAgent:
                typeof request.headers['user-agent'] === 'string'
                  ? request.headers['user-agent'].slice(0, 300)
                  : null,
            },
          });

          await tx.leadActivity.create({
            data: {
              leadId: lead.id,
              activityType: 'status_change',
              summary: `Career application submitted for ${safeText(data.roleTitle)}`,
              details: savedResume
                ? `Resume uploaded: ${savedResume.originalName}`
                : 'Submitted without resume attachment',
              metadata: {
                source: 'careers',
                roleId: data.roleId || null,
                roleSlug: data.roleSlug || null,
                roleTitle: safeText(data.roleTitle),
                department: safeText(data.department) || null,
                portfolioUrl: data.portfolioUrl ? safeText(data.portfolioUrl) : null,
                resumeUrl: savedResume?.publicUrl ?? null,
                resumeOriginalName: savedResume?.originalName ?? null,
                resumeSizeBytes: savedResume?.sizeBytes ?? null,
                resumeMimeType: savedResume?.mimeType ?? null,
              },
            },
          });

          return lead;
        },
        { maxWait: 5000, timeout: 10000 }
      );

      await recordAuditLog(prisma, {
        action: 'career_application.created_public',
        entityType: 'lead',
        entityId: createdLead.id,
        newValues: {
          referenceCode: createdLead.referenceCode,
          roleTitle: data.roleTitle,
          hasResume: Boolean(savedResume),
        },
        request,
      });

      return reply.code(201).send({
        id: createdLead.id,
        referenceCode: createdLead.referenceCode,
        status: defaultStatus.label,
        resume: savedResume
          ? {
              originalName: savedResume.originalName,
              sizeBytes: savedResume.sizeBytes,
              url: savedResume.publicUrl,
            }
          : null,
        message: 'Thank you. Your application has been received by the GKNIT hiring team.',
      });
    }
  );
}

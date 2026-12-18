import fs from 'node:fs/promises';
import path from 'node:path';
import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { prisma as defaultPrisma, type PrismaClient } from '@gknit/database';
import { loadConfig, type AppConfig } from './config/env.js';
import { createAuthGuards } from './plugins/auth.js';
import { registerHealthRoutes } from './routes/health.js';
import { registerAuthRoutes } from './routes/auth.js';
import { registerPublicRoutes, invalidatePublicBootstrapCache } from './routes/public.js';
import { registerAdminLeadRoutes } from './routes/admin-leads.js';
import { registerAdminServiceRoutes } from './routes/admin-services.js';
import { registerAdminCmsRoutes } from './routes/admin-cms.js';
import { registerAdminSiteModuleRoutes } from './routes/admin-site-modules.js';
import { registerAdminMediaRoutes } from './routes/admin-media.js';
import { registerAdminUserRoutes } from './routes/admin-users.js';
import { registerAdminAnalyticsRoutes, invalidateOverviewCache } from './routes/admin-analytics.js';

export interface BuildAppOptions {
  prisma?: PrismaClient;
  config?: AppConfig;
  logger?: boolean;
}

export async function buildApp(options: BuildAppOptions = {}) {
  const rawConfig = options.config ?? loadConfig();
  const config: AppConfig = {
    ...rawConfig,
    uploadDir: path.resolve(rawConfig.uploadDir),
  };
  const prisma = options.prisma ?? defaultPrisma;

  await fs.mkdir(config.uploadDir, { recursive: true });

  const app = Fastify({
    logger:
      options.logger ??
      (config.nodeEnv === 'development'
        ? { level: 'info' }
        : { level: 'warn' }),
    trustProxy: true,
  });

  // Security headers
  await app.register(helmet, {
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  });

  // Strict CORS with credentials for HttpOnly admin cookies
  await app.register(cors, {
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (config.corsOrigins.includes(origin) || config.nodeEnv !== 'production') {
        return cb(null, true);
      }
      return cb(new Error('Origin not allowed by CORS'), false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'Authorization'],
  });

  // Global rate limiting (stricter limits applied per route on login & lead submission)
  await app.register(rateLimit, {
    global: true,
    max: 180,
    timeWindow: '1 minute',
  });

  // Cookies
  await app.register(cookie, {
    secret: config.cookieSecret,
    parseOptions: {},
  });

  // Multipart uploads
  await app.register(multipart, {
    limits: {
      fileSize: config.maxUploadSizeBytes,
      files: 1,
    },
  });

  // Serve uploaded media files
  await app.register(fastifyStatic, {
    root: config.uploadDir,
    prefix: '/uploads/',
    decorateReply: false,
  });

  // OpenAPI / Swagger documentation
  await app.register(swagger, {
    openapi: {
      openapi: '3.0.3',
      info: {
        title: 'GKNIT Platform API',
        description:
          'Production REST API for Global Knowledge Network Info Technologies (GKNIT) public site, lead generation, CMS, media, RBAC, and analytics.',
        version: '1.0.0',
      },
      servers: [{ url: config.publicApiUrl }],
    },
  });

  await app.register(swaggerUi, {
    routePrefix: '/api/v1/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: true,
    },
  });

  // Automatically invalidate in-memory read caches on any successful write mutation
  app.addHook('onResponse', async (request, reply) => {
    const m = request.method.toUpperCase();
    if (
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(m) &&
      reply.statusCode < 400 &&
      !request.url.startsWith('/api/v1/auth/')
    ) {
      invalidatePublicBootstrapCache();
      invalidateOverviewCache();
    }
  });

  const guards = createAuthGuards(prisma, config);

  await registerHealthRoutes(app, prisma);
  await registerAuthRoutes(app, prisma, config, guards);
  await registerPublicRoutes(app, prisma, config);
  await registerAdminLeadRoutes(app, prisma, guards);
  await registerAdminServiceRoutes(app, prisma, guards);
  await registerAdminCmsRoutes(app, prisma, guards);
  await registerAdminSiteModuleRoutes(app, prisma, guards);
  await registerAdminMediaRoutes(app, prisma, config, guards);
  await registerAdminUserRoutes(app, prisma, guards);
  await registerAdminAnalyticsRoutes(app, prisma, guards);

  // Global error handler — never leaks stack traces or DB internals
  app.setErrorHandler((error, request, reply) => {
    request.log.error({ err: error }, 'Unhandled API error');
    const err = error as { statusCode?: number; code?: string; message?: string };

    if (err.code === 'P2002') {
      return reply.code(409).send({
        error: 'UniqueConstraintViolation',
        message: 'A record with this unique value already exists.',
      });
    }
    if (err.code === 'P2025') {
      return reply.code(404).send({
        error: 'NotFound',
        message: 'Requested record was not found.',
      });
    }

    const statusCode = err.statusCode && err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 500;
    return reply.code(statusCode).send({
      error: statusCode >= 500 ? 'InternalServerError' : 'RequestError',
      message: statusCode >= 500 ? 'An unexpected server error occurred.' : err.message || 'Bad request',
    });
  });

  return app;
}

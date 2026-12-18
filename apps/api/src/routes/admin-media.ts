import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import type { PrismaClient } from '@gknit/database';
import { uuidSchema } from '@gknit/shared';
import type { AppConfig } from '../config/env.js';
import type { createAuthGuards } from '../plugins/auth.js';
import { ALLOWED_UPLOAD_MIME_TYPES, sanitizeFolderName } from '../lib/security.js';
import { recordAuditLog } from '../lib/audit.js';

export async function registerAdminMediaRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
  config: AppConfig,
  guards: ReturnType<typeof createAuthGuards>
) {
  app.get(
    '/api/v1/admin/media',
    {
      preHandler: [guards.requirePermission('media:read')],
      schema: { tags: ['Admin - Media'], summary: 'List uploaded media assets' },
    },
    async () => {
      const assets = await prisma.mediaAsset.findMany({
        orderBy: { createdAt: 'desc' },
        include: { uploadedBy: { select: { id: true, fullName: true } } },
      });
      return { assets };
    }
  );

  app.post(
    '/api/v1/admin/media/upload',
    {
      preHandler: [guards.requirePermission('media:write')],
      schema: { tags: ['Admin - Media'], summary: 'Upload an image or PDF asset' },
    },
    async (request, reply) => {
      const file = await request.file();
      if (!file) {
        return reply.code(400).send({ error: 'MissingFile', message: 'No file provided.' });
      }

      const extension = ALLOWED_UPLOAD_MIME_TYPES.get(file.mimetype);
      if (!extension) {
        return reply.code(400).send({
          error: 'UnsupportedMediaType',
          message: 'Allowed formats: JPEG, PNG, WebP, SVG, and PDF.',
        });
      }

      const buffer = await file.toBuffer();
      if (buffer.length > config.maxUploadSizeBytes) {
        return reply.code(413).send({
          error: 'FileTooLarge',
          message: `Maximum upload size is ${Math.round(config.maxUploadSizeBytes / (1024 * 1024))} MB.`,
        });
      }

      // Basic script rejection for SVG uploads to mitigate stored XSS
      if (file.mimetype === 'image/svg+xml') {
        const text = buffer.toString('utf8');
        if (/<script|on\w+\s*=|javascript:/i.test(text)) {
          return reply.code(400).send({
            error: 'UnsafeSvg',
            message: 'SVG files containing scripts or event handlers are rejected.',
          });
        }
      }

      const folderField = file.fields?.folder;
      const altField = file.fields?.altText;
      const folder = sanitizeFolderName(
        folderField && 'value' in folderField && typeof folderField.value === 'string'
          ? folderField.value
          : 'general'
      );
      const altText =
        altField && 'value' in altField && typeof altField.value === 'string'
          ? altField.value.slice(0, 255)
          : null;

      const fileName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${extension}`;
      const targetDir = path.join(config.uploadDir, folder);
      await fs.mkdir(targetDir, { recursive: true });
      const absolutePath = path.join(targetDir, fileName);
      await fs.writeFile(absolutePath, buffer);

      const storagePath = `${folder}/${fileName}`;
      const publicUrl = `${config.publicApiUrl}/uploads/${storagePath}`;

      const asset = await prisma.mediaAsset.create({
        data: {
          fileName,
          originalName: file.filename.slice(0, 255),
          mimeType: file.mimetype,
          sizeBytes: buffer.length,
          storagePath,
          publicUrl,
          altText,
          folder,
          uploadedById: request.authUser!.id,
        },
      });

      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'media.uploaded',
        entityType: 'media_asset',
        entityId: asset.id,
        newValues: { originalName: asset.originalName, mimeType: asset.mimeType, sizeBytes: asset.sizeBytes },
        request,
      });

      return reply.code(201).send({ asset });
    }
  );

  app.delete<{ Params: { id: string } }>(
    '/api/v1/admin/media/:id',
    {
      preHandler: [guards.requirePermission('media:write')],
      schema: { tags: ['Admin - Media'], summary: 'Delete a media asset' },
    },
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) return reply.code(400).send({ error: 'InvalidId' });
      const existing = await prisma.mediaAsset.findUnique({ where: { id: request.params.id } });
      if (!existing) return reply.code(404).send({ error: 'NotFound' });

      const fullPath = path.resolve(config.uploadDir, existing.storagePath);
      if (fullPath.startsWith(config.uploadDir)) {
        await fs.unlink(fullPath).catch(() => undefined);
      }

      await prisma.mediaAsset.delete({ where: { id: existing.id } });

      await recordAuditLog(prisma, {
        actorUserId: request.authUser!.id,
        action: 'media.deleted',
        entityType: 'media_asset',
        entityId: existing.id,
        oldValues: { originalName: existing.originalName, storagePath: existing.storagePath },
        request,
      });

      return { success: true };
    }
  );
}

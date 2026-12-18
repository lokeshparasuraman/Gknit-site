import type { FastifyRequest } from 'fastify';
import type { Prisma, PrismaClient } from '@gknit/database';

export interface AuditEntryInput {
  actorUserId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  oldValues?: unknown;
  newValues?: unknown;
  request?: FastifyRequest;
}

export async function recordAuditLog(prisma: PrismaClient, entry: AuditEntryInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorUserId: entry.actorUserId ?? null,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId ?? null,
        oldValues: (entry.oldValues ?? undefined) as Prisma.InputJsonValue | undefined,
        newValues: (entry.newValues ?? undefined) as Prisma.InputJsonValue | undefined,
        ipAddress: entry.request?.ip?.slice(0, 64) ?? null,
        userAgent:
          typeof entry.request?.headers['user-agent'] === 'string'
            ? entry.request.headers['user-agent'].slice(0, 300)
            : null,
      },
    });
  } catch (err) {
    entry.request?.log.error({ err }, 'Failed to record audit log');
  }
}

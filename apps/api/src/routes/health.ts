import type { FastifyInstance } from 'fastify';
import type { PrismaClient } from '@gknit/database';

export async function registerHealthRoutes(app: FastifyInstance, prisma: PrismaClient) {
  const handler = async () => {
    let dbStatus: 'connected' | 'degraded' = 'connected';
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      dbStatus = 'degraded';
    }
    return {
      status: dbStatus === 'connected' ? 'ok' : 'degraded',
      service: 'gknit-api',
      database: dbStatus,
      timestamp: new Date().toISOString(),
    };
  };

  app.get('/health', { schema: { tags: ['System'], summary: 'Service health check' } }, handler);
  app.get('/api/v1/health', { schema: { tags: ['System'], summary: 'API v1 health check' } }, handler);
}

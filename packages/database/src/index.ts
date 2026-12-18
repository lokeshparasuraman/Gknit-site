import { PrismaClient } from '@prisma/client';

declare const process: { env?: Record<string, string | undefined> };

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  const client = new PrismaClient({
    log: [
      { emit: 'event', level: 'error' },
      ...(process.env?.NODE_ENV === 'development'
        ? [{ emit: 'stdout' as const, level: 'warn' as const }]
        : []),
    ],
  });

  // Suppress routine Neon serverless idle-socket close noise while keeping real DB errors visible
  client.$on('error', (event) => {
    if (event.message?.includes('Error { kind: Closed, cause: None }')) {
      return;
    }
    console.error('[prisma:error]', event.message);
  });

  return client;
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env?.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export { PrismaClient } from '@prisma/client';
export type { Prisma } from '@prisma/client';

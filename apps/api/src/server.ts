import { buildApp } from './app.js';
import { loadConfig } from './config/env.js';
import { prisma } from '@gknit/database';

async function start() {
  const config = loadConfig();
  const app = await buildApp({ config, prisma });

  const shutdown = async (signal: string) => {
    app.log.info(`Received ${signal}, shutting down GKNIT API gracefully...`);
    await app.close();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));

  try {
    await app.listen({ host: config.host, port: config.port });
    app.log.info(`GKNIT API listening on http://${config.host}:${config.port}`);
    app.log.info(`OpenAPI docs available at http://${config.host}:${config.port}/api/v1/docs`);
  } catch (err) {
    app.log.error(err);
    await prisma.$disconnect();
    process.exit(1);
  }
}

start();

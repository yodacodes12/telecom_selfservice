import { liveStore } from './modules/admin/admin.store';
import { createApp } from './app';
import { config } from './config/env';
import { logger } from './config/logger';
import { checkDatabase, prisma } from './config/prisma';

async function main() {
  const db = await checkDatabase();
  if (db.connected) logger.info(`Database connected (${db.latencyMs} ms)`);
  else
    logger.warn(
      { error: db.error },
      'Database is not reachable; health endpoint will report degraded',
    );

  if (db.connected) {
    const settings = await prisma.systemSetting.findUnique({
      where: { id: 'global' },
      select: { otpExpirySeconds: true, maxFailedLoginAttempts: true },
    });
    if (settings) {
      liveStore.settings.otpExpirySeconds = Math.min(300, Math.max(30, settings.otpExpirySeconds));
      liveStore.settings.maxFailedLoginAttempts = Math.min(
        3,
        Math.max(1, settings.maxFailedLoginAttempts),
      );
    }
  }
  const server = createApp().listen(config.port, () => {
    logger.info(
      `API listening on http://localhost:${config.port}${config.apiPrefix} [${config.env}]`,
    );
  });

  const shutdown = (signal: string) => {
    logger.info(`${signal} received, shutting down`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  logger.fatal({ err }, 'Failed to start server');
  process.exit(1);
});

import { PrismaClient } from '@prisma/client';
import { config } from './env';

// Single shared client; re-used across hot reloads in development.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: { db: { url: config.databaseUrl } },
    log: config.isProduction ? ['error'] : ['warn', 'error'],
  });

if (!config.isProduction) globalForPrisma.prisma = prisma;

export async function checkDatabase(): Promise<{
  connected: boolean;
  latencyMs?: number;
  error?: string;
}> {
  const started = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { connected: true, latencyMs: Date.now() - started };
  } catch (err) {
    return {
      connected: false,
      error: err instanceof Error ? err.message.split('\n')[0] : 'unknown',
    };
  }
}

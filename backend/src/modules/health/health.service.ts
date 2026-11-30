import { checkDatabase } from '../../config/prisma';
import { integrationsHealth } from '../../integrations';

const startedAt = new Date();

export async function getHealth() {
  const [database, integrations] = await Promise.all([checkDatabase(), integrationsHealth()]);
  const status = database.connected ? 'ok' : 'degraded';
  return {
    status,
    service: 'telecom-selfcare-api',
    version: process.env.npm_package_version ?? '0.1.0',
    uptimeSeconds: Math.round(process.uptime()),
    startedAt: startedAt.toISOString(),
    timestamp: new Date().toISOString(),
    database: { status: database.connected ? 'connected' : 'disconnected', ...database },
    integrations,
  };
}

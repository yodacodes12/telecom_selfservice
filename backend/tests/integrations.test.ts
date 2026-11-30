import { describe, expect, it } from 'vitest';
import { IntegrationNotImplementedError, integrations, integrationsHealth } from '../src/integrations';
import { ROLE_PERMISSIONS, roleHasPermission } from '../src/config/permissions';

describe('Mock integrations', () => {
  it('registers all five adapters in mock mode', async () => {
    const health = await integrationsHealth();
    expect(health.map((h) => h.name).sort()).toEqual(['billing', 'payment', 'provisioning', 'sms', 'usage']);
    expect(health.every((h) => h.mode === 'mock' && h.healthy)).toBe(true);
  });

  it('throws a clear not-implemented error for future operations', async () => {
    await expect(integrations.sms.send({ to: '+910000000000', body: 'x', category: 'OTP' })).rejects.toBeInstanceOf(
      IntegrationNotImplementedError,
    );
  });
});

describe('RBAC permission matrix', () => {
  it('gives supervisors every agent permission plus approval', () => {
    for (const p of ROLE_PERMISSIONS.AGENT) expect(roleHasPermission('SUPERVISOR', p)).toBe(true);
    expect(roleHasPermission('SUPERVISOR', 'credits:approve')).toBe(true);
    expect(roleHasPermission('AGENT', 'credits:approve')).toBe(false);
  });

  it('keeps catalog management with product admins only', () => {
    expect(roleHasPermission('PRODUCT_ADMIN', 'catalog:manage')).toBe(true);
    for (const r of ['CUSTOMER', 'AGENT', 'SUPERVISOR'] as const) expect(roleHasPermission(r, 'catalog:manage')).toBe(false);
  });
});

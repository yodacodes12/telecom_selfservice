import { describe, expect, it } from 'vitest';
import { homePathForRole, PORTALS } from '../routes/navigation';

describe('role navigation config', () => {
  it('maps every role to its portal home', () => {
    expect(homePathForRole('CUSTOMER')).toBe('/customer');
    expect(homePathForRole('AGENT')).toBe('/agent');
    expect(homePathForRole('SUPERVISOR')).toBe('/agent');
    expect(homePathForRole('PRODUCT_ADMIN')).toBe('/admin');
  });

  it('keeps every nav link inside its portal', () => {
    for (const p of PORTALS)
      for (const item of p.nav) expect(item.to.startsWith(p.basePath)).toBe(true);
  });
});

import { createApp } from '../src/app';
import type { Role } from '../src/config/permissions';
import { signToken } from '../src/modules/auth/auth.service';

export const app = createApp();
export const API = '/api/v1';

export function tokenFor(role: Role, overrides: { id?: string; customerId?: string | null } = {}) {
  return signToken({
    id: overrides.id ?? `test-${role.toLowerCase()}`,
    email: `${role.toLowerCase()}@test.local`,
    role,
    customerId: overrides.customerId ?? null,
  });
}

export const bearer = (role: Role) => ({ Authorization: `Bearer ${tokenFor(role)}` });

/** Header the frontend's "Sample" button sends to get the admin sample data. */
export const SAMPLE_HEADER = { 'X-Sample-Data': '1' } as const;
export const sampleBearer = (role: Role) => ({ ...bearer(role), ...SAMPLE_HEADER });

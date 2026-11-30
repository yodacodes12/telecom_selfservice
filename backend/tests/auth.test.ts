import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/prisma';
import { API, app } from './helpers';

// Requires `npm run db:seed` to have been executed against the dev database.
const password = process.env.SEED_DEFAULT_PASSWORD ?? '';

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Auth (seeded database)', () => {
  it('logs in a seeded customer and returns a JWT with role + permissions', async () => {
    const res = await request(app).post(`${API}/auth/login`).send({ email: 'customer1@example.com', password });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user).toMatchObject({ role: 'CUSTOMER', email: 'customer1@example.com' });
    expect(res.body.data.user.customerId).toEqual(expect.any(String));
    expect(res.body.data.user.permissions).toContain('self:usage:read');
    expect(res.body.data.user).not.toHaveProperty('passwordHash');
  });

  it('rejects a wrong password with a generic message', async () => {
    const res = await request(app).post(`${API}/auth/login`).send({ email: 'agent1@example.com', password: 'wrong-password' });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid email or password');
  });

  it('rejects an unknown user with the same generic message', async () => {
    const res = await request(app).post(`${API}/auth/login`).send({ email: 'nobody@example.com', password: 'whatever1' });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid email or password');
  });

  it('returns the current user from /auth/me and customer profile from /customers/me', async () => {
    const login = await request(app).post(`${API}/auth/login`).send({ email: 'customer2@example.com', password });
    const auth = { Authorization: `Bearer ${login.body.data.token}` };

    const me = await request(app).get(`${API}/auth/me`).set(auth);
    expect(me.status).toBe(200);
    expect(me.body.data.role).toBe('CUSTOMER');

    const profile = await request(app).get(`${API}/customers/me`).set(auth);
    expect(profile.status).toBe(200);
    expect(profile.body.data.customerNumber).toMatch(/^CUST-/);
    expect(profile.body.data.accounts.length).toBeGreaterThan(0);
  });

  it.each([
    ['agent1@example.com', 'AGENT'],
    ['supervisor@example.com', 'SUPERVISOR'],
    ['productadmin@example.com', 'PRODUCT_ADMIN'],
  ])('logs in %s as %s', async (email, role) => {
    const res = await request(app).post(`${API}/auth/login`).send({ email, password });
    expect(res.status).toBe(200);
    expect(res.body.data.user.role).toBe(role);
  });

  it('lists only ACTIVE plans in the catalog and filters by type', async () => {
    const login = await request(app).post(`${API}/auth/login`).send({ email: 'customer1@example.com', password });
    const auth = { Authorization: `Bearer ${login.body.data.token}` };

    const all = await request(app).get(`${API}/plans/catalog`).set(auth);
    expect(all.status).toBe(200);
    expect(all.body.meta.count).toBe(7);

    const prepaid = await request(app).get(`${API}/plans/catalog?type=PREPAID`).set(auth);
    expect(prepaid.body.data.every((p: { type: string }) => p.type === 'PREPAID')).toBe(true);

    const bad = await request(app).get(`${API}/plans/catalog?type=FOO`).set(auth);
    expect(bad.status).toBe(422);
  });
});

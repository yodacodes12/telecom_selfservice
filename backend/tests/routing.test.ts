import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { API, app, bearer } from './helpers';

const MODULES = [
  'customers',
  'connections',
  'plans',
  'usage',
  'billing',
  'payments',
  'addons',
  'tickets',
  'agents',
  'admin',
  'notifications',
];

describe('API routing structure', () => {
  it('returns a JSON 404 for unknown routes', async () => {
    const res = await request(app).get(`${API}/does-not-exist`);
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ success: false, error: { code: 'NOT_FOUND' } });
  });

  it.each(MODULES)('/%s requires authentication', async (mod) => {
    const res = await request(app).get(`${API}/${mod}`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it.each(MODULES)('/%s describes itself to an authenticated user', async (mod) => {
    const res = await request(app).get(`${API}/${mod}`).set(bearer('SUPERVISOR'));
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ module: mod, status: 'scaffolded' });
    expect(Array.isArray(res.body.data.endpoints)).toBe(true);
  });

  it('rejects a tampered token', async () => {
    const res = await request(app).get(`${API}/plans`).set('Authorization', 'Bearer not.a.jwt');
    expect(res.status).toBe(401);
  });

  it('only lists endpoints the caller is allowed to use', async () => {
    // The agents module only has staff endpoints, so a customer must see none of them.
    const customer = await request(app).get(`${API}/agents`).set(bearer('CUSTOMER'));
    expect(customer.status).toBe(200);
    expect(customer.body.data.endpoints).toHaveLength(0);

    const agent = await request(app).get(`${API}/agents`).set(bearer('AGENT'));
    expect(agent.body.data.endpoints.length).toBeGreaterThan(0);
  });

  it('keeps admin endpoints closed to customers', async () => {
    const res = await request(app).get(`${API}/admin/plans`).set(bearer('CUSTOMER'));
    expect(res.status).toBe(403);
  });
});

describe('Role-based access control', () => {
  it('forbids a customer from product-admin endpoints', async () => {
    const res = await request(app).post(`${API}/admin/plans`).set(bearer('CUSTOMER')).send({});
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('forbids an agent from product-admin endpoints', async () => {
    const res = await request(app).post(`${API}/admin/plans`).set(bearer('AGENT')).send({});
    expect(res.status).toBe(403);
  });

  it('lets a product admin reach implemented admin endpoints', async () => {
    const res = await request(app).post(`${API}/admin/plans`).set(bearer('PRODUCT_ADMIN')).send({});
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('restricts goodwill approval to supervisors', async () => {
    const path = `${API}/agents/goodwill-credits/abc/approve`;
    expect((await request(app).post(path).set(bearer('AGENT'))).status).toBe(403);
    expect((await request(app).post(path).set(bearer('SUPERVISOR'))).status).toBe(501);
  });

  it('forbids staff from customer-only endpoints', async () => {
    const res = await request(app).get(`${API}/customers/me`).set(bearer('AGENT'));
    expect(res.status).toBe(403);
  });
});

describe('Request validation & error envelope', () => {
  it('rejects malformed JSON with 400', async () => {
    const res = await request(app)
      .post(`${API}/auth/login`)
      .set('Content-Type', 'application/json')
      .send('{"email":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });

  it('rejects invalid login payloads with 422 and field details', async () => {
    const res = await request(app).post(`${API}/auth/login`).send({ email: 'nope' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.body.fieldErrors).toHaveProperty('email');
    expect(res.body.error.details.body.fieldErrors).toHaveProperty('password');
  });

  it('rejects missing OTP phone numbers', async () => {
    const res = await request(app).post(`${API}/auth/otp/request`).send({});
    expect(res.status).toBe(422);
  });
});

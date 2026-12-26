import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { API, app, bearer, sampleBearer } from './helpers';

describe('Admin sample data is opt-in', () => {
  it('returns no sample plans, add-ons, users or audit logs by default', async () => {
    for (const path of ['plans', 'addons', 'users', 'audit-logs']) {
      const role = path === 'users' ? 'ADMINISTRATOR' : 'PRODUCT_ADMIN';
      const res = await request(app).get(`${API}/admin/${path}`).set(bearer(role));
      expect(res.status, path).toBe(200);
      expect(res.body.data, path).toEqual([]);
    }
  });

  it('returns the sample data only when the client asks for it', async () => {
    const res = await request(app).get(`${API}/admin/plans`).set(sampleBearer('PRODUCT_ADMIN'));
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('keeps changes made without the sample header out of the sample data', async () => {
    const before = await request(app).get(`${API}/admin/plans`).set(sampleBearer('PRODUCT_ADMIN'));
    const created = await request(app)
      .post(`${API}/admin/plans`)
      .set(bearer('PRODUCT_ADMIN'))
      .send({
        code: 'LIVE_ONLY_1',
        name: 'Live only plan',
        type: 'PREPAID',
        price: 99,
        validityDays: 28,
      });
    expect(created.status).toBe(201);
    const after = await request(app).get(`${API}/admin/plans`).set(sampleBearer('PRODUCT_ADMIN'));
    expect(after.body.data).toHaveLength(before.body.data.length);
    const live = await request(app).get(`${API}/admin/plans`).set(bearer('PRODUCT_ADMIN'));
    expect(live.body.data.map((p: { code: string }) => p.code)).toContain('LIVE_ONLY_1');
  });
});

describe('System settings visibility', () => {
  it('gives agents the goodwill threshold but not the security settings', async () => {
    const res = await request(app).get(`${API}/admin/settings`).set(bearer('AGENT'));
    expect(res.status).toBe(200);
    expect(res.body.data.goodwillApprovalThreshold).toBeTypeOf('number');
    for (const key of ['otpExpirySeconds', 'maxFailedLoginAttempts', 'requireTwoPersonApproval']) {
      expect(res.body.data, key).not.toHaveProperty(key);
    }
  });

  it('still gives administrators the security settings', async () => {
    const res = await request(app).get(`${API}/admin/settings`).set(bearer('ADMINISTRATOR'));
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('otpExpirySeconds');
  });
});

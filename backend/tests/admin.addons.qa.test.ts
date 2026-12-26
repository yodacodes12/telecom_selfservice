import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { API, app, sampleBearer as bearer } from './helpers';

function tokenFor(
  id: string,
  email: string,
  role: 'CUSTOMER' | 'AGENT' | 'SUPERVISOR' | 'PRODUCT_ADMIN' | 'ADMINISTRATOR',
) {
  const token = jwt.sign({ email, role, customerId: null }, process.env.JWT_SECRET!, {
    subject: id,
    algorithm: 'HS256',
    expiresIn: '1h',
  });
  // These suites exercise the sample data set.
  return { Authorization: `Bearer ${token}`, 'X-Sample-Data': '1' };
}

describe('Add-on Two-Person Approval, Full Plan Staging & FR-01 Bounds', () => {
  it('blocks creating an add-on directly as ACTIVE or SCHEDULED with future launchAt', async () => {
    const creator = tokenFor('addon-c1', 'addonc1@example.com', 'PRODUCT_ADMIN');
    const activeRes = await request(app)
      .post(`${API}/admin/addons`)
      .set(creator)
      .send({
        code: 'QA_AO_DIRECT',
        name: 'Direct Active Addon',
        category: 'DATA',
        status: 'ACTIVE',
        price: 99,
        validityDays: 28,
      });
    expect(activeRes.status).toBe(403);

    const future = new Date(Date.now() + 7 * 86_400_000).toISOString();
    const futureRes = await request(app)
      .post(`${API}/admin/addons`)
      .set(creator)
      .send({
        code: 'QA_AO_FUTURE',
        name: 'Future Addon',
        category: 'DATA',
        status: 'DRAFT',
        price: 99,
        validityDays: 28,
        launchAt: future,
      });
    expect(futureRes.status).toBe(403);
  });

  it('forbids creator and last editor from approving an add-on; allows third-party approval', async () => {
    const creator = tokenFor('addon-c2', 'addonc2@example.com', 'PRODUCT_ADMIN');
    const editor = tokenFor('addon-e2', 'addone2@example.com', 'PRODUCT_ADMIN');
    const approver = tokenFor('addon-a2', 'addona2@example.com', 'SUPERVISOR');

    const created = await request(app)
      .post(`${API}/admin/addons`)
      .set(creator)
      .send({
        code: 'QA_AO_FLOW',
        name: 'Addon Flow',
        category: 'DATA',
        price: 49,
        validityDays: 7,
        dataMb: 2048,
      });
    expect(created.status).toBe(201);
    expect(created.body.data.approvalStatus).toBe('PENDING_APPROVAL');
    const id = created.body.data.id as string;

    // Creator cannot approve
    expect((await request(app).post(`${API}/admin/addons/${id}/approve`).set(creator)).status).toBe(403);
    // Unapproved add-on cannot be activated via PUT
    expect((await request(app).put(`${API}/admin/addons/${id}`).set(creator).send({ status: 'ACTIVE' })).status).toBe(403);

    // Editor modifies -> editor cannot approve either
    await request(app).put(`${API}/admin/addons/${id}`).set(editor).send({ price: 59 });
    expect((await request(app).post(`${API}/admin/addons/${id}/approve`).set(editor)).status).toBe(403);

    // Third-party approves -> OK
    const approved = await request(app).post(`${API}/admin/addons/${id}/approve`).set(approver);
    expect(approved.status).toBe(200);
    expect(approved.body.data.approvalStatus).toBe('APPROVED');
  });

  it('stages changes to live approved add-ons (incl. name, category, applicablePlanTypes, launchAt)', async () => {
    const editor = tokenFor('addon-live-ed', 'aoliveed@example.com', 'PRODUCT_ADMIN');
    const approver = tokenFor('addon-live-ap', 'aoliveap@example.com', 'SUPERVISOR');
    const future = new Date(Date.now() + 10 * 86_400_000).toISOString();

    const editRes = await request(app)
      .put(`${API}/admin/addons/addon-data-10`)
      .set(editor)
      .send({
        name: 'Renamed 10GB Pack',
        category: 'ROAMING',
        applicablePlanTypes: ['POSTPAID'],
        launchAt: future,
        price: 149,
      });
    expect(editRes.status).toBe(200);
    // Live fields stay untouched until approved
    expect(editRes.body.data.name).toBe('10 GB High-Speed Pack');
    expect(editRes.body.data.category).toBe('DATA');
    expect(editRes.body.data.price).toBe(98);
    expect(editRes.body.data.applicablePlanTypes).toEqual(['PREPAID', 'POSTPAID']);
    expect(editRes.body.data.approvalStatus).toBe('PENDING_APPROVAL');
    expect(editRes.body.data.pendingChanges.name).toBe('Renamed 10GB Pack');
    expect(editRes.body.data.pendingChanges.category).toBe('ROAMING');

    // Approve applies staged changes
    const appRes = await request(app)
      .post(`${API}/admin/addons/addon-data-10/approve`)
      .set(approver);
    expect(appRes.status).toBe(200);
    expect(appRes.body.data.name).toBe('Renamed 10GB Pack');
    expect(appRes.body.data.category).toBe('ROAMING');
    expect(appRes.body.data.price).toBe(149);
    expect(appRes.body.data.pendingChanges).toBeNull();
  });

  it('stages name/description/type/launchAt changes on live approved plans too', async () => {
    const editor = tokenFor('plan-live-ed', 'planliveed@example.com', 'PRODUCT_ADMIN');
    const editRes = await request(app)
      .put(`${API}/admin/plans/plan-pre-299`)
      .set(editor)
      .send({ name: 'Renamed Value 299', description: 'New desc' });
    expect(editRes.status).toBe(200);
    expect(editRes.body.data.name).toBe('Value 299');
    expect(editRes.body.data.approvalStatus).toBe('PENDING_APPROVAL');
    expect(editRes.body.data.pendingChanges.name).toBe('Renamed Value 299');
  });

  it('enforces FR-01 limits: OTP expiry <= 300s and maxFailedLoginAttempts <= 3', async () => {
    const admin = tokenFor('fr01-admin', 'admin@example.com', 'ADMINISTRATOR');
    const badOtp = await request(app)
      .put(`${API}/admin/settings`)
      .set(admin)
      .send({ otpExpirySeconds: 301 });
    expect(badOtp.status).toBe(422);

    const badAttempts = await request(app)
      .put(`${API}/admin/settings`)
      .set(admin)
      .send({ maxFailedLoginAttempts: 4 });
    expect(badAttempts.status).toBe(422);

    const getRes = await request(app).get(`${API}/admin/settings`).set(bearer('ADMINISTRATOR'));
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.otpExpirySeconds).toBeLessThanOrEqual(300);
    expect(getRes.body.data.maxFailedLoginAttempts).toBeLessThanOrEqual(3);
  });
});

import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { API, app } from './helpers';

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

describe('Strict Two-Person Contributors, Rollback/Rules Staging & Reject Pending Change', () => {
  it('blocks ANY prior contributor from approving a pending plan change, even after another user edits it', async () => {
    const userA = tokenFor('contrib-pa', 'pa@example.com', 'PRODUCT_ADMIN');
    const userB = tokenFor('contrib-pb', 'pb@example.com', 'PRODUCT_ADMIN');
    const userC = tokenFor('contrib-pc', 'pc@example.com', 'SUPERVISOR');

    // First edit by A on live approved plan-post-499 stages pendingChanges
    const editA = await request(app)
      .put(`${API}/admin/plans/plan-post-499`)
      .set(userA)
      .send({ price: 549 });
    expect(editA.status).toBe(200);
    expect(editA.body.data.price).toBe(499);

    // Second edit by B overwrites lastEditedById to B
    const editB = await request(app)
      .put(`${API}/admin/plans/plan-post-499`)
      .set(userB)
      .send({ dataMb: 90_000 });
    expect(editB.status).toBe(200);

    // Neither A nor B may approve!
    expect((await request(app).post(`${API}/admin/plans/plan-post-499/approve`).set(userA)).status).toBe(403);
    expect((await request(app).post(`${API}/admin/plans/plan-post-499/approve`).set(userB)).status).toBe(403);

    // Uninvolved C can discard/reject the pending change, keeping live values intact
    const rejectRes = await request(app)
      .post(`${API}/admin/plans/plan-post-499/reject`)
      .set(userC)
      .send({ reason: 'Price too high' });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.pendingChanges).toBeNull();
    expect(rejectRes.body.data.price).toBe(499);
    expect(rejectRes.body.data.approvalStatus).toBe('APPROVED');
  });

  it('blocks ANY prior contributor from approving a pending add-on change, even after another user edits it', async () => {
    const userA = tokenFor('contrib-aa', 'aa@example.com', 'PRODUCT_ADMIN');
    const userB = tokenFor('contrib-ab', 'ab@example.com', 'PRODUCT_ADMIN');
    const userC = tokenFor('contrib-ac', 'ac@example.com', 'SUPERVISOR');

    const editA = await request(app)
      .put(`${API}/admin/addons/addon-ott-plus`)
      .set(userA)
      .send({ price: 249 });
    expect(editA.status).toBe(200);

    const editB = await request(app)
      .put(`${API}/admin/addons/addon-ott-plus`)
      .set(userB)
      .send({ name: 'OTT Plus v2' });
    expect(editB.status).toBe(200);

    // Neither A nor B may approve!
    expect((await request(app).post(`${API}/admin/addons/addon-ott-plus/approve`).set(userA)).status).toBe(403);
    expect((await request(app).post(`${API}/admin/addons/addon-ott-plus/approve`).set(userB)).status).toBe(403);

    // C can reject/discard pending change -> live values untouched & back to APPROVED
    const rejectRes = await request(app)
      .post(`${API}/admin/addons/addon-ott-plus/reject`)
      .set(userC)
      .send({ reason: 'Discard draft rename' });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.pendingChanges).toBeNull();
    expect(rejectRes.body.data.price).toBe(199);
    expect(rejectRes.body.data.approvalStatus).toBe('APPROVED');
  });

  it('stages eligibility-rules changes on live approved plans instead of altering live item', async () => {
    const editor = tokenFor('rules-ed', 'rulesed@example.com', 'PRODUCT_ADMIN');
    const approver = tokenFor('rules-ap', 'rulesap@example.com', 'SUPERVISOR');

    const res = await request(app)
      .put(`${API}/admin/eligibility-rules/plan-post-999`)
      .set(editor)
      .send({ customerType: 'POSTPAID', minTenureMonths: 12, kycRequired: true });
    expect(res.status).toBe(200);
    // Live minTenureMonths was 6 — must stay 6 until approved!
    expect(res.body.data.eligibilityRules.minTenureMonths).toBe(6);
    expect(res.body.data.approvalStatus).toBe('PENDING_APPROVAL');
    expect(res.body.data.pendingChanges.eligibilityRules.minTenureMonths).toBe(12);

    // Clean up by rejecting
    const rej = await request(app).post(`${API}/admin/plans/plan-post-999/reject`).set(approver);
    expect(rej.status).toBe(200);
    expect(rej.body.data.eligibilityRules.minTenureMonths).toBe(6);
  });

  it('stages rollback changes on live approved plans instead of altering live item directly', async () => {
    const creator = tokenFor('rb-stage-c', 'rbsc@example.com', 'PRODUCT_ADMIN');
    const activator = tokenFor('rb-stage-act', 'rbsact@example.com', 'PRODUCT_ADMIN');
    const approver = tokenFor('rb-stage-a', 'rbsa@example.com', 'SUPERVISOR');

    const created = await request(app)
      .post(`${API}/admin/plans`)
      .set(creator)
      .send({ code: 'QA_RB_STAGE', name: 'RB Stage', type: 'PREPAID', price: 199, validityDays: 28 });
    const id = created.body.data.id as string;

    // Approve & activate v1 (199)
    expect((await request(app).post(`${API}/admin/plans/${id}/approve`).set(approver)).status).toBe(200);
    expect((await request(app).put(`${API}/admin/plans/${id}`).set(activator).send({ status: 'ACTIVE' })).status).toBe(200);
    // Stage & approve v2 (299) so live is 299 and v1 snapshot exists with 199
    expect((await request(app).put(`${API}/admin/plans/${id}`).set(creator).send({ price: 299 })).status).toBe(200);
    const afterV2 = await request(app).post(`${API}/admin/plans/${id}/approve`).set(approver);
    expect(afterV2.status).toBe(200);
    expect(afterV2.body.data.price).toBe(299);

    // Rollback to v1 (199) MUST stage pendingChanges instead of instantly altering live 299!
    const rbRes = await request(app)
      .post(`${API}/admin/plans/${id}/rollback/1`)
      .set(creator);
    expect(rbRes.status).toBe(200);
    expect(rbRes.body.data.price).toBe(299);
    expect(rbRes.body.data.approvalStatus).toBe('PENDING_APPROVAL');
    expect(rbRes.body.data.pendingChanges.price).toBe(199);

    // Creator cannot approve their own rollback
    expect((await request(app).post(`${API}/admin/plans/${id}/approve`).set(creator)).status).toBe(403);

    // Approver approves -> live becomes 199
    const applied = await request(app).post(`${API}/admin/plans/${id}/approve`).set(approver);
    expect(applied.status).toBe(200);
    expect(applied.body.data.price).toBe(199);
  });
});

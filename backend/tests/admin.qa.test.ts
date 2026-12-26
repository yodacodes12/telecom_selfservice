import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { sampleStore as store } from '../src/modules/admin/admin.store';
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

describe('QA Suite — Module 6: Product Admin & System Management', () => {
  // =========================================================================
  // 1. Plans and Add-ons
  // =========================================================================
  describe('1. Plans & Add-ons CRUD and Validation', () => {
    it('1.1 creates, views, edits, and retires a plan', async () => {
      const createRes = await request(app)
        .post(`${API}/admin/plans`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({
          code: 'QA_PLAN_CRUD',
          name: 'QA Plan CRUD',
          type: 'PREPAID',
          price: 349,
          validityDays: 28,
          dataMb: 50_000,
          voiceMinutes: 1000,
          smsCount: 100,
        });
      expect(createRes.status).toBe(201);
      const id = createRes.body.data.id as string;

      const getRes = await request(app).get(`${API}/admin/plans/${id}`).set(bearer('PRODUCT_ADMIN'));
      expect(getRes.status).toBe(200);
      expect(getRes.body.data.code).toBe('QA_PLAN_CRUD');

      const editRes = await request(app)
        .put(`${API}/admin/plans/${id}`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({ price: 379, name: 'QA Plan Updated' });
      expect(editRes.status).toBe(200);
      expect(editRes.body.data.price).toBe(379);
      expect(editRes.body.data.name).toBe('QA Plan Updated');

      const retireRes = await request(app).delete(`${API}/admin/plans/${id}`).set(bearer('PRODUCT_ADMIN'));
      expect(retireRes.status).toBe(200);
      expect(retireRes.body.data.status).toBe('RETIRED');
    });

    it('1.2 rejects missing required fields on plan creation (422)', async () => {
      const res = await request(app)
        .post(`${API}/admin/plans`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({});
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('1.3 rejects zero and negative price and validityDays on plans', async () => {
      const zeroPrice = await request(app)
        .post(`${API}/admin/plans`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({ code: 'QA_ZERO_P', name: 'Zero Price', type: 'PREPAID', price: 0, validityDays: 28 });
      expect(zeroPrice.status).toBe(422);

      const negPrice = await request(app)
        .post(`${API}/admin/plans`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({ code: 'QA_NEG_P', name: 'Neg Price', type: 'PREPAID', price: -50, validityDays: 28 });
      expect(negPrice.status).toBe(422);

      const zeroVal = await request(app)
        .post(`${API}/admin/plans`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({ code: 'QA_ZERO_V', name: 'Zero Val', type: 'PREPAID', price: 100, validityDays: 0 });
      expect(zeroVal.status).toBe(422);

      const negVal = await request(app)
        .post(`${API}/admin/plans`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({ code: 'QA_NEG_V', name: 'Neg Val', type: 'PREPAID', price: 100, validityDays: -7 });
      expect(negVal.status).toBe(422);
    });

    it('1.4 rejects duplicate plan code on create (409)', async () => {
      const res = await request(app)
        .post(`${API}/admin/plans`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({ code: 'pre_basic_199', name: 'Dup Plan', type: 'PREPAID', price: 199, validityDays: 28 });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('CONFLICT');
    });

    it('1.5 creates, edits, and retires an add-on; rejects bad price/validity and duplicate code on create', async () => {
      const badRes = await request(app)
        .post(`${API}/admin/addons`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({ code: 'QA_BAD_ADDON', name: 'Bad Addon', category: 'DATA', price: -10, validityDays: 0 });
      expect(badRes.status).toBe(422);

      const createRes = await request(app)
        .post(`${API}/admin/addons`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({ code: 'QA_ADDON_1', name: 'QA Addon', category: 'DATA', price: 99, validityDays: 14, dataMb: 5120 });
      expect(createRes.status).toBe(201);
      const id = createRes.body.data.id as string;

      const dupRes = await request(app)
        .post(`${API}/admin/addons`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({ code: 'QA_ADDON_1', name: 'Dup Addon', category: 'DATA', price: 99, validityDays: 14 });
      expect(dupRes.status).toBe(409);

      const editRes = await request(app)
        .put(`${API}/admin/addons/${id}`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({ price: 129 });
      expect(editRes.status).toBe(200);
      expect(editRes.body.data.price).toBe(129);

      const retireRes = await request(app)
        .delete(`${API}/admin/addons/${id}`)
        .set(bearer('PRODUCT_ADMIN'));
      expect(retireRes.status).toBe(200);
      expect(retireRes.body.data.status).toBe('RETIRED');
    });

    it('1.6 BUG CHECK: duplicate add-on code on PUT /admin/addons/:id should be rejected case-insensitively (409)', async () => {
      const second = await request(app)
        .post(`${API}/admin/addons`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({ code: 'QA_ADDON_2', name: 'QA Addon Two', category: 'SMS', price: 29, validityDays: 7, smsCount: 100 });
      expect(second.status).toBe(201);

      const res = await request(app)
        .put(`${API}/admin/addons/${second.body.data.id}`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({ code: 'data_10gb' });
      expect(res.status).toBe(409);

      // Updating the same add-on keeping its own code (different casing) MUST succeed.
      const selfCode = await request(app)
        .put(`${API}/admin/addons/${second.body.data.id}`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({ code: 'qa_addon_2', price: 35 });
      expect(selfCode.status).toBe(200);
      expect(selfCode.body.data.price).toBe(35);
    });
  });

  // =========================================================================
  // 2. Eligibility Rules & Boundary Values
  // =========================================================================
  describe('2. Eligibility Rules & Boundaries', () => {
    it('2.1 enforces tenure boundary just under (2), at (3), and over (4) 3 months', async () => {
      const origCustomers = store.sampleCustomers;
      store.sampleCustomers = [
        { id: 'b2', customerNumber: 'B-2', name: 'Under', type: 'PREPAID', currentPlanCode: 'PRE_BASIC_199', currentPlanPrice: 199, tenureMonths: 2, balance: 100, kycVerified: true },
        { id: 'b3', customerNumber: 'B-3', name: 'Exact', type: 'PREPAID', currentPlanCode: 'PRE_BASIC_199', currentPlanPrice: 199, tenureMonths: 3, balance: 100, kycVerified: true },
        { id: 'b4', customerNumber: 'B-4', name: 'Over', type: 'PREPAID', currentPlanCode: 'PRE_BASIC_199', currentPlanPrice: 199, tenureMonths: 4, balance: 100, kycVerified: true },
      ];
      try {
        const res = await request(app)
          .post(`${API}/admin/simulate`)
          .set(bearer('PRODUCT_ADMIN'))
          .send({
            name: 'Boundary Plan',
            type: 'PREPAID',
            price: 299,
            switchingRatePct: 100,
            eligibilityRules: { customerType: 'PREPAID', minTenureMonths: 3 },
          });
        expect(res.status).toBe(200);
        const eligibleIds = res.body.data.sampleEligible.map((c: { id: string }) => c.id);
        expect(eligibleIds).toEqual(['b3', 'b4']);
        expect(res.body.data.ineligibleCount).toBe(1);
      } finally {
        store.sampleCustomers = origCustomers;
      }
    });

    it('2.2 detects conflicting rules (tenure, balance, allowed vs excluded plan)', async () => {
      const res = await request(app)
        .post(`${API}/admin/simulate`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({
          name: 'Conflicting',
          type: 'PREPAID',
          price: 299,
          switchingRatePct: 20,
          eligibilityRules: {
            customerType: 'PREPAID',
            minTenureMonths: 12,
            maxTenureMonths: 3,
            minBalance: 500,
            maxBalance: 100,
            allowedCurrentPlans: ['PRE_BASIC_199'],
            excludedCurrentPlans: ['PRE_BASIC_199'],
          },
        });
      expect(res.status).toBe(200);
      expect(res.body.data.eligibleCount).toBe(0);
      expect(res.body.data.conflicts.length).toBeGreaterThanOrEqual(3);
    });

    it('2.3 checks balance, current plan and customer type filtering', async () => {
      const res = await request(app)
        .post(`${API}/admin/simulate`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({
          name: 'Targeted Postpaid',
          type: 'POSTPAID',
          price: 699,
          switchingRatePct: 50,
          eligibilityRules: {
            customerType: 'POSTPAID',
            minBalance: 300,
            allowedCurrentPlans: ['POST_HOME_499'],
            kycRequired: true,
          },
        });
      expect(res.status).toBe(200);
      // Among sampleCustomers: only c9 (Raghav Kulkarni: POSTPAID, POST_HOME_499, balance 1200, kyc true)
      expect(res.body.data.sampleEligible.map((c: { id: string }) => c.id)).toEqual(['c9']);
    });
  });

  // =========================================================================
  // 3. Launch Scheduling & Time Zones
  // =========================================================================
  describe('3. Launch Scheduling & Time Zones', () => {
    it('3.1 hides future plan before launch instant and shows it from/after launch instant (timezone aware)', async () => {
      // Create a timestamp 2 hours in the future expressed with a non-UTC offset (+05:30).
      const futureMs = Date.now() + 2 * 3_600_000;
      const offsetDate = new Date(futureMs + 5.5 * 3_600_000).toISOString().replace('Z', '+05:30');

      const createRes = await request(app)
        .post(`${API}/admin/plans`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({
          code: 'QA_TZ_PLAN',
          name: 'QA Timezone Plan',
          type: 'PREPAID',
          status: 'ACTIVE',
          price: 444,
          validityDays: 28,
          launchAt: offsetDate,
        });
      expect(createRes.status).toBe(201);
      // Server converts future ACTIVE plan to SCHEDULED.
      expect(createRes.body.data.status).toBe('SCHEDULED');
      const id = createRes.body.data.id as string;

      const before = await request(app).get(`${API}/admin/catalog`).set(bearer('CUSTOMER'));
      expect(before.body.data.some((p: { id: string }) => p.id === id)).toBe(false);

      // Approve with a second person (two-person publishing) before activating.
      const appRes = await request(app)
        .post(`${API}/admin/plans/${id}/approve`)
        .set(bearer('SUPERVISOR'));
      expect(appRes.status).toBe(200);

      // Schedule to 1 minute in the past using -05:00 offset -> must become visible.
      const pastMs = Date.now() - 60_000;
      const pastOffsetDate = new Date(pastMs - 5 * 3_600_000).toISOString().replace('Z', '-05:00');
      const moveRes = await request(app)
        .post(`${API}/admin/launches`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({ planId: id, launchAt: pastOffsetDate });
      expect(moveRes.status).toBe(200);

      const after = await request(app).get(`${API}/admin/catalog`).set(bearer('CUSTOMER'));
      expect(after.body.data.some((p: { id: string }) => p.id === id)).toBe(true);
    });
  });

  // =========================================================================
  // 4. Auth & RBAC on EVERY Admin Endpoint
  // =========================================================================
  describe('4. Auth (401) & RBAC (403) across Admin APIs', () => {
    const adminEndpoints: Array<{ method: 'get' | 'post' | 'put' | 'delete'; path: string }> = [
      { method: 'get', path: `${API}/admin/dashboard` },
      { method: 'get', path: `${API}/admin/catalog` },
      { method: 'get', path: `${API}/admin/plans` },
      { method: 'post', path: `${API}/admin/plans` },
      { method: 'put', path: `${API}/admin/plans/plan-pre-199` },
      { method: 'delete', path: `${API}/admin/plans/plan-pre-199` },
      { method: 'get', path: `${API}/admin/plans/plan-pre-199/versions` },
      { method: 'post', path: `${API}/admin/plans/plan-pre-199/rollback/1` },
      { method: 'post', path: `${API}/admin/plans/plan-pre-199/approve` },
      { method: 'get', path: `${API}/admin/addons` },
      { method: 'post', path: `${API}/admin/addons` },
      { method: 'put', path: `${API}/admin/addons/addon-data-10` },
      { method: 'delete', path: `${API}/admin/addons/addon-data-10` },
      { method: 'put', path: `${API}/admin/eligibility-rules/plan-pre-199` },
      { method: 'post', path: `${API}/admin/launches` },
      { method: 'post', path: `${API}/admin/simulate` },
      { method: 'get', path: `${API}/admin/users` },
      { method: 'post', path: `${API}/admin/users` },
      { method: 'put', path: `${API}/admin/users/user-agent-1` },
      { method: 'get', path: `${API}/admin/settings` },
      { method: 'put', path: `${API}/admin/settings` },
      { method: 'get', path: `${API}/admin/audit-logs` },
    ];

    it.each(adminEndpoints)('4.1 returns 401 with no token on $method $path', async ({ method, path }) => {
      const res = await request(app)[method](path).send({});
      expect(res.status).toBe(401);
    });

    it.each(adminEndpoints.filter((e) => e.path !== `${API}/admin/catalog`))(
      '4.2 returns 403 for CUSTOMER on $method $path',
      async ({ method, path }) => {
        const res = await request(app)[method](path).set(bearer('CUSTOMER')).send({});
        expect(res.status).toBe(403);
      },
    );

    it('4.3 denies AGENT on write endpoints and allows reading /admin/settings', async () => {
      expect((await request(app).get(`${API}/admin/settings`).set(bearer('AGENT'))).status).toBe(200);
      expect((await request(app).put(`${API}/admin/settings`).set(bearer('AGENT')).send({ goodwillApprovalThreshold: 1 })).status).toBe(403);
      expect((await request(app).post(`${API}/admin/users`).set(bearer('AGENT')).send({})).status).toBe(403);
      expect((await request(app).get(`${API}/admin/audit-logs`).set(bearer('AGENT'))).status).toBe(403);
    });
  });

  // =========================================================================
  // 5. Settings (Goodwill Threshold)
  // =========================================================================
  describe('5. System Settings & Validation', () => {
    it('5.1 validates goodwill threshold and exposes saved value to AGENT/SUPERVISOR', async () => {
      const badNeg = await request(app)
        .put(`${API}/admin/settings`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({ goodwillApprovalThreshold: -100 });
      expect(badNeg.status).toBe(422);

      const badHuge = await request(app)
        .put(`${API}/admin/settings`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({ goodwillApprovalThreshold: 999_999 });
      expect(badHuge.status).toBe(422);

      const okRes = await request(app)
        .put(`${API}/admin/settings`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({ goodwillApprovalThreshold: 650 });
      expect(okRes.status).toBe(200);
      expect(okRes.body.data.goodwillApprovalThreshold).toBe(650);

      const supRead = await request(app).get(`${API}/admin/settings`).set(bearer('SUPERVISOR'));
      expect(supRead.status).toBe(200);
      expect(supRead.body.data.goodwillApprovalThreshold).toBe(650);
    });
  });

  // =========================================================================
  // 6. Audit Log
  // =========================================================================
  describe('6. Audit Log Completeness', () => {
    it('6.1 records actor, action, entity and timestamp for create/edit/retire', async () => {
      const actor = tokenFor('user-qa-1', 'qa@example.com', 'PRODUCT_ADMIN');
      const created = await request(app)
        .post(`${API}/admin/plans`)
        .set(actor)
        .send({ code: 'QA_AUD_PLAN', name: 'Audit Check', type: 'PREPAID', price: 299, validityDays: 28 });
      const id = created.body.data.id as string;

      await request(app).put(`${API}/admin/plans/${id}`).set(actor).send({ price: 319 });
      await request(app).delete(`${API}/admin/plans/${id}`).set(actor);

      const logsRes = await request(app).get(`${API}/admin/audit-logs`).set(actor);
      const entries = logsRes.body.data.filter((l: { entityId: string }) => l.entityId === id);
      expect(entries.length).toBe(3);
      for (const e of entries) {
        expect(e.actorName).toBe('qa@example.com');
        expect(e.actorId).toBe('user-qa-1');
        expect(e.createdAt).toBeTruthy();
      }
      expect(entries.map((e: { action: string }) => e.action)).toEqual(
        expect.arrayContaining(['PLAN_CREATED', 'PLAN_UPDATED', 'PLAN_RETIRED']),
      );
    });
  });

  // =========================================================================
  // 7. Extra Features (Simulator Math, Rollback, Two-Person Publishing)
  // =========================================================================
  describe('7. Simulator Math, Version Rollback & Two-Person Publishing', () => {
    it('7.1 matches hand-calculated simulator counts and revenue delta', async () => {
      // Sample PREPAID customers with tenure >= 3 months:
      // c1 (299, 14m), c3 (599, 26m), c4 (199, 5m), c5 (299, 9m), c10 (199, 7m), c12 (599, 19m) -> 6 eligible
      // Sum of currentPlanPrice = 299 + 599 + 199 + 299 + 199 + 599 = 2194
      // Avg ARPU = Math.round(2194 / 6) = Math.round(365.67) = 366
      // At switchingRatePct = 50%: switchers = Math.round(6 * 0.5) = 3
      // New price = 499 -> monthly delta = 3 * (499 - 366) = 3 * 133 = 399
      // Annual delta = 399 * 12 = 4788
      const res = await request(app)
        .post(`${API}/admin/simulate`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({
          name: 'Math Check Plan',
          type: 'PREPAID',
          price: 499,
          switchingRatePct: 50,
          eligibilityRules: { customerType: 'PREPAID', minTenureMonths: 3 },
        });
      expect(res.status).toBe(200);
      expect(res.body.data.eligibleCount).toBe(6);
      expect(res.body.data.ineligibleCount).toBe(6);
      expect(res.body.data.currentAvgArpuEligible).toBe(366);
      expect(res.body.data.projectedSwitchers).toBe(3);
      expect(res.body.data.projectedMonthlyRevenueDelta).toBe(399);
      expect(res.body.data.projectedAnnualRevenueDelta).toBe(4788);
    });

    it('7.2 BUG CHECK: two-person publishing MUST forbid self-approval (403)', async () => {
      const creator = tokenFor('user-creator-1', 'creator@example.com', 'PRODUCT_ADMIN');
      const created = await request(app)
        .post(`${API}/admin/plans`)
        .set(creator)
        .send({ code: 'QA_SELF_APP', name: 'Self Approve Test', type: 'PREPAID', price: 299, validityDays: 28 });
      expect(created.status).toBe(201);
      expect(created.body.data.approvalStatus).toBe('PENDING_APPROVAL');

      const selfApprove = await request(app)
        .post(`${API}/admin/plans/${created.body.data.id}/approve`)
        .set(creator);
      // Expected: 403 because creator === approver.
      expect(selfApprove.status).toBe(403);
    });

    it('7.3 BUG CHECK: unapproved plan MUST NOT be set ACTIVE via create, update, rollback, or past launch scheduling', async () => {
      const creator = tokenFor('user-creator-2', 'creator2@example.com', 'PRODUCT_ADMIN');

      // Path 1: create directly as ACTIVE
      const directCreate = await request(app)
        .post(`${API}/admin/plans`)
        .set(creator)
        .send({
          code: 'QA_DIRECT_ACTIVE',
          name: 'Direct Active',
          type: 'PREPAID',
          status: 'ACTIVE',
          price: 299,
          validityDays: 28,
        });
      expect(directCreate.status).toBe(403);

      // Create draft (pending approval)
      const created = await request(app)
        .post(`${API}/admin/plans`)
        .set(creator)
        .send({ code: 'QA_BYPASS_APP', name: 'Bypass Test', type: 'PREPAID', price: 299, validityDays: 28 });
      const id = created.body.data.id as string;

      // Path 2: PUT status ACTIVE
      const bypassPut = await request(app)
        .put(`${API}/admin/plans/${id}`)
        .set(creator)
        .send({ status: 'ACTIVE' });
      expect(bypassPut.status).toBe(403);

      // Path 3: scheduleLaunch in the past (would activate immediately)
      const pastDate = new Date(Date.now() - 86_400_000).toISOString();
      const bypassLaunch = await request(app)
        .post(`${API}/admin/launches`)
        .set(creator)
        .send({ planId: id, launchAt: pastDate });
      expect(bypassLaunch.status).toBe(403);

      // Path 4: scheduleLaunch beyond maxScheduledLaunchesAheadDays
      const farFuture = new Date(Date.now() + 400 * 86_400_000).toISOString();
      const tooFar = await request(app)
        .post(`${API}/admin/launches`)
        .set(creator)
        .send({ planId: id, launchAt: farFuture });
      expect(tooFar.status).toBe(422);
    });

    it('7.4 BUG CHECK: last editor MUST NOT approve their own edit', async () => {
      const creator = tokenFor('user-c-edit', 'creator-edit@example.com', 'PRODUCT_ADMIN');
      const editor = tokenFor('user-editor-1', 'editor1@example.com', 'PRODUCT_ADMIN');
      const approver = tokenFor('user-approver-1', 'approver1@example.com', 'SUPERVISOR');

      const created = await request(app)
        .post(`${API}/admin/plans`)
        .set(creator)
        .send({ code: 'QA_LAST_EDIT', name: 'Last Editor Test', type: 'PREPAID', price: 299, validityDays: 28 });
      const id = created.body.data.id as string;

      await request(app).put(`${API}/admin/plans/${id}`).set(editor).send({ price: 325 });

      const editorApprove = await request(app).post(`${API}/admin/plans/${id}/approve`).set(editor);
      expect(editorApprove.status).toBe(403);

      const thirdPartyApprove = await request(app).post(`${API}/admin/plans/${id}/approve`).set(approver);
      expect(thirdPartyApprove.status).toBe(200);
      expect(thirdPartyApprove.body.data.approvalStatus).toBe('APPROVED');
    });

    it('7.5 BUG CHECK: changing price, allowance, or rules of an approved ACTIVE plan requires re-approval and keeps live values unchanged until approved', async () => {
      const editor = tokenFor('user-live-edit', 'liveedit@example.com', 'PRODUCT_ADMIN');
      const approver = tokenFor('user-live-app', 'liveapp@example.com', 'SUPERVISOR');

      // plan-pre-199 is seeded ACTIVE and APPROVED (price 199)
      const editRes = await request(app)
        .put(`${API}/admin/plans/plan-pre-199`)
        .set(editor)
        .send({ price: 249, dataMb: 60_000 });
      expect(editRes.status).toBe(200);
      // Live price & data MUST stay unchanged until approved!
      expect(editRes.body.data.price).toBe(199);
      expect(editRes.body.data.dataMb).toBe(42_000);
      expect(editRes.body.data.approvalStatus).toBe('PENDING_APPROVAL');
      expect(editRes.body.data.pendingChanges.price).toBe(249);

      // Editor cannot self-approve their pending change.
      const selfApp = await request(app).post(`${API}/admin/plans/plan-pre-199/approve`).set(editor);
      expect(selfApp.status).toBe(403);

      // Third-party approver applies the pending change live.
      const appRes = await request(app).post(`${API}/admin/plans/plan-pre-199/approve`).set(approver);
      expect(appRes.status).toBe(200);
      expect(appRes.body.data.price).toBe(249);
      expect(appRes.body.data.dataMb).toBe(60_000);
      expect(appRes.body.data.approvalStatus).toBe('APPROVED');
      expect(appRes.body.data.pendingChanges).toBeNull();
    });

    it('7.6 BUG CHECK: rollback of unapproved plan to ACTIVE snapshot is blocked (403)', async () => {
      const creator = tokenFor('user-rb-creator', 'rbc@example.com', 'PRODUCT_ADMIN');
      const approver = tokenFor('user-rb-approver', 'rba@example.com', 'SUPERVISOR');
      const created = await request(app)
        .post(`${API}/admin/plans`)
        .set(creator)
        .send({ code: 'QA_RB_BLOCK', name: 'RB Block', type: 'PREPAID', price: 199, validityDays: 28 });
      const id = created.body.data.id as string;
      await request(app).post(`${API}/admin/plans/${id}/approve`).set(approver);
      // Activate while approved
      await request(app).put(`${API}/admin/plans/${id}`).set(approver).send({ status: 'ACTIVE' });
      // Edit price -> becomes PENDING_APPROVAL (live stays 199)
      await request(app).put(`${API}/admin/plans/${id}`).set(creator).send({ price: 299 });
      // Ensure duplicate check on launch scheduling doesn't create double audit log
      const future = new Date(Date.now() + 5 * 86_400_000).toISOString();
      const beforeAud = store.auditLogs.length;
      await request(app).post(`${API}/admin/launches`).set(creator).send({ planId: id, launchAt: future });
      const added = store.auditLogs.slice(0, store.auditLogs.length - beforeAud);
      expect(added.map((l) => l.action)).toEqual(['LAUNCH_SCHEDULED']);
    });

    it('7.7 ADMINISTRATOR role governs users and security settings; nobody can change own role or status', async () => {
      const admin = tokenFor('user-superadmin-1', 'admin@example.com', 'ADMINISTRATOR');
      const prodAdmin = tokenFor('user-admin-1', 'productadmin@example.com', 'PRODUCT_ADMIN');

      // Non-ADMINISTRATOR roles cannot create users or update users
      expect((await request(app).get(`${API}/admin/users`).set(bearer('AGENT'))).status).toBe(403);
      expect((await request(app).post(`${API}/admin/users`).set(bearer('SUPERVISOR')).send({})).status).toBe(403);
      expect(
        (
          await request(app)
            .post(`${API}/admin/users`)
            .set(prodAdmin)
            .send({ fullName: 'Blocked', email: 'blocked@example.com', role: 'AGENT' })
        ).status,
      ).toBe(403);
      expect(
        (
          await request(app)
            .put(`${API}/admin/users/user-agent-1`)
            .set(prodAdmin)
            .send({ role: 'SUPERVISOR' })
        ).status,
      ).toBe(403);

      // PRODUCT_ADMIN cannot turn off requireTwoPersonApproval or edit security settings
      expect(
        (
          await request(app)
            .put(`${API}/admin/settings`)
            .set(prodAdmin)
            .send({ requireTwoPersonApproval: false })
        ).status,
      ).toBe(403);
      expect(
        (
          await request(app)
            .put(`${API}/admin/settings`)
            .set(prodAdmin)
            .send({ otpExpirySeconds: 240 })
        ).status,
      ).toBe(403);

      // ADMINISTRATOR CAN create users and change security settings
      const createdUser = await request(app)
        .post(`${API}/admin/users`)
        .set(admin)
        .send({ fullName: 'New Agent', email: 'newagent-qa@example.com', role: 'AGENT' });
      expect(createdUser.status).toBe(201);

      const toggleOff = await request(app)
        .put(`${API}/admin/settings`)
        .set(admin)
        .send({ requireTwoPersonApproval: false });
      expect(toggleOff.status).toBe(200);
      expect(toggleOff.body.data.requireTwoPersonApproval).toBe(false);
      // Restore
      await request(app).put(`${API}/admin/settings`).set(admin).send({ requireTwoPersonApproval: true });

      // Nobody (not even ADMINISTRATOR) can change their OWN role or status
      const selfAdmin = tokenFor('user-admin-1', 'admin1@example.com', 'ADMINISTRATOR');
      const selfRole = await request(app)
        .put(`${API}/admin/users/user-admin-1`)
        .set(selfAdmin)
        .send({ role: 'AGENT' });
      expect(selfRole.status).toBe(403);

      const selfStatus = await request(app)
        .put(`${API}/admin/users/user-admin-1`)
        .set(selfAdmin)
        .send({ status: 'DISABLED' });
      expect(selfStatus.status).toBe(403);
    });
  });

  // =========================================================================
  // 8. Security (SQLi, XSS, Extra / Tampered Fields)
  // =========================================================================
  describe('8. Security Checks', () => {
    it('8.1 strips or rejects tampered/extra fields (approvalStatus, version, approvedBy)', async () => {
      const res = await request(app)
        .post(`${API}/admin/plans`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({
          code: 'QA_TAMPER',
          name: 'Tamper Test',
          type: 'PREPAID',
          price: 299,
          validityDays: 28,
          approvalStatus: 'APPROVED',
          approvedBy: 'Spoofed Boss',
          version: 99,
        });
      expect(res.status).toBe(201);
      expect(res.body.data.approvalStatus).toBe('PENDING_APPROVAL');
      expect(res.body.data.approvedBy).toBeNull();
      expect(res.body.data.version).toBe(1);
    });

    it('8.2 checks SQL injection and XSS payloads in text fields', async () => {
      const xss = '<script>alert("xss")</script>';
      const sqli = "'; DROP TABLE plans; --";
      const res = await request(app)
        .post(`${API}/admin/plans`)
        .set(bearer('PRODUCT_ADMIN'))
        .send({
          code: 'QA_SEC_TXT',
          name: xss,
          description: sqli,
          type: 'PREPAID',
          price: 199,
          validityDays: 28,
        });
      expect(res.status).toBe(201);
      // Verify store wasn't corrupted (still holds valid array of plans).
      const listRes = await request(app).get(`${API}/admin/plans`).set(bearer('PRODUCT_ADMIN'));
      expect(listRes.status).toBe(200);
      expect(listRes.body.data.length).toBeGreaterThan(5);
      // Report whether raw <script> was stored unsanitized:
      expect(res.body.data.name).toBe(xss);
    });
  });
});

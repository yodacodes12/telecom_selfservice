import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { API, app, sampleBearer as bearer } from './helpers';

describe('Module 6: Product Admin & System Management', () => {
  it('rejects non-admin roles from admin write operations', async () => {
    const customerRes = await request(app)
      .put(`${API}/admin/settings`)
      .set(bearer('CUSTOMER'))
      .send({ goodwillApprovalThreshold: 999 });
    expect(customerRes.status).toBe(403);

    const agentRes = await request(app)
      .post(`${API}/admin/addons`)
      .set(bearer('AGENT'))
      .send({ code: 'NOPE', name: 'Blocked', category: 'DATA', price: 10, validityDays: 7 });
    expect(agentRes.status).toBe(403);
  });

  it('hides future-dated plans from catalog until launch date arrives (AC-07)', async () => {
    const futureDate = new Date(Date.now() + 7 * 86_400_000).toISOString();
    const createRes = await request(app)
      .post(`${API}/admin/plans`)
      .set(bearer('PRODUCT_ADMIN'))
      .send({
        code: 'TEST_FUTURE_777',
        name: 'Future Launch 777',
        type: 'PREPAID',
        status: 'SCHEDULED',
        price: 777,
        validityDays: 28,
        dataMb: 50_000,
        launchAt: futureDate,
      });
    expect(createRes.status).toBe(201);
    const planId = createRes.body.data.id as string;

    const beforeCatalog = await request(app).get(`${API}/admin/catalog`).set(bearer('CUSTOMER'));
    expect(beforeCatalog.status).toBe(200);
    expect(beforeCatalog.body.data.some((p: { id: string }) => p.id === planId)).toBe(false);

    // Approve with a second person (two-person publishing) before activating via past launch date.
    const approveRes = await request(app)
      .post(`${API}/admin/plans/${planId}/approve`)
      .set(bearer('SUPERVISOR'));
    expect(approveRes.status).toBe(200);

    // Move launch date to the past -> plan now appears in catalog.
    const pastDate = new Date(Date.now() - 86_400_000).toISOString();
    const schedRes = await request(app)
      .post(`${API}/admin/launches`)
      .set(bearer('PRODUCT_ADMIN'))
      .send({ planId, launchAt: pastDate });
    expect(schedRes.status).toBe(200);

    const afterCatalog = await request(app).get(`${API}/admin/catalog`).set(bearer('CUSTOMER'));
    expect(afterCatalog.body.data.some((p: { id: string }) => p.id === planId)).toBe(true);
  });

  it('exposes updated goodwill approval threshold to Module 5 roles (FR-12, AC-08)', async () => {
    const updateRes = await request(app)
      .put(`${API}/admin/settings`)
      .set(bearer('PRODUCT_ADMIN'))
      .send({ goodwillApprovalThreshold: 750 });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.goodwillApprovalThreshold).toBe(750);

    const agentRead = await request(app).get(`${API}/admin/settings`).set(bearer('AGENT'));
    expect(agentRead.status).toBe(200);
    expect(agentRead.body.data.goodwillApprovalThreshold).toBe(750);
  });

  it('records create, edit and retire actions in the audit log', async () => {
    const createRes = await request(app)
      .post(`${API}/admin/plans`)
      .set(bearer('PRODUCT_ADMIN'))
      .send({
        code: 'AUDIT_PLAN_1',
        name: 'Audit Plan',
        type: 'POSTPAID',
        price: 555,
        validityDays: 30,
      });
    expect(createRes.status).toBe(201);
    const id = createRes.body.data.id as string;

    await request(app)
      .put(`${API}/admin/plans/${id}`)
      .set(bearer('PRODUCT_ADMIN'))
      .send({ price: 599, reason: 'Price adjustment' });

    await request(app).delete(`${API}/admin/plans/${id}`).set(bearer('PRODUCT_ADMIN'));

    const auditRes = await request(app).get(`${API}/admin/audit-logs`).set(bearer('PRODUCT_ADMIN'));
    expect(auditRes.status).toBe(200);
    const planLogs = auditRes.body.data.filter((l: { entityId: string }) => l.entityId === id);
    const actions = planLogs.map((l: { action: string }) => l.action);
    expect(actions).toContain('PLAN_CREATED');
    expect(actions).toContain('PLAN_UPDATED');
    expect(actions).toContain('PLAN_RETIRED');
  });

  it('supports plan version history and rollback', async () => {
    const createRes = await request(app)
      .post(`${API}/admin/plans`)
      .set(bearer('PRODUCT_ADMIN'))
      .send({
        code: 'VER_PLAN_1',
        name: 'Versioned Plan',
        type: 'PREPAID',
        price: 250,
        validityDays: 28,
      });
    const id = createRes.body.data.id as string;

    const editRes = await request(app)
      .put(`${API}/admin/plans/${id}`)
      .set(bearer('PRODUCT_ADMIN'))
      .send({ price: 320 });
    expect(editRes.body.data.price).toBe(320);

    const rollbackRes = await request(app)
      .post(`${API}/admin/plans/${id}/rollback/1`)
      .set(bearer('PRODUCT_ADMIN'));
    expect(rollbackRes.status).toBe(200);
    expect(rollbackRes.body.data.price).toBe(250);
  });

  it('reports unsatisfiable / conflicting rules in the launch simulator', async () => {
    const simRes = await request(app)
      .post(`${API}/admin/simulate`)
      .set(bearer('PRODUCT_ADMIN'))
      .send({
        name: 'Conflict Plan',
        type: 'PREPAID',
        price: 399,
        switchingRatePct: 20,
        eligibilityRules: {
          customerType: 'PREPAID',
          minTenureMonths: 24,
          maxTenureMonths: 6,
          minBalance: 500,
          maxBalance: 100,
        },
      });
    expect(simRes.status).toBe(200);
    expect(simRes.body.data.eligibleCount).toBe(0);
    expect(simRes.body.data.conflicts.length).toBeGreaterThanOrEqual(2);
  });
});

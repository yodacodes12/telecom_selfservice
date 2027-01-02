import { randomInt } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { API, app, bearer, tokenFor } from './helpers';
import { prisma } from '../src/config/prisma';
import { buildMeter, nextBillDate, usageLevel } from '../src/modules/usage/usage.service';

const DAY = 24 * 60 * 60 * 1000;
const summaryUrl = (id: string) => `${API}/usage/connections/${id}/summary`;

describe('Usage meter maths', () => {
  it('uses 80% and 100% as the default alert levels', () => {
    expect(usageLevel(79)).toBe('NORMAL');
    expect(usageLevel(80)).toBe('WARNING');
    expect(usageLevel(99)).toBe('WARNING');
    expect(usageLevel(100)).toBe('EXHAUSTED');
    expect(usageLevel(null)).toBe('NORMAL');
  });

  it('respects custom thresholds', () => {
    expect(usageLevel(60, [50, 90])).toBe('WARNING');
    expect(usageLevel(90, [50, 90])).toBe('EXHAUSTED');
    expect(usageLevel(40, [50, 90])).toBe('NORMAL');
  });

  it('computes remaining and percent, and caps overuse at 100%', () => {
    expect(buildMeter('DATA', 8192, 10240, false)).toMatchObject({
      used: 8192,
      total: 10240,
      remaining: 2048,
      percent: 80,
      level: 'WARNING',
      unit: 'MB',
    });
    expect(buildMeter('SMS', 130, 100, false)).toMatchObject({
      remaining: 0,
      percent: 100,
      level: 'EXHAUSTED',
    });
  });

  it('treats unlimited and missing allowances as having no percent', () => {
    expect(buildMeter('VOICE', 45, null, true)).toMatchObject({
      total: null,
      remaining: null,
      percent: null,
      unlimited: true,
      level: 'NORMAL',
    });
    expect(buildMeter('DATA', 10, null, false)).toMatchObject({ percent: null, unlimited: false });
    expect(buildMeter('DATA', 10, 0, false).percent).toBeNull();
  });

  it('finds the next postpaid bill date after today', () => {
    const now = new Date(2027, 0, 10, 12);
    expect(nextBillDate(5, now)).toEqual(new Date(2027, 1, 5));
    expect(nextBillDate(15, now)).toEqual(new Date(2027, 0, 15));
    expect(nextBillDate(10, new Date(2027, 0, 10, 0, 0, 0, 0))).toEqual(new Date(2027, 1, 10));
  });
});

describe('GET /usage/connections/:id/summary', () => {
  let customerId: string;
  let otherConnectionId: string;
  let accountId: string;
  let planId: string;
  const created: string[] = [];

  const customerAuth = () => ({
    Authorization: `Bearer ${tokenFor('CUSTOMER', { customerId })}`,
  });

  async function fixtureLine(options: {
    plan?: boolean;
    dataUsedPct?: number;
    voice?: number;
    sms?: number;
  }) {
    const msisdn = `+9179${randomInt(10000000, 99999999)}`;
    const line = await prisma.connection.create({
      data: {
        msisdn,
        iccid: `8991${randomInt(100000000, 999999999)}${randomInt(100000, 999999)}`,
        accountId,
        type: 'PREPAID',
        status: 'ACTIVE',
        nickname: 'Test line',
      },
    });
    created.push(line.id);
    const startsAt = new Date(Date.now() - 5 * DAY);
    if (options.plan !== false) {
      const sub = await prisma.subscription.create({
        data: {
          connectionId: line.id,
          planId,
          status: 'ACTIVE',
          startsAt,
          endsAt: new Date(startsAt.getTime() + 28 * DAY),
        },
      });
      if (options.dataUsedPct !== undefined) {
        await prisma.usageBucket.create({
          data: {
            connectionId: line.id,
            subscriptionId: sub.id,
            usageType: 'DATA',
            totalUnits: 10240,
            usedUnits: Math.round((10240 * options.dataUsedPct) / 100),
            periodStart: startsAt,
            periodEnd: new Date(startsAt.getTime() + 28 * DAY),
          },
        });
      }
    }
    const records = [
      { usageType: 'VOICE' as const, units: options.voice ?? 0 },
      { usageType: 'SMS' as const, units: options.sms ?? 0 },
      // Before the plan started: must not count toward this period.
      { usageType: 'SMS' as const, units: 999, occurredAt: new Date(Date.now() - 40 * DAY) },
    ].filter((r) => r.units > 0);
    await prisma.usageRecord.createMany({
      data: records.map((r, i) => ({
        connectionId: line.id,
        usageType: r.usageType,
        units: BigInt(r.units),
        occurredAt: r.occurredAt ?? new Date(Date.now() - DAY),
        sourceRef: `TEST-${msisdn}-${i}`,
      })),
    });
    return line.id;
  }

  beforeAll(async () => {
    const customer = await prisma.customer.findFirstOrThrow({
      where: { email: 'customer1@example.com' },
      include: { accounts: true },
    });
    customerId = customer.id;
    accountId = customer.accounts.find((a) => a.type === 'PREPAID')?.id ?? customer.accounts[0].id;
    const other = await prisma.connection.findFirstOrThrow({
      where: { account: { customerId: { not: customerId } } },
    });
    otherConnectionId = other.id;
    const plan = await prisma.plan.findFirstOrThrow({
      where: { type: 'PREPAID', voiceMinutes: null, smsCount: { not: null } },
    });
    planId = plan.id;
  });

  afterAll(async () => {
    await prisma.connection.deleteMany({ where: { id: { in: created } } });
  });

  it('returns balance, plan, validity and all three meters for my line', async () => {
    const id = await fixtureLine({ dataUsedPct: 50, voice: 45, sms: 10 });
    const res = await request(app).get(summaryUrl(id)).set(customerAuth());
    expect(res.status).toBe(200);
    const s = res.body.data;
    expect(s.connection).toMatchObject({ id, type: 'PREPAID', status: 'ACTIVE' });
    expect(typeof s.account.balance).toBe('number');
    expect(s.account.nextBillDate).toBeNull();
    expect(s.plan).toMatchObject({ id: planId });
    expect(s.validity.daysLeft).toBe(23);
    expect(s.alertThresholds).toEqual([80, 100]);
    const meter = (type: string) => s.usage.find((u: { type: string }) => u.type === type);
    expect(meter('DATA')).toMatchObject({ used: 5120, total: 10240, percent: 50, level: 'NORMAL' });
    expect(meter('VOICE')).toMatchObject({ used: 45, unlimited: true, percent: null });
    // Only usage inside the current plan period counts (the 999 SMS are older).
    expect(meter('SMS').used).toBe(10);
  });

  it('flags 80% as a warning and 100% as exhausted', async () => {
    const warn = await fixtureLine({ dataUsedPct: 85 });
    const full = await fixtureLine({ dataUsedPct: 100 });
    const level = async (id: string) =>
      (await request(app).get(summaryUrl(id)).set(customerAuth())).body.data.usage[0];
    expect(await level(warn)).toMatchObject({ type: 'DATA', percent: 85, level: 'WARNING' });
    expect(await level(full)).toMatchObject({ percent: 100, remaining: 0, level: 'EXHAUSTED' });
  });

  it('shows usage without allowances when the line has no active plan', async () => {
    const id = await fixtureLine({ plan: false, sms: 3 });
    const s = (await request(app).get(summaryUrl(id)).set(customerAuth())).body.data;
    expect(s.plan).toBeNull();
    expect(s.validity).toBeNull();
    expect(s.usage.every((u: { total: null }) => u.total === null)).toBe(true);
    expect(s.usage.find((u: { type: string }) => u.type === 'SMS').used).toBe(3);
  });

  it("hides other customers' lines behind 404", async () => {
    const res = await request(app).get(summaryUrl(otherConnectionId)).set(customerAuth());
    expect(res.status).toBe(404);
  });

  it('lets care agents and supervisors view any line', async () => {
    for (const role of ['AGENT', 'SUPERVISOR'] as const) {
      const res = await request(app).get(summaryUrl(otherConnectionId)).set(bearer(role));
      expect(res.status).toBe(200);
    }
  });

  it('blocks admins and customers without a profile', async () => {
    expect(
      (await request(app).get(summaryUrl(otherConnectionId)).set(bearer('PRODUCT_ADMIN'))).status,
    ).toBe(403);
    expect(
      (await request(app).get(summaryUrl(otherConnectionId)).set(bearer('CUSTOMER'))).status,
    ).toBe(403);
  });

  it('validates the connection id and requires a login', async () => {
    expect((await request(app).get(summaryUrl('not-a-uuid')).set(customerAuth())).status).toBe(422);
    expect(
      (
        await request(app)
          .get(summaryUrl('00000000-0000-4000-8000-000000000000'))
          .set(customerAuth())
      ).status,
    ).toBe(404);
    expect((await request(app).get(summaryUrl(otherConnectionId))).status).toBe(401);
  });
});

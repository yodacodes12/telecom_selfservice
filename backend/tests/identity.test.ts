import { randomInt, randomUUID } from 'node:crypto';
import request from 'supertest';
import { expect, it, afterAll, vi } from 'vitest';
import { API, app, bearer } from './helpers';
import { prisma } from '../src/config/prisma';

import { integrations } from '../src/integrations';

const sms = vi.spyOn(integrations.sms, 'send');
const sent = new Map<string, string[]>();
const codes = (data: { challengeId: string }) => sent.get(data.challengeId)!;
const phone = '+917' + randomInt(100000000, 999999999);
const email = randomUUID() + '@example.com';
const registration = {
  phone,
  email,
  firstName: 'Test',
  lastName: 'Customer',
  type: 'PREPAID',
  purpose: 'register',
};
const post = async (path: string, body: object, token?: string) => {
  const req = request(app).post(API + '/auth/' + path);
  if (token) req.set('Authorization', 'Bearer ' + token);
  const start = sms.mock.calls.length;
  const response = await req.send(body);
  if (path.endsWith('/request') && response.status === 200) {
    const data = response.body.data;
    expect(Object.keys(data).sort()).toEqual([
      'challengeId',
      'delivery',
      'expiresAt',
      'maskedPhone',
    ]);
    sent.set(
      data.challengeId,
      sms.mock.calls.slice(start).map(([message]) => message.body.match(/\b\d{6}\b/)![0]),
    );
  }
  return response;
};
const verify = (data: { challengeId: string }, token?: string, code = codes(data)[0]) =>
  post(
    token ? 'account/verify' : 'otp/verify',
    { challengeId: data.challengeId, code, primaryCode: codes(data)[1] },
    token,
  );
afterAll(async () => {
  sms.mockRestore();
  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    await prisma.auditLog.deleteMany({ where: { actorId: user.id } });
    await prisma.customer.deleteMany({ where: { userId: user.id } });
    await prisma.user.delete({ where: { id: user.id } });
  }
  await prisma.verification.deleteMany({ where: { identity: phone } });
  await prisma.$disconnect();
});
it('enforces expiry, resend delay, attempt limits and timed recovery', async () => {
  const req = () => post('otp/request', registration);
  const first = (await req()).body.data;
  expect(codes(first)[0]).toMatch(/^\d{6}$/);
  expect((await req()).status).toBe(429);
  const where = { identity: phone };
  await prisma.verification.update({ where, data: { expiresAt: new Date(0), sentAt: null } });
  expect((await verify(first)).status).toBe(400);
  const second = (await req()).body.data;
  expect((await verify(first)).status).toBe(400);
  const wrong = (code: string) => (code === '000000' ? '111111' : '000000');
  expect((await verify(second, undefined, wrong(codes(second)[0]))).status).toBe(400);
  await prisma.verification.update({ where, data: { sentAt: null } });
  const third = (await req()).body.data;
  expect((await verify(third, undefined, wrong(codes(third)[0]))).status).toBe(400);
  expect((await verify(third, undefined, wrong(codes(third)[0]))).status).toBe(429);
  expect((await req()).body.error.code).toBe('ACCOUNT_LOCKED');
  await prisma.verification.update({ where, data: { lockedUntil: new Date(0), sentAt: null } });
});
it('registers once, edits the profile, verifies a second line and requires an alternate for SIM requests', async () => {
  const issued = await post('otp/request', registration);
  expect(issued.status).toBe(200);
  const results = await Promise.all([verify(issued.body.data), verify(issued.body.data)]);
  expect(results.map((r) => r.status).sort()).toEqual([200, 400]);
  const { token, user } = results.find((r) => r.status === 200)!.body.data;
  expect(user.role).toBe('CUSTOMER');
  const auth = { Authorization: 'Bearer ' + token };
  const path = API + '/customers/me';
  expect((await request(app).patch(path).set(auth).send({ alternatePhone: phone })).status).toBe(
    422,
  );
  const profile = (await request(app).patch(path).set(auth).send({ city: 'Chennai' })).body.data;
  expect(profile.city).toBe('Chennai');
  const account = profile.accounts[0];
  const sim = { purpose: 'sim', connectionId: account.connections[0].id };
  const issue = (body: object) => post('account/request', body, token);
  expect((await issue(sim)).status).toBe(400);
  const alternate = (await issue({ purpose: 'alternate', phone: '8000000023' })).body.data;
  expect((await verify(alternate)).status).toBe(403);
  expect(
    (
      await post(
        'account/verify',
        { challengeId: alternate.challengeId, code: codes(alternate)[0] },
        token,
      )
    ).status,
  ).toBe(400);
  expect((await verify(alternate, token)).status).toBe(200);
  const link = {
    purpose: 'link',
    phone: '8' + randomInt(100000000, 999999999),
    accountId: account.id,
  };
  expect((await issue({ ...link, accountId: randomUUID() })).status).toBe(403);
  expect((await verify((await issue(link)).body.data, token)).status).toBe(200);
  expect(
    (
      await request(app)
        .get(API + '/connections/mine')
        .set(auth)
    ).body.data,
  ).toHaveLength(2);
  const issuedSim = (await issue(sim)).body.data;
  expect(issuedSim.maskedPhone).toContain('0023');
  expect((await verify(issuedSim, token)).body.data.requestNumber).toMatch(/^SIM-/);
  expect((await issue(sim)).status).toBe(409);
  expect(
    (
      await request(app)
        .post(API + '/auth/account/request')
        .set(bearer('AGENT'))
        .send(sim)
    ).status,
  ).toBe(403);
  const lost = { purpose: 'lost', phone, alternate: '8000000023' };
  expect((await post('otp/request', { ...lost, alternate: '8000000024' })).status).toBe(400);
  expect((await post('otp/request', lost)).status).toBe(409);
  await prisma.serviceRequest.updateMany({
    where: { customerId: profile.id },
    data: { status: 'CLOSED' },
  });
  const replacement = await verify((await post('otp/request', lost)).body.data);
  expect(replacement.body.data.requestNumber).toMatch(/^SIM-/);
  expect(replacement.body.data).not.toHaveProperty('token');
  const login = (await post('otp/request', { phone })).body.data;
  expect((await verify(login)).body.data.user.id).toBe(user.id);
  expect((await verify(login)).status).toBe(400);
}, 15000);

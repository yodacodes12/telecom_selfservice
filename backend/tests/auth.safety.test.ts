import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { API, app } from './helpers';
import { prisma } from '../src/config/prisma';

const login = (email: string, password: string) =>
  request(app).post(`${API}/auth/login`).send({ email, password });

describe('Password login order', () => {
  const email = `disabled-${randomUUID()}@example.com`;

  afterAll(async () => {
    await prisma.verification.deleteMany({ where: { identity: email } });
    await prisma.user.deleteMany({ where: { email } });
  });

  it('does not reveal a disabled account without the correct password', async () => {
    const role = await prisma.role.findUniqueOrThrow({ where: { name: 'AGENT' } });
    await prisma.user.create({
      data: {
        email,
        fullName: 'Disabled Agent',
        status: 'DISABLED',
        passwordHash: await bcrypt.hash('Correct#Pass1', 4),
        roleId: role.id,
      },
    });
    const wrong = await login(email, 'Wrong#Pass1');
    expect(wrong.status).toBe(401);
    expect(wrong.body.error.message).toBe('Invalid email or password');

    const right = await login(email, 'Correct#Pass1');
    expect(right.status).toBe(403);
  });
});

describe('Built-in accounts when the database is down', () => {
  const password = process.env.SEED_DEFAULT_PASSWORD || 'TeleCare@2026';
  const down = () =>
    vi
      .spyOn(prisma.user, 'findUnique')
      .mockRejectedValue(
        Object.assign(new Error("Can't reach database server"), { code: 'P1001' }),
      );

  it('signs in a built-in account and keeps its session', async () => {
    const spy = down();
    try {
      const res = await login('agent1@example.com', password);
      expect(res.status).toBe(200);
      expect(res.body.data.user.role).toBe('AGENT');
      const me = await request(app)
        .get(`${API}/auth/me`)
        .set('Authorization', `Bearer ${res.body.data.token}`);
      expect(me.status).toBe(200);
      expect(me.body.data.email).toBe('agent1@example.com');
    } finally {
      spy.mockRestore();
    }
  });

  it('rejects a wrong password for a built-in account', async () => {
    const spy = down();
    try {
      expect((await login('agent1@example.com', 'not-the-password')).status).toBe(401);
    } finally {
      spy.mockRestore();
    }
  });
});

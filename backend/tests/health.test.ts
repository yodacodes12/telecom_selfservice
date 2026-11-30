import request from 'supertest';
import { afterAll, describe, expect, it, vi } from 'vitest';
import * as prismaModule from '../src/config/prisma';
import { API, app } from './helpers';

afterAll(async () => {
  await prismaModule.prisma.$disconnect();
});

describe('GET /api/v1/health', () => {
  it('reports ok status and a connected database', async () => {
    const res = await request(app).get(`${API}/health`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.database.status).toBe('connected');
    expect(typeof res.body.data.database.latencyMs).toBe('number');
    expect(res.body.data.integrations).toHaveLength(5);
    expect(res.headers['x-request-id']).toBeDefined();
  });

  it('returns 503 / degraded when the database is unreachable', async () => {
    const spy = vi
      .spyOn(prismaModule.prisma, '$queryRaw')
      .mockRejectedValueOnce(new Error('connection refused'));
    const res = await request(app).get(`${API}/health`);
    expect(res.status).toBe(503);
    expect(res.body.data.status).toBe('degraded');
    expect(res.body.data.database.status).toBe('disconnected');
    spy.mockRestore();
  });
});

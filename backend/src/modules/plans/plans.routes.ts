import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { ok } from '../../utils/response';
import { scaffoldRouter } from '../../utils/scaffoldRouter';
import * as plansService from './plans.service';

const catalog = Router();

catalog.get(
  '/catalog',
  authenticate,
  validate({ query: z.object({ type: z.enum(['PREPAID', 'POSTPAID']).optional() }) }),
  asyncHandler(async (req, res) => {
    const plans = await plansService.listActivePlans(
      (req.query as { type?: 'PREPAID' | 'POSTPAID' }).type,
    );
    ok(res, plans, { count: plans.length });
  }),
);
catalog.get(
  '/catalog/:id',
  authenticate,
  validate({ params: z.object({ id: z.uuid() }) }),
  asyncHandler(async (req, res) => ok(res, await plansService.getPlan(req.params.id))),
);

export const plansRouter = scaffoldRouter({
  module: 'plans',
  description: 'Plan catalog browsing, comparison and plan changes',
  implemented: catalog,
  endpoints: [
    {
      method: 'get',
      path: '/recommendations',
      summary: 'Recommended plans for a connection',
      roles: ['CUSTOMER', 'AGENT', 'SUPERVISOR'],
      phase: 3,
    },
    {
      method: 'post',
      path: '/compare',
      summary: 'Compare plans side by side',
      roles: ['CUSTOMER', 'AGENT', 'SUPERVISOR'],
      phase: 3,
    },
    {
      method: 'post',
      path: '/:id/activate',
      summary: 'Activate / change plan on a connection',
      roles: ['CUSTOMER', 'AGENT', 'SUPERVISOR'],
      phase: 3,
    },
  ],
});

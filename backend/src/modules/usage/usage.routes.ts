import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { ok } from '../../utils/response';
import { scaffoldRouter } from '../../utils/scaffoldRouter';
import { getUsageSummary } from './usage.service';

const ALL_CARE = ['CUSTOMER', 'AGENT', 'SUPERVISOR'] as const;

const connectionParams = z.object({ connectionId: z.uuid() });

const implemented = Router();
implemented.get(
  '/connections/:connectionId/summary',
  authenticate,
  requireRole(...ALL_CARE),
  validate({ params: connectionParams }),
  asyncHandler(async (req, res) => {
    ok(res, await getUsageSummary(req.user!, req.params.connectionId as string));
  }),
);

export const usageRouter = scaffoldRouter({
  module: 'usage',
  description: 'Usage balances, history and usage caps',
  implemented,
  endpoints: [
    {
      method: 'get',
      path: '/connections/:connectionId/history',
      summary: 'Usage history',
      roles: [...ALL_CARE],
      phase: 2,
    },
    {
      method: 'get',
      path: '/connections/:connectionId/caps',
      summary: 'Configured usage caps',
      roles: [...ALL_CARE],
      phase: 3,
    },
    {
      method: 'put',
      path: '/connections/:connectionId/caps',
      summary: 'Set usage caps and alert thresholds',
      roles: ['CUSTOMER'],
      phase: 3,
    },
  ],
});

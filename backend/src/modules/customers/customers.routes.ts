import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { ok } from '../../utils/response';
import { scaffoldRouter } from '../../utils/scaffoldRouter';
import { getOwnProfile } from './customers.service';

const implemented = Router();
implemented.get(
  '/me',
  authenticate,
  requireRole('CUSTOMER'),
  asyncHandler(async (req, res) => ok(res, await getOwnProfile(req.user!.customerId))),
);

const STAFF = ['AGENT', 'SUPERVISOR'] as const;

export const customersRouter = scaffoldRouter({
  module: 'customers',
  description: 'Customer profiles and customer search for care agents',
  implemented,
  endpoints: [
    {
      method: 'patch',
      path: '/me',
      summary: 'Update own contact details',
      roles: ['CUSTOMER'],
      phase: 2,
    },
    {
      method: 'get',
      path: '/search',
      summary: 'Search customers by MSISDN, name or number',
      roles: [...STAFF],
      phase: 4,
    },
    { method: 'get', path: '/:id', summary: 'Customer 360 view', roles: [...STAFF], phase: 4 },
    {
      method: 'get',
      path: '/:id/timeline',
      summary: 'Interaction timeline',
      roles: [...STAFF],
      phase: 4,
    },
  ],
});

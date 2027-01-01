import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { ok } from '../../utils/response';
import { getOwnProfile } from '../customers/customers.service';
import { AppError } from '../../utils/AppError';
import { prisma } from '../../config/prisma';
import { scaffoldRouter } from '../../utils/scaffoldRouter';

const ALL_CARE = ['CUSTOMER', 'AGENT', 'SUPERVISOR'] as const;

const implemented = Router();
implemented.get(
  '/mine',
  authenticate,
  requireRole('CUSTOMER'),
  asyncHandler(async (req, res) => {
    const profile = await getOwnProfile(req.user!.customerId);
    ok(
      res,
      profile.accounts.flatMap((a) =>
        a.connections.map((c) => ({ ...c, accountId: a.id, accountNumber: a.accountNumber })),
      ),
    );
  }),
);
implemented.get(
  '/:id',
  authenticate,
  requireRole(...ALL_CARE),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    if (user.role === 'CUSTOMER' && !user.customerId) throw AppError.forbidden();
    const line = await prisma.connection.findFirst({
      where: {
        id: req.params.id,
        ...(user.role === 'CUSTOMER' ? { account: { customerId: user.customerId! } } : {}),
      },
      include: { subscriptions: true },
    });
    if (!line) throw AppError.notFound();
    ok(res, line);
  }),
);
export const connectionsRouter = scaffoldRouter({
  module: 'connections',
  description: 'Mobile connections (MSISDNs) owned by a customer account',
  implemented,
  endpoints: [
    {
      method: 'post',
      path: '/:id/suspend',
      summary: 'Temporarily suspend a connection',
      roles: ['AGENT', 'SUPERVISOR'],
      phase: 4,
    },
    {
      method: 'post',
      path: '/:id/resume',
      summary: 'Resume a suspended connection',
      roles: ['AGENT', 'SUPERVISOR'],
      phase: 4,
    },
  ],
});

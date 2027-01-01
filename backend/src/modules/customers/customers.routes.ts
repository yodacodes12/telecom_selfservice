import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { validate } from '../../middleware/validate';
import { names } from '../auth/otp';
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

const profile = z
  .object({
    ...names,
    email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
    city: z.string().trim().max(80),
    state: z.string().trim().max(80),
    addressLine1: z.string().trim().max(200),
    postalCode: z
      .string()
      .trim()
      .regex(/^(?:[0-9]{6})?$/),
  })
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0);
implemented.patch(
  '/me',
  authenticate,
  requireRole('CUSTOMER'),
  validate({ body: profile }),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const current = await getOwnProfile(user.customerId);
    await prisma.$transaction(async (tx) => {
      const c = await tx.customer.update({
        where: { id: current.id, userId: user.id, status: 'ACTIVE' },
        data: req.body,
      });
      await tx.user.update({
        where: { id: user.id, status: 'ACTIVE' },
        data: { email: c.email, fullName: c.firstName + ' ' + c.lastName },
      });
    });
    ok(res, await getOwnProfile(current.id));
  }),
);
const STAFF = ['AGENT', 'SUPERVISOR'] as const;

export const customersRouter = scaffoldRouter({
  module: 'customers',
  description: 'Customer profiles and customer search for care agents',
  implemented,
  endpoints: [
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

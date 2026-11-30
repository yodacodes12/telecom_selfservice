import type { PlanType } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

/** Read-only catalog listing of ACTIVE plans. Plan activation comes in a later phase. */
export async function listActivePlans(type?: PlanType) {
  return prisma.plan.findMany({
    where: { status: 'ACTIVE', ...(type ? { type } : {}) },
    orderBy: [{ type: 'asc' }, { price: 'asc' }],
    select: {
      id: true,
      code: true,
      name: true,
      description: true,
      type: true,
      price: true,
      validityDays: true,
      dataMb: true,
      voiceMinutes: true,
      smsCount: true,
    },
  });
}

export async function getPlan(id: string) {
  const plan = await prisma.plan.findFirst({ where: { id, status: 'ACTIVE' } });
  if (!plan) throw AppError.notFound('Plan not found');
  return plan;
}

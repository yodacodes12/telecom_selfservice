import type { Prisma, UsageType } from '@prisma/client';
import type { AuthUser } from '../../types/express';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

const DAY = 24 * 60 * 60 * 1000;

/** Default usage alert levels in percent (FR-09). Customers can change them later. */
export const DEFAULT_ALERT_THRESHOLDS = [80, 100] as const;

export const USAGE_UNITS: Record<UsageType, 'MB' | 'MIN' | 'SMS'> = {
  DATA: 'MB',
  VOICE: 'MIN',
  SMS: 'SMS',
};

const USAGE_TYPES: UsageType[] = ['DATA', 'VOICE', 'SMS'];

export type UsageLevel = 'NORMAL' | 'WARNING' | 'EXHAUSTED';

export interface UsageMeter {
  type: UsageType;
  unit: 'MB' | 'MIN' | 'SMS';
  used: number;
  /** Allowance for the current period; null when unlimited or when there is no active plan. */
  total: number | null;
  remaining: number | null;
  /** 0–100, rounded; null when there is no allowance to compare against. */
  percent: number | null;
  unlimited: boolean;
  level: UsageLevel;
}

export function usageLevel(
  percent: number | null,
  thresholds: readonly number[] = DEFAULT_ALERT_THRESHOLDS,
): UsageLevel {
  if (percent === null) return 'NORMAL';
  const sorted = [...thresholds].sort((a, b) => a - b);
  const top = sorted[sorted.length - 1] ?? 100;
  if (percent >= top) return 'EXHAUSTED';
  if (sorted.some((t) => t < top && percent >= t)) return 'WARNING';
  return 'NORMAL';
}

export function buildMeter(
  type: UsageType,
  used: number,
  total: number | null,
  unlimited: boolean,
): UsageMeter {
  const safeUsed = Math.max(0, used);
  const hasAllowance = !unlimited && total !== null && total > 0;
  const percent = hasAllowance ? Math.min(100, Math.round((safeUsed / total) * 100)) : null;
  return {
    type,
    unit: USAGE_UNITS[type],
    used: safeUsed,
    total: unlimited ? null : total,
    remaining: hasAllowance ? Math.max(0, total - safeUsed) : null,
    percent,
    unlimited,
    level: usageLevel(percent),
  };
}

/** Next postpaid bill date for a billing cycle day (1–28), strictly after `now`. */
export function nextBillDate(billingCycleDay: number, now = new Date()): Date {
  const candidate = new Date(now.getFullYear(), now.getMonth(), billingCycleDay);
  if (candidate.getTime() <= now.getTime()) candidate.setMonth(candidate.getMonth() + 1);
  return candidate;
}

/**
 * Loads a connection the caller may see. Customers see only lines on their own
 * accounts; care staff can see any line. A line that is not the caller's
 * answers 404 so that other customers' line IDs are not revealed.
 */
async function visibleConnection(user: AuthUser, connectionId: string) {
  const where: Prisma.ConnectionWhereInput = { id: connectionId };
  if (user.role === 'CUSTOMER') {
    if (!user.customerId) throw AppError.forbidden();
    where.account = { customerId: user.customerId };
  }
  const connection = await prisma.connection.findFirst({
    where,
    include: { account: true },
  });
  if (!connection) throw AppError.notFound('Connection not found');
  return connection;
}

/** FR-02: balance, plan validity and data/voice/SMS usage for one connection. */
export async function getUsageSummary(user: AuthUser, connectionId: string, now = new Date()) {
  const connection = await visibleConnection(user, connectionId);
  const { account } = connection;

  const subscription = await prisma.subscription.findFirst({
    where: {
      connectionId,
      planId: { not: null },
      status: 'ACTIVE',
      startsAt: { lte: now },
      OR: [{ endsAt: null }, { endsAt: { gt: now } }],
    },
    include: { plan: true },
    orderBy: { startsAt: 'desc' },
  });
  const plan = subscription?.plan ?? null;

  const buckets = await prisma.usageBucket.findMany({
    where: { connectionId, periodStart: { lte: now }, periodEnd: { gt: now } },
  });

  // Usage events since the plan period started count toward allowances without a bucket.
  const periodStart = subscription?.startsAt ?? new Date(now.getTime() - 30 * DAY);
  const recorded = await prisma.usageRecord.groupBy({
    by: ['usageType'],
    where: { connectionId, occurredAt: { gte: periodStart, lte: now } },
    _sum: { units: true },
  });
  const recordedUnits = (type: UsageType) =>
    Number(recorded.find((r) => r.usageType === type)?._sum.units ?? 0);

  const allowance: Record<UsageType, number | null | undefined> = {
    DATA: plan?.dataMb,
    VOICE: plan?.voiceMinutes,
    SMS: plan?.smsCount,
  };

  const usage = USAGE_TYPES.map((type) => {
    const typed = buckets.filter((b) => b.usageType === type);
    if (typed.length) {
      const total = typed.reduce((sum, b) => sum + b.totalUnits, 0);
      const used = typed.reduce((sum, b) => sum + b.usedUnits, 0);
      return buildMeter(type, used, total, false);
    }
    if (!plan) return buildMeter(type, recordedUnits(type), null, false);
    const limit = allowance[type];
    return buildMeter(type, recordedUnits(type), limit ?? null, limit === null);
  });

  const daysLeft = subscription?.endsAt
    ? Math.max(0, Math.ceil((subscription.endsAt.getTime() - now.getTime()) / DAY))
    : null;

  return {
    connection: {
      id: connection.id,
      msisdn: connection.msisdn,
      nickname: connection.nickname,
      type: connection.type,
      status: connection.status,
    },
    account: {
      id: account.id,
      accountNumber: account.accountNumber,
      type: account.type,
      /** Prepaid wallet balance, or postpaid outstanding amount. */
      balance: Number(account.balance),
      creditLimit: account.creditLimit === null ? null : Number(account.creditLimit),
      nextBillDate:
        account.type === 'POSTPAID' && account.billingCycleDay
          ? nextBillDate(account.billingCycleDay, now).toISOString()
          : null,
    },
    plan: plan
      ? {
          id: plan.id,
          code: plan.code,
          name: plan.name,
          type: plan.type,
          price: Number(plan.price),
          validityDays: plan.validityDays,
        }
      : null,
    validity: subscription
      ? {
          startsAt: subscription.startsAt.toISOString(),
          endsAt: subscription.endsAt?.toISOString() ?? null,
          daysLeft,
          autoRenew: subscription.autoRenew,
        }
      : null,
    usage,
    alertThresholds: [...DEFAULT_ALERT_THRESHOLDS],
    asOf: now.toISOString(),
  };
}

export type UsageSummary = Awaited<ReturnType<typeof getUsageSummary>>;

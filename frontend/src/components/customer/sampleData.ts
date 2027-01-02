import type { CustomerProfile, UsageMeterData, UsageSummary } from '../../types/api';

// Sample customer for the "Sample" button. Fictional people and numbers only.

const DAY = 24 * 60 * 60 * 1000;
const iso = (offsetDays: number) => new Date(Date.now() + offsetDays * DAY).toISOString();

export const SAMPLE_PROFILE: CustomerProfile = {
  id: 'sample-customer',
  customerNumber: 'CUST-900001',
  firstName: 'Kavya',
  lastName: 'Rao',
  email: 'kavya.rao@example.com',
  phone: '+919000090001',
  city: 'Bengaluru',
  state: 'Karnataka',
  kycVerified: true,
  status: 'ACTIVE',
  accounts: [
    {
      id: 'sample-acc-prepaid',
      accountNumber: 'ACC-900001',
      type: 'PREPAID',
      connections: [
        {
          id: 'sample-line-1',
          msisdn: '+919000090001',
          type: 'PREPAID',
          status: 'ACTIVE',
          nickname: 'Personal',
        },
        {
          id: 'sample-line-2',
          msisdn: '+919000090002',
          type: 'PREPAID',
          status: 'ACTIVE',
          nickname: 'Work phone',
        },
      ],
    },
    {
      id: 'sample-acc-postpaid',
      accountNumber: 'ACC-900002',
      type: 'POSTPAID',
      connections: [
        {
          id: 'sample-line-3',
          msisdn: '+919000090003',
          type: 'POSTPAID',
          status: 'ACTIVE',
          nickname: 'Home router',
        },
      ],
    },
  ],
};

function meter(
  type: UsageMeterData['type'],
  used: number,
  total: number | null,
  unlimited = false,
): UsageMeterData {
  const unit = type === 'DATA' ? 'MB' : type === 'VOICE' ? 'MIN' : 'SMS';
  const percent = !unlimited && total ? Math.min(100, Math.round((used / total) * 100)) : null;
  const level =
    percent === null
      ? 'NORMAL'
      : percent >= 100
        ? 'EXHAUSTED'
        : percent >= 80
          ? 'WARNING'
          : 'NORMAL';
  return {
    type,
    unit,
    used,
    total: unlimited ? null : total,
    remaining: !unlimited && total ? Math.max(0, total - used) : null,
    percent,
    unlimited,
    level,
  };
}

const prepaidAccount = {
  id: 'sample-acc-prepaid',
  accountNumber: 'ACC-900001',
  type: 'PREPAID' as const,
  balance: 212.5,
  creditLimit: null,
  nextBillDate: null,
};

export const SAMPLE_SUMMARIES: Record<string, UsageSummary> = {
  'sample-line-1': {
    connection: {
      id: 'sample-line-1',
      msisdn: '+919000090001',
      nickname: 'Personal',
      type: 'PREPAID',
      status: 'ACTIVE',
    },
    account: prepaidAccount,
    plan: {
      id: 'sample-plan-1',
      code: 'PRE-299',
      name: 'Smart 299',
      type: 'PREPAID',
      price: 299,
      validityDays: 28,
    },
    validity: { startsAt: iso(-10), endsAt: iso(18), daysLeft: 18, autoRenew: false },
    usage: [meter('DATA', 35_840, 43_008), meter('VOICE', 412, null, true), meter('SMS', 38, 100)],
    alertThresholds: [80, 100],
    asOf: iso(0),
  },
  'sample-line-2': {
    connection: {
      id: 'sample-line-2',
      msisdn: '+919000090002',
      nickname: 'Work phone',
      type: 'PREPAID',
      status: 'ACTIVE',
    },
    account: prepaidAccount,
    plan: {
      id: 'sample-plan-2',
      code: 'PRE-199',
      name: 'Value 199',
      type: 'PREPAID',
      price: 199,
      validityDays: 28,
    },
    validity: { startsAt: iso(-25), endsAt: iso(3), daysLeft: 3, autoRenew: false },
    usage: [meter('DATA', 28_672, 28_672), meter('VOICE', 188, null, true), meter('SMS', 100, 100)],
    alertThresholds: [80, 100],
    asOf: iso(0),
  },
  'sample-line-3': {
    connection: {
      id: 'sample-line-3',
      msisdn: '+919000090003',
      nickname: 'Home router',
      type: 'POSTPAID',
      status: 'ACTIVE',
    },
    account: {
      id: 'sample-acc-postpaid',
      accountNumber: 'ACC-900002',
      type: 'POSTPAID',
      balance: 749,
      creditLimit: 5000,
      nextBillDate: iso(12),
    },
    plan: {
      id: 'sample-plan-3',
      code: 'POST-749',
      name: 'Family Postpaid 749',
      type: 'POSTPAID',
      price: 749,
      validityDays: 30,
    },
    validity: { startsAt: iso(-18), endsAt: null, daysLeft: null, autoRenew: true },
    usage: [
      meter('DATA', 61_440, 153_600),
      meter('VOICE', 940, null, true),
      meter('SMS', 12, 3000),
    ],
    alertThresholds: [80, 100],
    asOf: iso(0),
  },
};

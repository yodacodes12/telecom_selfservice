/**
 * Development seed data. All people, emails (example.com — reserved for
 * documentation) and phone numbers are fictional.
 *
 * Run with:  npm run db:seed        (from the repo root)
 * The script wipes existing data, so it refuses to run when NODE_ENV=production.
 */
import { PrismaClient, type Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  ROLE_DESCRIPTIONS,
  ROLE_PERMISSIONS,
  ROLES,
  type Role,
} from '../../backend/src/config/permissions';

const prisma = new PrismaClient();

const DAY = 24 * 60 * 60 * 1000;
const now = new Date();
const daysFromNow = (d: number) => new Date(now.getTime() + d * DAY);

async function wipe() {
  // Child tables first to respect foreign keys.
  await prisma.$transaction([
    prisma.verification.deleteMany(),
    prisma.auditLog.deleteMany(),
    prisma.systemSetting.deleteMany(),
    prisma.alert.deleteMany(),
    prisma.goodwillCredit.deleteMany(),
    prisma.ticket.deleteMany(),
    prisma.serviceRequest.deleteMany(),
    prisma.provisioningRequest.deleteMany(),
    prisma.recharge.deleteMany(),
    prisma.payment.deleteMany(),
    prisma.bill.deleteMany(),
    prisma.usageCap.deleteMany(),
    prisma.usageRecord.deleteMany(),
    prisma.usageBucket.deleteMany(),
    prisma.subscription.deleteMany(),
    prisma.connection.deleteMany(),
    prisma.account.deleteMany(),
    prisma.planVersion.deleteMany(),
    prisma.customer.deleteMany(),
    prisma.plan.deleteMany(),
    prisma.addOn.deleteMany(),
    prisma.user.deleteMany(),
    prisma.role.deleteMany(),
  ]);
}

const PLANS: Prisma.PlanCreateManyInput[] = [
  {
    code: 'PRE-199',
    name: 'Starter 28',
    type: 'PREPAID',
    status: 'ACTIVE',
    price: 199,
    validityDays: 28,
    dataMb: 1536 * 28,
    voiceMinutes: null,
    smsCount: 100,
    description: '1.5 GB/day, unlimited calls, 100 SMS/day',
  },
  {
    code: 'PRE-299',
    name: 'Smart 28',
    type: 'PREPAID',
    status: 'ACTIVE',
    price: 299,
    validityDays: 28,
    dataMb: 2048 * 28,
    voiceMinutes: null,
    smsCount: 100,
    description: '2 GB/day, unlimited calls, 100 SMS/day',
  },
  {
    code: 'PRE-719',
    name: 'Value 84',
    type: 'PREPAID',
    status: 'ACTIVE',
    price: 719,
    validityDays: 84,
    dataMb: 1536 * 84,
    voiceMinutes: null,
    smsCount: 100,
    description: '1.5 GB/day for 84 days',
  },
  {
    code: 'PRE-2999',
    name: 'Annual Freedom',
    type: 'PREPAID',
    status: 'ACTIVE',
    price: 2999,
    validityDays: 365,
    dataMb: 2560 * 365,
    voiceMinutes: null,
    smsCount: 100,
    description: '2.5 GB/day for a year',
  },
  {
    code: 'POST-399',
    name: 'Postpaid Essential',
    type: 'POSTPAID',
    status: 'ACTIVE',
    price: 399,
    validityDays: 30,
    dataMb: 75 * 1024,
    voiceMinutes: null,
    smsCount: 3000,
    description: '75 GB with rollover, unlimited calls',
  },
  {
    code: 'POST-699',
    name: 'Postpaid Family',
    type: 'POSTPAID',
    status: 'ACTIVE',
    price: 699,
    validityDays: 30,
    dataMb: 150 * 1024,
    voiceMinutes: null,
    smsCount: 3000,
    description: '150 GB shared, 1 add-on member',
  },
  {
    code: 'POST-999',
    name: 'Postpaid Premium',
    type: 'POSTPAID',
    status: 'ACTIVE',
    price: 999,
    validityDays: 30,
    dataMb: null,
    voiceMinutes: null,
    smsCount: null,
    description: 'Unlimited data, OTT bundle, intl. roaming discount',
  },
  {
    code: 'PRE-349-5G',
    name: '5G Booster 28',
    type: 'PREPAID',
    status: 'SCHEDULED',
    price: 349,
    validityDays: 28,
    dataMb: 3072 * 28,
    voiceMinutes: null,
    smsCount: 100,
    launchAt: daysFromNow(14),
    description: '3 GB/day with 5G priority (scheduled launch)',
  },
  {
    code: 'PRE-99-DRAFT',
    name: 'Student Lite',
    type: 'PREPAID',
    status: 'DRAFT',
    price: 99,
    validityDays: 14,
    dataMb: 1024 * 14,
    voiceMinutes: 300,
    smsCount: 50,
    eligibilityRules: { minAge: 18, maxAge: 25, requiresKyc: true },
    description: 'Draft student plan',
  },
];

const ADDONS: Prisma.AddOnCreateManyInput[] = [
  {
    code: 'DATA-10GB',
    name: '10 GB Data Pack',
    category: 'DATA',
    status: 'ACTIVE',
    price: 98,
    validityDays: 30,
    dataMb: 10240,
    applicablePlanTypes: [],
  },
  {
    code: 'DATA-1D-UNL',
    name: 'Unlimited Day Pass',
    category: 'DATA',
    status: 'ACTIVE',
    price: 49,
    validityDays: 1,
    dataMb: null,
    applicablePlanTypes: ['PREPAID'],
  },
  {
    code: 'IR-7D',
    name: 'International Roaming 7 days',
    category: 'ROAMING',
    status: 'ACTIVE',
    price: 1499,
    validityDays: 7,
    dataMb: 5120,
    voiceMinutes: 100,
    applicablePlanTypes: [],
  },
  {
    code: 'OTT-STREAM',
    name: 'Streaming Bundle',
    category: 'OTT',
    status: 'ACTIVE',
    price: 149,
    validityDays: 30,
    applicablePlanTypes: ['POSTPAID'],
  },
  {
    code: 'SMS-500',
    name: '500 SMS Pack',
    category: 'SMS',
    status: 'DRAFT',
    price: 29,
    validityDays: 28,
    smsCount: 500,
    applicablePlanTypes: [],
  },
];

interface CustomerSeed {
  firstName: string;
  lastName: string;
  city: string;
  state: string;
  accounts: {
    type: 'PREPAID' | 'POSTPAID';
    planCode: string;
    lines: { nickname: string; status?: 'ACTIVE' | 'SUSPENDED' }[];
  }[];
}

const CUSTOMERS: CustomerSeed[] = [
  {
    firstName: 'Aarav',
    lastName: 'Sharma',
    city: 'Bengaluru',
    state: 'Karnataka',
    accounts: [{ type: 'PREPAID', planCode: 'PRE-299', lines: [{ nickname: 'Personal' }] }],
  },
  {
    firstName: 'Diya',
    lastName: 'Menon',
    city: 'Kochi',
    state: 'Kerala',
    accounts: [
      {
        type: 'POSTPAID',
        planCode: 'POST-699',
        lines: [{ nickname: 'Primary' }, { nickname: 'Mom' }],
      },
      { type: 'PREPAID', planCode: 'PRE-199', lines: [{ nickname: 'Travel SIM' }] },
    ],
  },
  {
    firstName: 'Kabir',
    lastName: 'Rao',
    city: 'Hyderabad',
    state: 'Telangana',
    accounts: [{ type: 'POSTPAID', planCode: 'POST-999', lines: [{ nickname: 'Work' }] }],
  },
  {
    firstName: 'Meera',
    lastName: 'Iyer',
    city: 'Chennai',
    state: 'Tamil Nadu',
    accounts: [
      {
        type: 'PREPAID',
        planCode: 'PRE-719',
        lines: [{ nickname: 'Personal' }, { nickname: 'Tablet', status: 'SUSPENDED' }],
      },
    ],
  },
  {
    firstName: 'Rohan',
    lastName: 'Gupta',
    city: 'Pune',
    state: 'Maharashtra',
    accounts: [{ type: 'POSTPAID', planCode: 'POST-399', lines: [{ nickname: 'Personal' }] }],
  },
];

const STAFF: { fullName: string; email: string; role: Role }[] = [
  { fullName: 'Priya Nair', email: 'agent1@example.com', role: 'AGENT' },
  { fullName: 'Vikram Singh', email: 'agent2@example.com', role: 'AGENT' },
  { fullName: 'Ananya Das', email: 'supervisor@example.com', role: 'SUPERVISOR' },
  { fullName: 'Rahul Verma', email: 'productadmin@example.com', role: 'PRODUCT_ADMIN' },
  { fullName: 'Sneha Kulkarni', email: 'productadmin2@example.com', role: 'PRODUCT_ADMIN' },
  { fullName: 'Arjun Menon', email: 'admin@example.com', role: 'ADMINISTRATOR' },
];

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run the development seed with NODE_ENV=production');
  }
  const seedPassword = process.env.SEED_DEFAULT_PASSWORD;
  if (!seedPassword || seedPassword.length < 8) {
    throw new Error('Set SEED_DEFAULT_PASSWORD (min 8 chars) in .env before seeding');
  }
  const passwordHash = await bcrypt.hash(seedPassword, 10);

  console.log('Wiping existing data…');
  await wipe();

  // Roles & permissions --------------------------------------------------------
  const roles = {} as Record<Role, string>;
  for (const name of ROLES) {
    const role = await prisma.role.create({
      data: { name, description: ROLE_DESCRIPTIONS[name], permissions: ROLE_PERMISSIONS[name] },
    });
    roles[name] = role.id;
  }

  // Staff users ---------------------------------------------------------------
  const staff: Record<string, string> = {};
  for (const s of STAFF) {
    const u = await prisma.user.create({
      data: { email: s.email, fullName: s.fullName, passwordHash, roleId: roles[s.role] },
    });
    staff[s.email] = u.id;
  }

  // Catalog -------------------------------------------------------------------
  const adminId = staff['productadmin@example.com'];
  const supervisorId = staff['supervisor@example.com'];
  const sysAdminId = staff['admin@example.com'];
  await prisma.plan.createMany({
    data: PLANS.map((p) => ({
      ...p,
      createdById: adminId,
      lastEditedById: adminId,
      approvalStatus: p.status === 'ACTIVE' ? 'APPROVED' : 'PENDING_APPROVAL',
      approvedById: p.status === 'ACTIVE' ? supervisorId : null,
      approvedAt: p.status === 'ACTIVE' ? now : null,
    })),
  });
  await prisma.addOn.createMany({
    data: ADDONS.map((a) => ({
      ...a,
      createdById: adminId,
      lastEditedById: adminId,
      approvalStatus: a.status === 'ACTIVE' ? 'APPROVED' : 'PENDING_APPROVAL',
      approvedById: a.status === 'ACTIVE' ? supervisorId : null,
      approvedAt: a.status === 'ACTIVE' ? now : null,
    })),
  });
  await prisma.systemSetting.create({
    data: {
      id: 'global',
      goodwillApprovalThreshold: 500,
      maxActivePlansPerType: 25,
      defaultPlanValidityDays: 28,
      maxScheduledLaunchesAheadDays: 180,
      requireTwoPersonApproval: true,
      lowDataAlertThresholdPct: 80,
      otpExpirySeconds: 300,
      maxFailedLoginAttempts: 3,
      currency: 'INR',
      updatedById: sysAdminId,
    },
  });
  const plans = Object.fromEntries((await prisma.plan.findMany()).map((p) => [p.code, p]));

  // Customers, accounts, connections, subscriptions, usage ----------------------
  let msisdnSeq = 1;
  let accountSeq = 1;
  const firstConnectionByCustomer: {
    customerId: string;
    connectionId: string;
    accountId: string;
    type: string;
  }[] = [];

  for (const [i, c] of CUSTOMERS.entries()) {
    const n = i + 1;
    const phone = `+91900000${String(msisdnSeq).padStart(4, '0')}`;
    const email = `customer${n}@example.com`;
    const user = await prisma.user.create({
      data: {
        email,
        phone,
        fullName: `${c.firstName} ${c.lastName}`,
        passwordHash,
        roleId: roles.CUSTOMER,
      },
    });
    const customer = await prisma.customer.create({
      data: {
        customerNumber: `CUST-${100000 + n}`,
        userId: user.id,
        firstName: c.firstName,
        lastName: c.lastName,
        email,
        phone,
        city: c.city,
        state: c.state,
        addressLine1: `${10 + n} Example Street`,
        postalCode: `5600${String(n).padStart(2, '0')}`,
        kycVerified: n !== 5,
      },
    });

    for (const a of c.accounts) {
      const plan = plans[a.planCode];
      const account = await prisma.account.create({
        data: {
          accountNumber: `ACC-${200000 + accountSeq++}`,
          customerId: customer.id,
          type: a.type,
          balance: a.type === 'PREPAID' ? 150 : 0,
          creditLimit: a.type === 'POSTPAID' ? 5000 : null,
          billingCycleDay: a.type === 'POSTPAID' ? 5 : null,
        },
      });

      for (const line of a.lines) {
        const msisdn = `+91900000${String(msisdnSeq).padStart(4, '0')}`;
        const connection = await prisma.connection.create({
          data: {
            msisdn,
            iccid: `8991000000000${String(msisdnSeq).padStart(6, '0')}`,
            accountId: account.id,
            type: a.type,
            status: line.status ?? 'ACTIVE',
            nickname: line.nickname,
            activatedAt: daysFromNow(-200 + msisdnSeq * 7),
          },
        });
        msisdnSeq++;

        const startsAt = daysFromNow(-10);
        const sub = await prisma.subscription.create({
          data: {
            connectionId: connection.id,
            planId: plan.id,
            status: 'ACTIVE',
            startsAt,
            endsAt: new Date(startsAt.getTime() + plan.validityDays * DAY),
            autoRenew: a.type === 'POSTPAID',
          },
        });
        if (plan.dataMb) {
          await prisma.usageBucket.create({
            data: {
              connectionId: connection.id,
              subscriptionId: sub.id,
              usageType: 'DATA',
              totalUnits: plan.dataMb,
              usedUnits: Math.round(plan.dataMb * (0.2 + 0.1 * (msisdnSeq % 5))),
              periodStart: startsAt,
              periodEnd: sub.endsAt!,
            },
          });
        }
        await prisma.usageRecord.createMany({
          data: [
            {
              connectionId: connection.id,
              usageType: 'DATA',
              units: BigInt(850),
              occurredAt: daysFromNow(-1),
              sourceRef: `MED-${msisdn}-D1`,
            },
            {
              connectionId: connection.id,
              usageType: 'VOICE',
              units: BigInt(37),
              occurredAt: daysFromNow(-1),
              sourceRef: `MED-${msisdn}-V1`,
            },
            {
              connectionId: connection.id,
              usageType: 'SMS',
              units: BigInt(4),
              occurredAt: daysFromNow(-2),
              sourceRef: `MED-${msisdn}-S1`,
            },
          ],
        });
        if (!firstConnectionByCustomer.find((f) => f.customerId === customer.id)) {
          firstConnectionByCustomer.push({
            customerId: customer.id,
            connectionId: connection.id,
            accountId: account.id,
            type: a.type,
          });
        }
      }

      if (a.type === 'POSTPAID') {
        await prisma.bill.create({
          data: {
            billNumber: `BILL-${account.accountNumber}-PREV`,
            accountId: account.id,
            periodStart: daysFromNow(-60),
            periodEnd: daysFromNow(-30),
            amountDue: plan.price,
            amountPaid: plan.price,
            dueDate: daysFromNow(-15),
            status: 'PAID',
          },
        });
        await prisma.bill.create({
          data: {
            billNumber: `BILL-${account.accountNumber}-CUR`,
            accountId: account.id,
            periodStart: daysFromNow(-30),
            periodEnd: now,
            amountDue: Number(plan.price) + 47.2,
            dueDate: daysFromNow(10),
            status: 'DUE',
          },
        });
      }
    }
  }

  // A few support records so agent screens have something to show later -------
  const [first, second] = firstConnectionByCustomer;
  const ticket = await prisma.ticket.create({
    data: {
      ticketNumber: 'TKT-000001',
      customerId: first.customerId,
      connectionId: first.connectionId,
      category: 'NETWORK',
      subject: 'Slow mobile data in the evening',
      description: 'Data speed drops below 1 Mbps between 7–10 pm.',
      priority: 'MEDIUM',
      assignedToId: staff['agent1@example.com'],
      slaDueAt: daysFromNow(2),
    },
  });
  await prisma.serviceRequest.create({
    data: {
      requestNumber: 'SR-000001',
      customerId: second.customerId,
      connectionId: second.connectionId,
      type: 'SIM_REPLACEMENT',
      description: 'Damaged SIM card, requesting replacement.',
      assignedToId: staff['agent2@example.com'],
    },
  });
  await prisma.goodwillCredit.create({
    data: {
      customerId: first.customerId,
      ticketId: ticket.id,
      amount: 50,
      reason: 'Service degradation compensation',
      requestedById: staff['agent1@example.com'],
    },
  });
  await prisma.usageCap.create({
    data: {
      connectionId: second.connectionId,
      usageType: 'DATA',
      limitUnits: 100 * 1024,
      alertThresholds: [50, 80, 100],
    },
  });
  await prisma.auditLog.create({
    data: {
      actorId: adminId,
      action: 'SEED',
      entityType: 'System',
      metadata: { note: 'Development seed executed' },
    },
  });

  const counts = {
    roles: await prisma.role.count(),
    users: await prisma.user.count(),
    customers: await prisma.customer.count(),
    accounts: await prisma.account.count(),
    connections: await prisma.connection.count(),
    plans: await prisma.plan.count(),
    addOns: await prisma.addOn.count(),
    subscriptions: await prisma.subscription.count(),
    bills: await prisma.bill.count(),
  };
  console.log('Seed complete:', counts);
  console.log(
    'Demo logins (password = SEED_DEFAULT_PASSWORD): customer1..5@example.com, agent1@example.com, supervisor@example.com, productadmin@example.com',
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

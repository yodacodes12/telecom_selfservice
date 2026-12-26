import { AsyncLocalStorage } from 'node:async_hooks';
import type {
  AdminAddOn,
  AdminAuditLog,
  AdminPlan,
  EligibilityRules,
  LaunchSimulationResult,
  ManagedUser,
  OverlappingPlan,
  RuleConflict,
  RuleExclusionStat,
  SampleCustomer,
  SystemSettings,
} from './admin.types';

const nowIso = () => new Date().toISOString();
const daysFromNowIso = (days: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
};
const daysAgoIso = (days: number) => daysFromNowIso(-days);

/** Converts structured eligibility rules into plain-English sentences. */
export function describeEligibilityRules(rules: EligibilityRules | null | undefined): string[] {
  if (!rules) return ['Open to all customers with no restrictions.'];
  const sentences: string[] = [];

  if (rules.customerType && rules.customerType !== 'ALL') {
    const label = rules.customerType === 'PREPAID' ? 'Prepaid' : 'Postpaid';
    sentences.push(`${label} customers only.`);
  } else {
    sentences.push('Available to both Prepaid and Postpaid customers.');
  }

  const hasMinTenure = rules.minTenureMonths !== null && rules.minTenureMonths !== undefined;
  const hasMaxTenure = rules.maxTenureMonths !== null && rules.maxTenureMonths !== undefined;
  if (hasMinTenure && hasMaxTenure) {
    sentences.push(
      `Tenure between ${rules.minTenureMonths} and ${rules.maxTenureMonths} months.`,
    );
  } else if (hasMinTenure) {
    sentences.push(`At least ${rules.minTenureMonths} months' tenure.`);
  } else if (hasMaxTenure) {
    sentences.push(`Up to ${rules.maxTenureMonths} months' tenure (new/recent subscribers).`);
  }

  const hasMinBal = rules.minBalance !== null && rules.minBalance !== undefined;
  const hasMaxBal = rules.maxBalance !== null && rules.maxBalance !== undefined;
  if (hasMinBal && hasMaxBal) {
    sentences.push(`Account balance between ₹${rules.minBalance} and ₹${rules.maxBalance}.`);
  } else if (hasMinBal) {
    sentences.push(`Minimum account balance of ₹${rules.minBalance}.`);
  } else if (hasMaxBal) {
    sentences.push(`Maximum account balance of ₹${rules.maxBalance}.`);
  }

  if (rules.allowedCurrentPlans && rules.allowedCurrentPlans.length > 0) {
    sentences.push(`Current plan must be one of: ${rules.allowedCurrentPlans.join(', ')}.`);
  }
  if (rules.excludedCurrentPlans && rules.excludedCurrentPlans.length > 0) {
    sentences.push(`Excludes customers currently on: ${rules.excludedCurrentPlans.join(', ')}.`);
  }
  if (rules.kycRequired) {
    sentences.push('Customer must have completed KYC verification.');
  }

  return sentences;
}

export function attachRuleSummary(
  rules: EligibilityRules | null | undefined,
): EligibilityRules | null {
  if (!rules) return null;
  return {
    ...rules,
    summary: describeEligibilityRules(rules),
  };
}

/** In-memory store for Module 6 (resets when server restarts, per spec). */
export interface AdminStore {
  plans: AdminPlan[];
  addons: AdminAddOn[];
  users: ManagedUser[];
  settings: SystemSettings;
  auditLogs: AdminAuditLog[];
  sampleCustomers: SampleCustomer[];
}

function createInitialStore(): AdminStore {
  const plans: AdminPlan[] = [
    {
      id: 'plan-pre-199',
      code: 'PRE_BASIC_199',
      name: 'Starter 199',
      description: 'Everyday prepaid combo with 1.5 GB/day data and unlimited calls.',
      type: 'PREPAID',
      status: 'ACTIVE',
      price: 199,
      validityDays: 28,
      dataMb: 42_000,
      voiceMinutes: null,
      smsCount: 100,
      eligibilityRules: attachRuleSummary({ customerType: 'PREPAID', kycRequired: false }),
      launchAt: daysAgoIso(120),
      retireAt: null,
      approvalStatus: 'APPROVED',
      approvedBy: 'Meera Nair',
      approvedAt: daysAgoIso(121),
      version: 1,
      versions: [],
      createdById: 'user-admin-1',
      createdByName: 'Priya Sharma',
      createdAt: daysAgoIso(125),
      updatedAt: daysAgoIso(120),
    },
    {
      id: 'plan-pre-299',
      code: 'PRE_VALUE_299',
      name: 'Value 299',
      description: 'Popular 2 GB/day prepaid pack with free national roaming.',
      type: 'PREPAID',
      status: 'ACTIVE',
      price: 299,
      validityDays: 28,
      dataMb: 56_000,
      voiceMinutes: null,
      smsCount: 100,
      eligibilityRules: attachRuleSummary({ customerType: 'PREPAID' }),
      launchAt: daysAgoIso(90),
      retireAt: null,
      approvalStatus: 'APPROVED',
      approvedBy: 'Meera Nair',
      approvedAt: daysAgoIso(92),
      version: 1,
      versions: [],
      createdById: 'user-admin-1',
      createdByName: 'Priya Sharma',
      createdAt: daysAgoIso(95),
      updatedAt: daysAgoIso(90),
    },
    {
      id: 'plan-pre-599',
      code: 'PRE_MAX_599',
      name: 'Max Data 599',
      description: 'High-data 5G-ready prepaid plan for heavy streamers.',
      type: 'PREPAID',
      status: 'ACTIVE',
      price: 599,
      validityDays: 56,
      dataMb: 140_000,
      voiceMinutes: null,
      smsCount: 300,
      eligibilityRules: attachRuleSummary({ customerType: 'PREPAID', minTenureMonths: 3 }),
      launchAt: daysAgoIso(60),
      retireAt: null,
      approvalStatus: 'APPROVED',
      approvedBy: 'Meera Nair',
      approvedAt: daysAgoIso(61),
      version: 1,
      versions: [],
      createdById: 'user-admin-1',
      createdByName: 'Priya Sharma',
      createdAt: daysAgoIso(65),
      updatedAt: daysAgoIso(60),
    },
    {
      id: 'plan-post-499',
      code: 'POST_HOME_499',
      name: 'Postpaid Classic 499',
      description: '75 GB monthly rollover data with unlimited voice & SMS.',
      type: 'POSTPAID',
      status: 'ACTIVE',
      price: 499,
      validityDays: 30,
      dataMb: 75_000,
      voiceMinutes: null,
      smsCount: null,
      eligibilityRules: attachRuleSummary({ customerType: 'POSTPAID', kycRequired: true }),
      launchAt: daysAgoIso(180),
      retireAt: null,
      approvalStatus: 'APPROVED',
      approvedBy: 'Meera Nair',
      approvedAt: daysAgoIso(182),
      version: 1,
      versions: [],
      createdById: 'user-admin-1',
      createdByName: 'Priya Sharma',
      createdAt: daysAgoIso(190),
      updatedAt: daysAgoIso(180),
    },
    {
      id: 'plan-post-999',
      code: 'POST_FAM_999',
      name: 'Family Unlimited 999',
      description: 'Shared 200 GB pool with international roaming discounts.',
      type: 'POSTPAID',
      status: 'ACTIVE',
      price: 999,
      validityDays: 30,
      dataMb: 200_000,
      voiceMinutes: null,
      smsCount: null,
      eligibilityRules: attachRuleSummary({
        customerType: 'POSTPAID',
        minTenureMonths: 6,
        kycRequired: true,
      }),
      launchAt: daysAgoIso(100),
      retireAt: null,
      approvalStatus: 'APPROVED',
      approvedBy: 'Meera Nair',
      approvedAt: daysAgoIso(102),
      version: 1,
      versions: [],
      createdById: 'user-admin-1',
      createdByName: 'Priya Sharma',
      createdAt: daysAgoIso(110),
      updatedAt: daysAgoIso(100),
    },
    {
      id: 'plan-sched-5g',
      code: 'PRE_5G_BOOST_399',
      name: '5G Booster 399',
      description: 'Future-dated 5G turbo pack hidden from catalog until launch date.',
      type: 'PREPAID',
      status: 'SCHEDULED',
      price: 399,
      validityDays: 28,
      dataMb: 84_000,
      voiceMinutes: null,
      smsCount: 200,
      eligibilityRules: attachRuleSummary({
        customerType: 'PREPAID',
        minTenureMonths: 3,
        minBalance: 50,
      }),
      launchAt: daysFromNowIso(14),
      retireAt: null,
      approvalStatus: 'APPROVED',
      approvedBy: 'Meera Nair',
      approvedAt: daysAgoIso(2),
      version: 1,
      versions: [],
      createdById: 'user-admin-1',
      createdByName: 'Priya Sharma',
      createdAt: daysAgoIso(5),
      updatedAt: daysAgoIso(2),
    },
    {
      id: 'plan-draft-student',
      code: 'PRE_STUDENT_149',
      name: 'Student Lite 149',
      description: 'Budget draft plan awaiting review before scheduling.',
      type: 'PREPAID',
      status: 'DRAFT',
      price: 149,
      validityDays: 28,
      dataMb: 28_000,
      voiceMinutes: 300,
      smsCount: 100,
      eligibilityRules: attachRuleSummary({
        customerType: 'PREPAID',
        maxTenureMonths: 12,
        kycRequired: true,
      }),
      launchAt: null,
      retireAt: null,
      approvalStatus: 'PENDING_APPROVAL',
      approvedBy: null,
      approvedAt: null,
      version: 1,
      versions: [],
      createdById: 'user-admin-1',
      createdByName: 'Priya Sharma',
      createdAt: daysAgoIso(3),
      updatedAt: daysAgoIso(1),
    },
    {
      id: 'plan-retired-99',
      code: 'PRE_LEGACY_99',
      name: 'Legacy Talk 99',
      description: 'Older voice-only plan kept for historical reference.',
      type: 'PREPAID',
      status: 'RETIRED',
      price: 99,
      validityDays: 28,
      dataMb: 1_000,
      voiceMinutes: 200,
      smsCount: 50,
      eligibilityRules: attachRuleSummary({ customerType: 'PREPAID' }),
      launchAt: daysAgoIso(400),
      retireAt: daysAgoIso(30),
      approvalStatus: 'APPROVED',
      approvedBy: 'Meera Nair',
      approvedAt: daysAgoIso(400),
      version: 1,
      versions: [],
      createdById: 'user-admin-1',
      createdByName: 'Priya Sharma',
      createdAt: daysAgoIso(410),
      updatedAt: daysAgoIso(30),
    },
  ];

  const addons: AdminAddOn[] = [
    {
      id: 'addon-data-10',
      code: 'DATA_10GB',
      name: '10 GB High-Speed Pack',
      description: 'Extra 10 GB valid alongside your active base plan.',
      category: 'DATA',
      status: 'ACTIVE',
      price: 98,
      validityDays: 28,
      dataMb: 10_240,
      voiceMinutes: null,
      smsCount: null,
      applicablePlanTypes: ['PREPAID', 'POSTPAID'],
      eligibilityRules: attachRuleSummary({ customerType: 'ALL' }),
      launchAt: daysAgoIso(60),
      approvalStatus: 'APPROVED',
      approvedBy: 'Meera Nair',
      approvedAt: daysAgoIso(61),
      createdById: 'user-admin-1',
      lastEditedById: 'user-admin-1',
      pendingChanges: null,
      createdAt: daysAgoIso(65),
      updatedAt: daysAgoIso(60),
    },
    {
      id: 'addon-roam-int',
      code: 'ROAM_INT_5D',
      name: 'International Roaming 5-Day',
      description: 'Global roaming pass with 5 GB data and 100 voice minutes.',
      category: 'ROAMING',
      status: 'ACTIVE',
      price: 699,
      validityDays: 5,
      dataMb: 5_120,
      voiceMinutes: 100,
      smsCount: 50,
      applicablePlanTypes: ['POSTPAID'],
      eligibilityRules: attachRuleSummary({ customerType: 'POSTPAID', kycRequired: true }),
      launchAt: daysAgoIso(45),
      approvalStatus: 'APPROVED',
      approvedBy: 'Meera Nair',
      approvedAt: daysAgoIso(46),
      createdById: 'user-admin-1',
      lastEditedById: 'user-admin-1',
      pendingChanges: null,
      createdAt: daysAgoIso(50),
      updatedAt: daysAgoIso(45),
    },
    {
      id: 'addon-ott-plus',
      code: 'OTT_BUNDLE_M',
      name: 'Entertainment OTT Bundle',
      description: 'Monthly access to partner streaming apps.',
      category: 'OTT',
      status: 'ACTIVE',
      price: 199,
      validityDays: 30,
      dataMb: 2_048,
      voiceMinutes: null,
      smsCount: null,
      applicablePlanTypes: ['PREPAID', 'POSTPAID'],
      eligibilityRules: attachRuleSummary({ customerType: 'ALL' }),
      launchAt: daysAgoIso(30),
      approvalStatus: 'APPROVED',
      approvedBy: 'Meera Nair',
      approvedAt: daysAgoIso(31),
      createdById: 'user-admin-1',
      lastEditedById: 'user-admin-1',
      pendingChanges: null,
      createdAt: daysAgoIso(35),
      updatedAt: daysAgoIso(30),
    },
    {
      id: 'addon-sms-500',
      code: 'SMS_500_PACK',
      name: '500 SMS Booster',
      description: 'Bulk SMS allowance for prepaid and postpaid users.',
      category: 'SMS',
      status: 'DRAFT',
      price: 49,
      validityDays: 28,
      dataMb: null,
      voiceMinutes: null,
      smsCount: 500,
      applicablePlanTypes: ['PREPAID'],
      eligibilityRules: attachRuleSummary({ customerType: 'PREPAID' }),
      launchAt: null,
      approvalStatus: 'PENDING_APPROVAL',
      approvedBy: null,
      approvedAt: null,
      createdById: 'user-admin-1',
      lastEditedById: 'user-admin-1',
      pendingChanges: null,
      createdAt: daysAgoIso(4),
      updatedAt: daysAgoIso(1),
    },
  ];

  const users: ManagedUser[] = [
    {
      id: 'user-superadmin-1',
      fullName: 'Vikram Singh',
      email: 'admin@example.com',
      phone: '+919876500000',
      role: 'ADMINISTRATOR',
      status: 'ACTIVE',
      lastLoginAt: daysAgoIso(0),
      createdAt: daysAgoIso(250),
      updatedAt: daysAgoIso(0),
    },
    {
      id: 'user-admin-1',
      fullName: 'Priya Sharma',
      email: 'productadmin@example.com',
      phone: '+919876500001',
      role: 'PRODUCT_ADMIN',
      status: 'ACTIVE',
      lastLoginAt: daysAgoIso(0),
      createdAt: daysAgoIso(200),
      updatedAt: daysAgoIso(0),
    },
    {
      id: 'user-admin-2',
      fullName: 'Rohan Deshmukh',
      email: 'productadmin2@example.com',
      phone: '+919876500002',
      role: 'PRODUCT_ADMIN',
      status: 'ACTIVE',
      lastLoginAt: daysAgoIso(2),
      createdAt: daysAgoIso(180),
      updatedAt: daysAgoIso(2),
    },
    {
      id: 'user-sup-1',
      fullName: 'Meera Nair',
      email: 'supervisor@example.com',
      phone: '+919876500003',
      role: 'SUPERVISOR',
      status: 'ACTIVE',
      lastLoginAt: daysAgoIso(1),
      createdAt: daysAgoIso(220),
      updatedAt: daysAgoIso(1),
    },
    {
      id: 'user-agent-1',
      fullName: 'Arjun Patel',
      email: 'agent1@example.com',
      phone: '+919876500004',
      role: 'AGENT',
      status: 'ACTIVE',
      lastLoginAt: daysAgoIso(0),
      createdAt: daysAgoIso(150),
      updatedAt: daysAgoIso(0),
    },
    {
      id: 'user-agent-2',
      fullName: 'Kavya Reddy',
      email: 'agent2@example.com',
      phone: '+919876500005',
      role: 'AGENT',
      status: 'LOCKED',
      lastLoginAt: daysAgoIso(10),
      createdAt: daysAgoIso(140),
      updatedAt: daysAgoIso(4),
    },
    {
      id: 'user-cust-1',
      fullName: 'Aarav Mehta',
      email: 'customer1@example.com',
      phone: '+919876511001',
      role: 'CUSTOMER',
      status: 'ACTIVE',
      lastLoginAt: daysAgoIso(1),
      createdAt: daysAgoIso(120),
      updatedAt: daysAgoIso(1),
    },
  ];

  const settings: SystemSettings = {
    goodwillApprovalThreshold: 500,
    maxActivePlansPerType: 25,
    defaultPlanValidityDays: 28,
    maxScheduledLaunchesAheadDays: 180,
    requireTwoPersonApproval: true,
    lowDataAlertThresholdPct: 80,
    otpExpirySeconds: 300,
    maxFailedLoginAttempts: 3,
    currency: 'INR',
    updatedAt: daysAgoIso(7),
    updatedBy: 'Priya Sharma',
  };

  const sampleCustomers: SampleCustomer[] = [
    { id: 'c1', customerNumber: 'CUST-1001', name: 'Aarav Mehta', type: 'PREPAID', currentPlanCode: 'PRE_VALUE_299', currentPlanPrice: 299, tenureMonths: 14, balance: 240, kycVerified: true },
    { id: 'c2', customerNumber: 'CUST-1002', name: 'Diya Kapoor', type: 'PREPAID', currentPlanCode: 'PRE_BASIC_199', currentPlanPrice: 199, tenureMonths: 2, balance: 45, kycVerified: true },
    { id: 'c3', customerNumber: 'CUST-1003', name: 'Vikram Rao', type: 'PREPAID', currentPlanCode: 'PRE_MAX_599', currentPlanPrice: 599, tenureMonths: 26, balance: 620, kycVerified: true },
    { id: 'c4', customerNumber: 'CUST-1004', name: 'Ananya Joshi', type: 'PREPAID', currentPlanCode: 'PRE_BASIC_199', currentPlanPrice: 199, tenureMonths: 5, balance: 120, kycVerified: false },
    { id: 'c5', customerNumber: 'CUST-1005', name: 'Siddharth Iyer', type: 'PREPAID', currentPlanCode: 'PRE_VALUE_299', currentPlanPrice: 299, tenureMonths: 9, balance: 350, kycVerified: true },
    { id: 'c6', customerNumber: 'CUST-1006', name: 'Neha Verma', type: 'PREPAID', currentPlanCode: 'PRE_VALUE_299', currentPlanPrice: 299, tenureMonths: 1, balance: 85, kycVerified: true },
    { id: 'c7', customerNumber: 'CUST-1007', name: 'Kabir Malhotra', type: 'POSTPAID', currentPlanCode: 'POST_HOME_499', currentPlanPrice: 499, tenureMonths: 18, balance: 0, kycVerified: true },
    { id: 'c8', customerNumber: 'CUST-1008', name: 'Ishita Sen', type: 'POSTPAID', currentPlanCode: 'POST_FAM_999', currentPlanPrice: 999, tenureMonths: 32, balance: 450, kycVerified: true },
    { id: 'c9', customerNumber: 'CUST-1009', name: 'Raghav Kulkarni', type: 'POSTPAID', currentPlanCode: 'POST_HOME_499', currentPlanPrice: 499, tenureMonths: 4, balance: 1200, kycVerified: true },
    { id: 'c10', customerNumber: 'CUST-1010', name: 'Sneha Menon', type: 'PREPAID', currentPlanCode: 'PRE_BASIC_199', currentPlanPrice: 199, tenureMonths: 7, balance: 15, kycVerified: true },
    { id: 'c11', customerNumber: 'CUST-1011', name: 'Dev Agarwal', type: 'POSTPAID', currentPlanCode: 'POST_HOME_499', currentPlanPrice: 499, tenureMonths: 11, balance: 300, kycVerified: false },
    { id: 'c12', customerNumber: 'CUST-1012', name: 'Pooja Bhatia', type: 'PREPAID', currentPlanCode: 'PRE_MAX_599', currentPlanPrice: 599, tenureMonths: 19, balance: 480, kycVerified: true },
  ];

  const auditLogs: AdminAuditLog[] = [
    {
      id: 'aud-1',
      actorId: 'user-admin-1',
      actorName: 'Priya Sharma',
      actorRole: 'PRODUCT_ADMIN',
      action: 'LAUNCH_SCHEDULED',
      entityType: 'Plan',
      entityId: 'plan-sched-5g',
      summary: 'Scheduled "5G Booster 399" for launch in 14 days',
      metadata: { code: 'PRE_5G_BOOST_399', launchAt: daysFromNowIso(14) },
      ipAddress: '127.0.0.1',
      createdAt: daysAgoIso(2),
    },
    {
      id: 'aud-2',
      actorId: 'user-admin-1',
      actorName: 'Priya Sharma',
      actorRole: 'PRODUCT_ADMIN',
      action: 'PLAN_CREATED',
      entityType: 'Plan',
      entityId: 'plan-draft-student',
      summary: 'Created draft plan "Student Lite 149" with eligibility rules',
      metadata: { code: 'PRE_STUDENT_149', price: 149 },
      ipAddress: '127.0.0.1',
      createdAt: daysAgoIso(3),
    },
    {
      id: 'aud-3',
      actorId: 'user-admin-1',
      actorName: 'Priya Sharma',
      actorRole: 'PRODUCT_ADMIN',
      action: 'ADDON_CREATED',
      entityType: 'AddOn',
      entityId: 'addon-sms-500',
      summary: 'Saved add-on "500 SMS Booster" as draft',
      metadata: { code: 'SMS_500_PACK', price: 49 },
      ipAddress: '127.0.0.1',
      createdAt: daysAgoIso(4),
    },
    {
      id: 'aud-4',
      actorId: 'user-admin-1',
      actorName: 'Priya Sharma',
      actorRole: 'PRODUCT_ADMIN',
      action: 'SETTINGS_UPDATED',
      entityType: 'SystemSettings',
      entityId: 'global',
      summary: 'Set goodwill approval threshold to ₹500',
      metadata: { goodwillApprovalThreshold: 500 },
      ipAddress: '127.0.0.1',
      createdAt: daysAgoIso(7),
    },
  ];

  return { plans, addons, users, settings, auditLogs, sampleCustomers };
}

/** Real admin data: starts empty. Only the system settings get defaults. */
function createEmptyStore(): AdminStore {
  const { settings } = createInitialStore();
  return {
    plans: [],
    addons: [],
    users: [],
    settings: { ...settings, updatedAt: nowIso(), updatedBy: 'system' },
    auditLogs: [],
    sampleCustomers: [],
  };
}

/** Default store, used unless a request asks for sample data. */
export const liveStore: AdminStore = createEmptyStore();
/** Sample data, used only when the client sends `X-Sample-Data: 1`. */
export const sampleStore: AdminStore = createInitialStore();

const activeStore = new AsyncLocalStorage<AdminStore>();

/** Runs `fn` (and everything it awaits) against the sample or the live store. */
export function withAdminStore<T>(useSample: boolean, fn: () => T): T {
  return activeStore.run(useSample ? sampleStore : liveStore, fn);
}

/** The store for the current request: live by default, sample on request. */
export const store: AdminStore = new Proxy({} as AdminStore, {
  get: (_target, key) => Reflect.get(activeStore.getStore() ?? liveStore, key),
  set: (_target, key, value) => Reflect.set(activeStore.getStore() ?? liveStore, key, value),
});

/** Checks whether a rule set has logical conflicts that no customer can satisfy. */
export function detectRuleConflicts(
  rules: EligibilityRules | null | undefined,
  customers: SampleCustomer[],
): RuleConflict[] {
  const conflicts: RuleConflict[] = [];
  if (!rules) return conflicts;

  if (
    rules.minTenureMonths !== null &&
    rules.minTenureMonths !== undefined &&
    rules.maxTenureMonths !== null &&
    rules.maxTenureMonths !== undefined &&
    rules.minTenureMonths > rules.maxTenureMonths
  ) {
    conflicts.push({
      severity: 'error',
      rule: 'tenure',
      message: `Minimum tenure (${rules.minTenureMonths} mo) exceeds maximum tenure (${rules.maxTenureMonths} mo) — no customer can satisfy this.`,
    });
  }

  if (
    rules.minBalance !== null &&
    rules.minBalance !== undefined &&
    rules.maxBalance !== null &&
    rules.maxBalance !== undefined &&
    rules.minBalance > rules.maxBalance
  ) {
    conflicts.push({
      severity: 'error',
      rule: 'balance',
      message: `Minimum balance (₹${rules.minBalance}) exceeds maximum balance (₹${rules.maxBalance}) — no customer can satisfy this.`,
    });
  }

  if (rules.allowedCurrentPlans?.length && rules.excludedCurrentPlans?.length) {
    const overlap = rules.allowedCurrentPlans.filter((p) =>
      rules.excludedCurrentPlans!.includes(p),
    );
    if (overlap.length > 0) {
      conflicts.push({
        severity: 'error',
        rule: 'currentPlan',
        message: `Plan(s) ${overlap.join(', ')} are both required and excluded.`,
      });
    }
  }

  if (rules.customerType && rules.customerType !== 'ALL' && rules.allowedCurrentPlans?.length) {
    const mismatched = rules.allowedCurrentPlans.filter((code) => {
      const upper = code.toUpperCase();
      if (rules.customerType === 'PREPAID') return upper.startsWith('POST_');
      return upper.startsWith('PRE_');
    });
    if (mismatched.length > 0) {
      conflicts.push({
        severity: 'warning',
        rule: 'customerType',
        message: `Customer type is ${rules.customerType} but allowed plans include ${mismatched.join(', ')}.`,
      });
    }
  }

  // Flag unsatisfiable if 0 customers match even without static contradiction.
  const matched = customers.filter((c) => evaluateCustomerRules(c, rules).length === 0);
  if (matched.length === 0 && conflicts.every((c) => c.severity !== 'error')) {
    conflicts.push({
      severity: 'error',
      rule: 'overall',
      message: 'No sample customer can satisfy the combined eligibility rules.',
    });
  }

  return conflicts;
}

/** Returns human-readable reasons why a customer is excluded (empty = eligible). */
export function evaluateCustomerRules(
  customer: SampleCustomer,
  rules: EligibilityRules | null | undefined,
): Array<{ rule: string; label: string }> {
  const reasons: Array<{ rule: string; label: string }> = [];
  if (!rules) return reasons;

  if (rules.customerType && rules.customerType !== 'ALL' && customer.type !== rules.customerType) {
    reasons.push({
      rule: 'customerType',
      label: `Requires ${rules.customerType} account`,
    });
  }
  if (
    rules.minTenureMonths !== null &&
    rules.minTenureMonths !== undefined &&
    customer.tenureMonths < rules.minTenureMonths
  ) {
    reasons.push({
      rule: 'minTenureMonths',
      label: `Tenure < ${rules.minTenureMonths} months`,
    });
  }
  if (
    rules.maxTenureMonths !== null &&
    rules.maxTenureMonths !== undefined &&
    customer.tenureMonths > rules.maxTenureMonths
  ) {
    reasons.push({
      rule: 'maxTenureMonths',
      label: `Tenure > ${rules.maxTenureMonths} months`,
    });
  }
  if (
    rules.minBalance !== null &&
    rules.minBalance !== undefined &&
    customer.balance < rules.minBalance
  ) {
    reasons.push({
      rule: 'minBalance',
      label: `Balance < ₹${rules.minBalance}`,
    });
  }
  if (
    rules.maxBalance !== null &&
    rules.maxBalance !== undefined &&
    customer.balance > rules.maxBalance
  ) {
    reasons.push({
      rule: 'maxBalance',
      label: `Balance > ₹${rules.maxBalance}`,
    });
  }
  if (
    rules.allowedCurrentPlans &&
    rules.allowedCurrentPlans.length > 0 &&
    !rules.allowedCurrentPlans.includes(customer.currentPlanCode)
  ) {
    reasons.push({
      rule: 'allowedCurrentPlans',
      label: `Current plan not in allowed list`,
    });
  }
  if (
    rules.excludedCurrentPlans &&
    rules.excludedCurrentPlans.length > 0 &&
    rules.excludedCurrentPlans.includes(customer.currentPlanCode)
  ) {
    reasons.push({
      rule: 'excludedCurrentPlans',
      label: `Current plan (${customer.currentPlanCode}) is excluded`,
    });
  }
  if (rules.kycRequired && !customer.kycVerified) {
    reasons.push({
      rule: 'kycRequired',
      label: 'KYC verification required',
    });
  }

  return reasons;
}

export function runLaunchSimulation(input: {
  planId?: string;
  name: string;
  type: 'PREPAID' | 'POSTPAID';
  price: number;
  dataMb?: number | null;
  switchingRatePct: number;
  eligibilityRules: EligibilityRules | null;
}): LaunchSimulationResult {
  const customers = store.sampleCustomers;
  const exclusionCounts = new Map<string, { label: string; count: number }>();
  const sampleEligible: SampleCustomer[] = [];
  const sampleExcluded: Array<{ customer: SampleCustomer; reasons: string[] }> = [];

  for (const c of customers) {
    const reasons = evaluateCustomerRules(c, input.eligibilityRules);
    if (reasons.length === 0) {
      sampleEligible.push(c);
    } else {
      sampleExcluded.push({ customer: c, reasons: reasons.map((r) => r.label) });
      for (const r of reasons) {
        const prev = exclusionCounts.get(r.rule) ?? { label: r.label, count: 0 };
        prev.count += 1;
        exclusionCounts.set(r.rule, prev);
      }
    }
  }

  const exclusionsByRule: RuleExclusionStat[] = [...exclusionCounts.entries()]
    .map(([rule, v]) => ({ rule, label: v.label, excludedCount: v.count }))
    .sort((a, b) => b.excludedCount - a.excludedCount);

  const eligibleCount = sampleEligible.length;
  const ineligibleCount = sampleExcluded.length;
  const totalCustomers = customers.length;
  const eligibilityRatePct =
    totalCustomers > 0 ? Math.round((eligibleCount / totalCustomers) * 100) : 0;

  const projectedSwitchers = Math.round((eligibleCount * input.switchingRatePct) / 100);
  const currentAvgArpuEligible =
    eligibleCount > 0
      ? Math.round(
          sampleEligible.reduce((sum, c) => sum + c.currentPlanPrice, 0) / eligibleCount,
        )
      : 0;
  const projectedMonthlyRevenueDelta = Math.round(
    projectedSwitchers * (input.price - currentAvgArpuEligible),
  );

  // Detect overlapping active/scheduled plans (same type & price within 20%).
  const overlappingPlans: OverlappingPlan[] = store.plans
    .filter((p) => p.id !== input.planId && p.status !== 'RETIRED' && p.type === input.type)
    .filter((p) => {
      const priceDiff = Math.abs(p.price - input.price) / Math.max(p.price, input.price);
      return priceDiff <= 0.25;
    })
    .map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      type: p.type,
      price: p.price,
      dataMb: p.dataMb,
      reason: `Same type (${p.type}) and price within 25% (₹${p.price} vs ₹${input.price}).`,
    }));

  const conflicts = detectRuleConflicts(input.eligibilityRules, customers);

  return {
    planName: input.name,
    planType: input.type,
    price: input.price,
    switchingRatePct: input.switchingRatePct,
    totalCustomers,
    eligibleCount,
    ineligibleCount,
    eligibilityRatePct,
    projectedSwitchers,
    currentAvgArpuEligible,
    projectedMonthlyRevenueDelta,
    projectedAnnualRevenueDelta: projectedMonthlyRevenueDelta * 12,
    ruleSentences: describeEligibilityRules(input.eligibilityRules),
    exclusionsByRule,
    conflicts,
    overlappingPlans,
    sampleEligible,
    sampleExcluded,
  };
}

export function appendAuditLog(entry: {
  actorId: string | null;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  metadata?: Record<string, unknown> | null;
  ipAddress?: string | null;
}): AdminAuditLog {
  const log: AdminAuditLog = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    actorId: entry.actorId,
    actorName: entry.actorName,
    actorRole: entry.actorRole,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId,
    summary: entry.summary,
    metadata: entry.metadata ?? null,
    ipAddress: entry.ipAddress ?? null,
    createdAt: nowIso(),
  };
  store.auditLogs.unshift(log);
  return log;
}

export function isPlanLaunchDue(plan: AdminPlan, now = new Date()): boolean {
  if (plan.status === 'RETIRED' || plan.status === 'DRAFT') return false;
  if (plan.retireAt && new Date(plan.retireAt) <= now) return false;
  if (!plan.launchAt) return plan.status === 'ACTIVE';
  return new Date(plan.launchAt) <= now;
}

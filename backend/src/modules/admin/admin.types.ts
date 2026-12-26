import type { Role } from '../../config/permissions';

export type PlanType = 'PREPAID' | 'POSTPAID';
export type PlanStatus = 'DRAFT' | 'SCHEDULED' | 'ACTIVE' | 'RETIRED';
export type AddOnCategory = 'DATA' | 'VOICE' | 'SMS' | 'ROAMING' | 'OTT';
export type UserStatus = 'ACTIVE' | 'LOCKED' | 'DISABLED';
export type ApprovalStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED';

export interface EligibilityRules {
  customerType?: 'ALL' | 'PREPAID' | 'POSTPAID';
  minTenureMonths?: number | null;
  maxTenureMonths?: number | null;
  minBalance?: number | null;
  maxBalance?: number | null;
  allowedCurrentPlans?: string[];
  excludedCurrentPlans?: string[];
  kycRequired?: boolean;
  /** Optional raw human-readable sentences generated from the structured fields. */
  summary?: string[];
}

export interface PlanVersion {
  version: number;
  snapshot: Omit<AdminPlan, 'versions'>;
  savedAt: string;
  savedBy: string;
  reason: string;
}

export interface AdminPlan {
  id: string;
  code: string;
  name: string;
  description: string | null;
  type: PlanType;
  status: PlanStatus;
  price: number;
  validityDays: number;
  /** null = unlimited */
  dataMb: number | null;
  voiceMinutes: number | null;
  smsCount: number | null;
  eligibilityRules: EligibilityRules | null;
  launchAt: string | null;
  retireAt: string | null;
  approvalStatus: ApprovalStatus;
  approvedBy: string | null;
  approvedAt: string | null;
  lastEditedById?: string | null;
  /** All user IDs who contributed to the current pending draft/change (none may approve). */
  pendingContributors?: string[];
  /** Staged commercial changes awaiting two-person approval (live fields stay untouched). */
  pendingChanges?: Record<string, unknown> | null;
  version: number;
  versions: PlanVersion[];
  createdById: string | null;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAddOn {
  id: string;
  code: string;
  name: string;
  description: string | null;
  category: AddOnCategory;
  status: PlanStatus;
  price: number;
  validityDays: number;
  dataMb: number | null;
  voiceMinutes: number | null;
  smsCount: number | null;
  applicablePlanTypes: PlanType[];
  eligibilityRules: EligibilityRules | null;
  launchAt: string | null;
  approvalStatus: ApprovalStatus;
  approvedBy: string | null;
  approvedAt: string | null;
  createdById: string | null;
  lastEditedById?: string | null;
  /** All user IDs who contributed to the current pending draft/change (none may approve). */
  pendingContributors?: string[];
  /** Staged changes awaiting two-person approval (live fields stay untouched). */
  pendingChanges?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface ManagedUser {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: Role;
  status: UserStatus;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SystemSettings {
  goodwillApprovalThreshold: number;
  maxActivePlansPerType: number;
  defaultPlanValidityDays: number;
  maxScheduledLaunchesAheadDays: number;
  requireTwoPersonApproval: boolean;
  lowDataAlertThresholdPct: number;
  otpExpirySeconds: number;
  maxFailedLoginAttempts: number;
  currency: string;
  updatedAt: string;
  updatedBy: string;
}

export interface AdminAuditLog {
  id: string;
  actorId: string | null;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
}

export interface SampleCustomer {
  id: string;
  customerNumber: string;
  name: string;
  type: PlanType;
  currentPlanCode: string;
  currentPlanPrice: number;
  tenureMonths: number;
  balance: number;
  kycVerified: boolean;
}

export interface RuleConflict {
  severity: 'error' | 'warning';
  rule: string;
  message: string;
}

export interface RuleExclusionStat {
  rule: string;
  label: string;
  excludedCount: number;
}

export interface OverlappingPlan {
  id: string;
  code: string;
  name: string;
  type: PlanType;
  price: number;
  dataMb: number | null;
  reason: string;
}

export interface LaunchSimulationResult {
  planName: string;
  planType: PlanType;
  price: number;
  switchingRatePct: number;
  totalCustomers: number;
  eligibleCount: number;
  ineligibleCount: number;
  eligibilityRatePct: number;
  projectedSwitchers: number;
  currentAvgArpuEligible: number;
  projectedMonthlyRevenueDelta: number;
  projectedAnnualRevenueDelta: number;
  ruleSentences: string[];
  exclusionsByRule: RuleExclusionStat[];
  conflicts: RuleConflict[];
  overlappingPlans: OverlappingPlan[];
  sampleEligible: SampleCustomer[];
  sampleExcluded: Array<{ customer: SampleCustomer; reasons: string[] }>;
}

export interface AdminDashboardSummary {
  counts: {
    activePlans: number;
    prepaidActivePlans: number;
    postpaidActivePlans: number;
    draftPlans: number;
    scheduledPlans: number;
    retiredPlans: number;
    activeAddOns: number;
    draftAddOns: number;
    totalUsers: number;
    auditEvents: number;
  };
  goodwillApprovalThreshold: number;
  upcomingLaunches: AdminPlan[];
  recentChanges: AdminAuditLog[];
}

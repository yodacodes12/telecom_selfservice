import crypto from 'node:crypto';
import type { Role } from '../../config/permissions';
import { AppError } from '../../utils/AppError';
import {
  appendAuditLog,
  attachRuleSummary,
  isPlanLaunchDue,
  runLaunchSimulation,
  store,
} from './admin.store';
import type {
  AdminAddOn,
  AdminDashboardSummary,
  AdminPlan,
  EligibilityRules,
  ManagedUser,
  PlanStatus,
  SystemSettings,
} from './admin.types';

export interface Actor {
  id: string;
  name: string;
  role: string;
  ip?: string | null;
}

function cloneSnapshot(plan: AdminPlan): Omit<AdminPlan, 'versions'> {
  const { versions: _ignored, ...rest } = plan;
  void _ignored;
  return JSON.parse(JSON.stringify(rest)) as Omit<AdminPlan, 'versions'>;
}

export function getDashboardSummary(): AdminDashboardSummary {
  const activePlans = store.plans.filter((p) => p.status === 'ACTIVE');
  const now = new Date();
  const upcomingLaunches = store.plans
    .filter((p) => p.status === 'SCHEDULED' && p.launchAt && new Date(p.launchAt) > now)
    .sort((a, b) => new Date(a.launchAt!).getTime() - new Date(b.launchAt!).getTime());

  return {
    counts: {
      activePlans: activePlans.length,
      prepaidActivePlans: activePlans.filter((p) => p.type === 'PREPAID').length,
      postpaidActivePlans: activePlans.filter((p) => p.type === 'POSTPAID').length,
      draftPlans: store.plans.filter((p) => p.status === 'DRAFT').length,
      scheduledPlans: upcomingLaunches.length,
      retiredPlans: store.plans.filter((p) => p.status === 'RETIRED').length,
      activeAddOns: store.addons.filter((a) => a.status === 'ACTIVE').length,
      draftAddOns: store.addons.filter((a) => a.status === 'DRAFT').length,
      totalUsers: store.users.length,
      auditEvents: store.auditLogs.length,
    },
    goodwillApprovalThreshold: store.settings.goodwillApprovalThreshold,
    upcomingLaunches,
    recentChanges: store.auditLogs.slice(0, 8),
  };
}

/** AC-07: Only returns plans whose launch date has arrived (future-dated plans are hidden). */
export function getLaunchedCatalog(type?: 'PREPAID' | 'POSTPAID'): AdminPlan[] {
  const now = new Date();
  return store.plans
    .filter((p) => (!type || p.type === type) && isPlanLaunchDue(p, now))
    .sort((a, b) => a.price - b.price);
}

export function listPlans(filters?: { status?: PlanStatus; type?: 'PREPAID' | 'POSTPAID' }): AdminPlan[] {
  return store.plans.filter(
    (p) =>
      (!filters?.status || p.status === filters.status) &&
      (!filters?.type || p.type === filters.type),
  );
}

export function getPlanById(id: string): AdminPlan {
  const plan = store.plans.find((p) => p.id === id);
  if (!plan) throw AppError.notFound('Plan not found');
  return plan;
}

export function createPlan(
  input: {
    code: string;
    name: string;
    description?: string | null;
    type: 'PREPAID' | 'POSTPAID';
    status?: PlanStatus;
    price: number;
    validityDays: number;
    dataMb?: number | null;
    voiceMinutes?: number | null;
    smsCount?: number | null;
    eligibilityRules?: EligibilityRules | null;
    launchAt?: string | null;
    retireAt?: string | null;
  },
  actor: Actor,
): AdminPlan {
  const code = input.code.toUpperCase();
  if (store.plans.some((p) => p.code.toUpperCase() === code)) {
    throw AppError.conflict(`A plan with code "${code}" already exists`);
  }

  const now = new Date().toISOString();
  const launchDate = input.launchAt ? new Date(input.launchAt) : null;
  let status: PlanStatus = input.status ?? 'DRAFT';
  if (launchDate && launchDate > new Date() && status === 'ACTIVE') {
    status = 'SCHEDULED';
  }

  const plan: AdminPlan = {
    id: `plan-${crypto.randomUUID().slice(0, 8)}`,
    code,
    name: input.name,
    description: input.description ?? null,
    type: input.type,
    status,
    price: input.price,
    validityDays: input.validityDays,
    dataMb: input.dataMb ?? null,
    voiceMinutes: input.voiceMinutes ?? null,
    smsCount: input.smsCount ?? null,
    eligibilityRules: attachRuleSummary(input.eligibilityRules ?? { customerType: input.type }),
    launchAt: launchDate ? launchDate.toISOString() : null,
    retireAt: input.retireAt ? new Date(input.retireAt).toISOString() : null,
    approvalStatus: store.settings.requireTwoPersonApproval ? 'PENDING_APPROVAL' : 'APPROVED',
    approvedBy: store.settings.requireTwoPersonApproval ? null : actor.name,
    approvedAt: store.settings.requireTwoPersonApproval ? null : now,
    version: 1,
    versions: [],
    createdById: actor.id,
    createdByName: actor.name,
    createdAt: now,
    updatedAt: now,
  };

  store.plans.unshift(plan);
  appendAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'PLAN_CREATED',
    entityType: 'Plan',
    entityId: plan.id,
    summary: `Created plan "${plan.name}" (${plan.code}) as ${plan.status}`,
    metadata: { code: plan.code, type: plan.type, price: plan.price, status: plan.status },
    ipAddress: actor.ip,
  });

  return plan;
}

export function updatePlan(
  id: string,
  input: Partial<{
    code: string;
    name: string;
    description: string | null;
    type: 'PREPAID' | 'POSTPAID';
    status: PlanStatus;
    price: number;
    validityDays: number;
    dataMb: number | null;
    voiceMinutes: number | null;
    smsCount: number | null;
    eligibilityRules: EligibilityRules | null;
    launchAt: string | null;
    retireAt: string | null;
    reason: string;
  }>,
  actor: Actor,
): AdminPlan {
  const plan = getPlanById(id);

  if (input.code && input.code.toUpperCase() !== plan.code.toUpperCase()) {
    const code = input.code.toUpperCase();
    if (store.plans.some((p) => p.id !== id && p.code.toUpperCase() === code)) {
      throw AppError.conflict(`A plan with code "${code}" already exists`);
    }
  }

  // Snapshot previous state for version history & rollback.
  plan.versions.push({
    version: plan.version,
    snapshot: cloneSnapshot(plan),
    savedAt: new Date().toISOString(),
    savedBy: actor.name,
    reason: input.reason ?? 'Updated plan configuration',
  });

  const changes: Record<string, unknown> = {};
  if (input.code !== undefined) {
    plan.code = input.code.toUpperCase();
    changes.code = plan.code;
  }
  if (input.name !== undefined) {
    plan.name = input.name;
    changes.name = plan.name;
  }
  if (input.description !== undefined) plan.description = input.description;
  if (input.type !== undefined) {
    plan.type = input.type;
    changes.type = plan.type;
  }
  if (input.price !== undefined) {
    plan.price = input.price;
    changes.price = plan.price;
  }
  if (input.validityDays !== undefined) {
    plan.validityDays = input.validityDays;
    changes.validityDays = plan.validityDays;
  }
  if (input.dataMb !== undefined) plan.dataMb = input.dataMb;
  if (input.voiceMinutes !== undefined) plan.voiceMinutes = input.voiceMinutes;
  if (input.smsCount !== undefined) plan.smsCount = input.smsCount;
  if (input.eligibilityRules !== undefined) {
    plan.eligibilityRules = attachRuleSummary(input.eligibilityRules);
    changes.eligibilityRules = plan.eligibilityRules;
  }
  if (input.launchAt !== undefined) {
    plan.launchAt = input.launchAt ? new Date(input.launchAt).toISOString() : null;
    changes.launchAt = plan.launchAt;
  }
  if (input.retireAt !== undefined) {
    plan.retireAt = input.retireAt ? new Date(input.retireAt).toISOString() : null;
    changes.retireAt = plan.retireAt;
  }
  if (input.status !== undefined) {
    plan.status = input.status;
    changes.status = plan.status;
  }

  plan.version += 1;
  plan.updatedAt = new Date().toISOString();

  appendAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'PLAN_UPDATED',
    entityType: 'Plan',
    entityId: plan.id,
    summary: `Updated plan "${plan.name}" (v${plan.version})`,
    metadata: { version: plan.version, changes },
    ipAddress: actor.ip,
  });

  return plan;
}

export function retirePlan(id: string, actor: Actor): AdminPlan {
  const plan = getPlanById(id);
  plan.versions.push({
    version: plan.version,
    snapshot: cloneSnapshot(plan),
    savedAt: new Date().toISOString(),
    savedBy: actor.name,
    reason: 'Before retiring plan',
  });
  plan.status = 'RETIRED';
  plan.retireAt = new Date().toISOString();
  plan.version += 1;
  plan.updatedAt = plan.retireAt;

  appendAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'PLAN_RETIRED',
    entityType: 'Plan',
    entityId: plan.id,
    summary: `Retired plan "${plan.name}" (${plan.code})`,
    metadata: { code: plan.code, version: plan.version },
    ipAddress: actor.ip,
  });
  return plan;
}

export function rollbackPlan(id: string, targetVersion: number, actor: Actor): AdminPlan {
  const plan = getPlanById(id);
  const record = plan.versions.find((v) => v.version === targetVersion);
  if (!record) throw AppError.notFound(`Version ${targetVersion} not found for plan ${plan.code}`);

  plan.versions.push({
    version: plan.version,
    snapshot: cloneSnapshot(plan),
    savedAt: new Date().toISOString(),
    savedBy: actor.name,
    reason: `Before rollback to v${targetVersion}`,
  });

  const snap = record.snapshot;
  plan.name = snap.name;
  plan.description = snap.description;
  plan.type = snap.type;
  plan.status = snap.status;
  plan.price = snap.price;
  plan.validityDays = snap.validityDays;
  plan.dataMb = snap.dataMb;
  plan.voiceMinutes = snap.voiceMinutes;
  plan.smsCount = snap.smsCount;
  plan.eligibilityRules = attachRuleSummary(snap.eligibilityRules);
  plan.launchAt = snap.launchAt;
  plan.retireAt = snap.retireAt;
  plan.version += 1;
  plan.updatedAt = new Date().toISOString();

  appendAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'PLAN_ROLLED_BACK',
    entityType: 'Plan',
    entityId: plan.id,
    summary: `Rolled back plan "${plan.name}" to v${targetVersion} (now v${plan.version})`,
    metadata: { restoredVersion: targetVersion, newVersion: plan.version },
    ipAddress: actor.ip,
  });
  return plan;
}

export function approvePlan(id: string, actor: Actor): AdminPlan {
  const plan = getPlanById(id);
  plan.approvalStatus = 'APPROVED';
  plan.approvedBy = actor.name;
  plan.approvedAt = new Date().toISOString();
  plan.updatedAt = plan.approvedAt;

  appendAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'PLAN_APPROVED',
    entityType: 'Plan',
    entityId: plan.id,
    summary: `Approved plan "${plan.name}" for publishing`,
    metadata: { code: plan.code },
    ipAddress: actor.ip,
  });
  return plan;
}

export function setEligibilityRules(
  planId: string,
  rules: EligibilityRules,
  actor: Actor,
): AdminPlan {
  const plan = updatePlan(
    planId,
    { eligibilityRules: rules, reason: 'Updated eligibility rules' },
    actor,
  );
  return plan;
}

export function scheduleLaunch(planId: string, launchAt: string, actor: Actor): AdminPlan {
  const target = new Date(launchAt);
  const now = new Date();
  const nextStatus: PlanStatus = target > now ? 'SCHEDULED' : 'ACTIVE';
  const plan = updatePlan(
    planId,
    {
      launchAt: target.toISOString(),
      status: nextStatus,
      reason: `Scheduled launch for ${target.toISOString()}`,
    },
    actor,
  );
  appendAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'LAUNCH_SCHEDULED',
    entityType: 'Plan',
    entityId: plan.id,
    summary: `Scheduled "${plan.name}" for launch on ${target.toISOString().slice(0, 10)} (${nextStatus})`,
    metadata: { launchAt: plan.launchAt, status: nextStatus },
    ipAddress: actor.ip,
  });
  return plan;
}

// --- Add-ons ---

export function listAddOns(): AdminAddOn[] {
  return store.addons;
}

export function createAddOn(
  input: {
    code: string;
    name: string;
    description?: string | null;
    category: AdminAddOn['category'];
    status?: PlanStatus;
    price: number;
    validityDays: number;
    dataMb?: number | null;
    voiceMinutes?: number | null;
    smsCount?: number | null;
    applicablePlanTypes?: ('PREPAID' | 'POSTPAID')[];
    eligibilityRules?: EligibilityRules | null;
    launchAt?: string | null;
  },
  actor: Actor,
): AdminAddOn {
  const code = input.code.toUpperCase();
  if (store.addons.some((a) => a.code.toUpperCase() === code)) {
    throw AppError.conflict(`An add-on with code "${code}" already exists`);
  }
  const now = new Date().toISOString();
  const addon: AdminAddOn = {
    id: `addon-${crypto.randomUUID().slice(0, 8)}`,
    code,
    name: input.name,
    description: input.description ?? null,
    category: input.category,
    status: input.status ?? 'DRAFT',
    price: input.price,
    validityDays: input.validityDays,
    dataMb: input.dataMb ?? null,
    voiceMinutes: input.voiceMinutes ?? null,
    smsCount: input.smsCount ?? null,
    applicablePlanTypes: input.applicablePlanTypes ?? ['PREPAID', 'POSTPAID'],
    eligibilityRules: attachRuleSummary(input.eligibilityRules ?? { customerType: 'ALL' }),
    launchAt: input.launchAt ? new Date(input.launchAt).toISOString() : null,
    createdAt: now,
    updatedAt: now,
  };
  store.addons.unshift(addon);
  appendAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'ADDON_CREATED',
    entityType: 'AddOn',
    entityId: addon.id,
    summary: `Created add-on "${addon.name}" (${addon.code})`,
    metadata: { code: addon.code, category: addon.category, price: addon.price },
    ipAddress: actor.ip,
  });
  return addon;
}

export function updateAddOn(
  id: string,
  input: Partial<{
    code: string;
    name: string;
    description: string | null;
    category: AdminAddOn['category'];
    status: PlanStatus;
    price: number;
    validityDays: number;
    dataMb: number | null;
    voiceMinutes: number | null;
    smsCount: number | null;
    applicablePlanTypes: ('PREPAID' | 'POSTPAID')[];
    eligibilityRules: EligibilityRules | null;
    launchAt: string | null;
  }>,
  actor: Actor,
): AdminAddOn {
  const addon = store.addons.find((a) => a.id === id);
  if (!addon) throw AppError.notFound('Add-on not found');

  if (input.code !== undefined) addon.code = input.code.toUpperCase();
  if (input.name !== undefined) addon.name = input.name;
  if (input.description !== undefined) addon.description = input.description;
  if (input.category !== undefined) addon.category = input.category;
  if (input.status !== undefined) addon.status = input.status;
  if (input.price !== undefined) addon.price = input.price;
  if (input.validityDays !== undefined) addon.validityDays = input.validityDays;
  if (input.dataMb !== undefined) addon.dataMb = input.dataMb;
  if (input.voiceMinutes !== undefined) addon.voiceMinutes = input.voiceMinutes;
  if (input.smsCount !== undefined) addon.smsCount = input.smsCount;
  if (input.applicablePlanTypes !== undefined) addon.applicablePlanTypes = input.applicablePlanTypes;
  if (input.eligibilityRules !== undefined) {
    addon.eligibilityRules = attachRuleSummary(input.eligibilityRules);
  }
  if (input.launchAt !== undefined) {
    addon.launchAt = input.launchAt ? new Date(input.launchAt).toISOString() : null;
  }
  addon.updatedAt = new Date().toISOString();

  appendAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'ADDON_UPDATED',
    entityType: 'AddOn',
    entityId: addon.id,
    summary: `Updated add-on "${addon.name}" (${addon.code})`,
    metadata: { status: addon.status, price: addon.price },
    ipAddress: actor.ip,
  });
  return addon;
}

export function retireAddOn(id: string, actor: Actor): AdminAddOn {
  const addon = store.addons.find((a) => a.id === id);
  if (!addon) throw AppError.notFound('Add-on not found');
  addon.status = 'RETIRED';
  addon.updatedAt = new Date().toISOString();
  appendAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'ADDON_RETIRED',
    entityType: 'AddOn',
    entityId: addon.id,
    summary: `Retired add-on "${addon.name}" (${addon.code})`,
    metadata: { code: addon.code },
    ipAddress: actor.ip,
  });
  return addon;
}

// --- Simulator ---

export function simulateLaunch(input: {
  planId?: string;
  name?: string;
  type?: 'PREPAID' | 'POSTPAID';
  price?: number;
  dataMb?: number | null;
  switchingRatePct: number;
  eligibilityRules?: EligibilityRules | null;
}) {
  const basePlan = input.planId ? getPlanById(input.planId) : undefined;
  return runLaunchSimulation({
    planId: basePlan?.id,
    name: input.name ?? basePlan?.name ?? 'Draft Plan Simulation',
    type: input.type ?? basePlan?.type ?? 'PREPAID',
    price: input.price ?? basePlan?.price ?? 299,
    dataMb: input.dataMb !== undefined ? input.dataMb : (basePlan?.dataMb ?? null),
    switchingRatePct: input.switchingRatePct,
    eligibilityRules:
      input.eligibilityRules !== undefined
        ? input.eligibilityRules
        : (basePlan?.eligibilityRules ?? null),
  });
}

// --- Users & roles ---

export function listUsers(): ManagedUser[] {
  return store.users;
}

export function createUser(
  input: {
    fullName: string;
    email: string;
    phone?: string | null;
    role: Role;
    status?: ManagedUser['status'];
  },
  actor: Actor,
): ManagedUser {
  const email = input.email.toLowerCase();
  if (store.users.some((u) => u.email.toLowerCase() === email)) {
    throw AppError.conflict(`A user with email "${email}" already exists`);
  }
  const now = new Date().toISOString();
  const user: ManagedUser = {
    id: `user-${crypto.randomUUID().slice(0, 8)}`,
    fullName: input.fullName,
    email,
    phone: input.phone ?? null,
    role: input.role,
    status: input.status ?? 'ACTIVE',
    lastLoginAt: null,
    createdAt: now,
    updatedAt: now,
  };
  store.users.unshift(user);
  appendAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'USER_CREATED',
    entityType: 'User',
    entityId: user.id,
    summary: `Created user "${user.fullName}" with role ${user.role}`,
    metadata: { email: user.email, role: user.role },
    ipAddress: actor.ip,
  });
  return user;
}

export function updateUser(
  id: string,
  input: Partial<{
    fullName: string;
    phone: string | null;
    role: Role;
    status: ManagedUser['status'];
  }>,
  actor: Actor,
): ManagedUser {
  const user = store.users.find((u) => u.id === id);
  if (!user) throw AppError.notFound('User not found');

  const prevRole = user.role;
  const prevStatus = user.status;
  if (input.fullName !== undefined) user.fullName = input.fullName;
  if (input.phone !== undefined) user.phone = input.phone;
  if (input.role !== undefined) user.role = input.role;
  if (input.status !== undefined) user.status = input.status;
  user.updatedAt = new Date().toISOString();

  appendAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: prevRole !== user.role ? 'USER_ROLE_CHANGED' : 'USER_UPDATED',
    entityType: 'User',
    entityId: user.id,
    summary:
      prevRole !== user.role
        ? `Changed role for "${user.fullName}" from ${prevRole} to ${user.role}`
        : `Updated user "${user.fullName}" (${prevStatus} → ${user.status})`,
    metadata: { prevRole, role: user.role, prevStatus, status: user.status },
    ipAddress: actor.ip,
  });
  return user;
}

// --- Settings ---

export function getSettings(): SystemSettings {
  return store.settings;
}

export function updateSettings(
  input: Partial<Omit<SystemSettings, 'updatedAt' | 'updatedBy'>>,
  actor: Actor,
): SystemSettings {
  const changes: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) {
      (store.settings as unknown as Record<string, unknown>)[key] = value;
      changes[key] = value;
    }
  }
  store.settings.updatedAt = new Date().toISOString();
  store.settings.updatedBy = actor.name;

  appendAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'SETTINGS_UPDATED',
    entityType: 'SystemSettings',
    entityId: 'global',
    summary:
      input.goodwillApprovalThreshold !== undefined
        ? `Updated system settings (goodwill approval threshold: ₹${input.goodwillApprovalThreshold})`
        : `Updated system settings (${Object.keys(changes).join(', ')})`,
    metadata: changes,
    ipAddress: actor.ip,
  });
  return store.settings;
}

// --- Audit logs ---

export function listAuditLogs(filters?: { entityType?: string; action?: string; limit?: number }) {
  const filtered = store.auditLogs.filter(
    (l) =>
      (!filters?.entityType || l.entityType === filters.entityType) &&
      (!filters?.action || l.action === filters.action),
  );
  return filtered.slice(0, filters?.limit ?? 100);
}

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

function addContributor(existing: string[] | undefined, actorId: string): string[] {
  const set = new Set(existing ?? []);
  set.add(actorId);
  return [...set];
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
  if (store.settings.requireTwoPersonApproval && status === 'ACTIVE') {
    throw AppError.forbidden(
      'Plans cannot be created directly as ACTIVE when two-person approval is enabled',
    );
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
    lastEditedById: actor.id,
    pendingChanges: null,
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

  // Block direct activation of unapproved plans when two-person approval is enabled.
  if (
    store.settings.requireTwoPersonApproval &&
    input.status === 'ACTIVE' &&
    plan.approvalStatus !== 'APPROVED'
  ) {
    throw AppError.forbidden(
      'Plan must be approved by a second person before it can be activated',
    );
  }

  // Stage changes on an already-approved ACTIVE plan so live values stay unchanged until re-approved.
  const hasStagedFieldChange =
    (input.code !== undefined && input.code.toUpperCase() !== plan.code.toUpperCase()) ||
    (input.name !== undefined && input.name !== plan.name) ||
    (input.description !== undefined && input.description !== plan.description) ||
    (input.type !== undefined && input.type !== plan.type) ||
    (input.price !== undefined && input.price !== plan.price) ||
    (input.validityDays !== undefined && input.validityDays !== plan.validityDays) ||
    (input.dataMb !== undefined && input.dataMb !== plan.dataMb) ||
    (input.voiceMinutes !== undefined && input.voiceMinutes !== plan.voiceMinutes) ||
    (input.smsCount !== undefined && input.smsCount !== plan.smsCount) ||
    (input.launchAt !== undefined &&
      (input.launchAt ? new Date(input.launchAt).toISOString() : null) !== plan.launchAt) ||
    input.eligibilityRules !== undefined;

  if (
    store.settings.requireTwoPersonApproval &&
    plan.status === 'ACTIVE' &&
    plan.approvalStatus === 'APPROVED' &&
    hasStagedFieldChange
  ) {
    const staged: Record<string, unknown> = { ...(plan.pendingChanges ?? {}) };
    if (input.code !== undefined) staged.code = input.code.toUpperCase();
    if (input.name !== undefined) staged.name = input.name;
    if (input.description !== undefined) staged.description = input.description;
    if (input.type !== undefined) staged.type = input.type;
    if (input.price !== undefined) staged.price = input.price;
    if (input.validityDays !== undefined) staged.validityDays = input.validityDays;
    if (input.dataMb !== undefined) staged.dataMb = input.dataMb;
    if (input.voiceMinutes !== undefined) staged.voiceMinutes = input.voiceMinutes;
    if (input.smsCount !== undefined) staged.smsCount = input.smsCount;
    if (input.launchAt !== undefined) {
      staged.launchAt = input.launchAt ? new Date(input.launchAt).toISOString() : null;
    }
    if (input.eligibilityRules !== undefined) {
      staged.eligibilityRules = attachRuleSummary(input.eligibilityRules);
    }
    plan.pendingChanges = staged;
    plan.pendingContributors = addContributor(plan.pendingContributors, actor.id);
    plan.approvalStatus = 'PENDING_APPROVAL';
    plan.approvedBy = null;
    plan.approvedAt = null;
    plan.lastEditedById = actor.id;
    plan.updatedAt = new Date().toISOString();

    appendAuditLog({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'PLAN_CHANGE_STAGED',
      entityType: 'Plan',
      entityId: plan.id,
      summary: `Staged pending change(s) on live plan "${plan.name}" awaiting approval`,
      metadata: { pendingChanges: staged },
      ipAddress: actor.ip,
    });
    return plan;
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

  plan.lastEditedById = actor.id;
  if (plan.approvalStatus === 'PENDING_APPROVAL' || plan.pendingChanges) {
    plan.pendingContributors = addContributor(plan.pendingContributors, actor.id);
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

  const snap = record.snapshot;
  if (
    store.settings.requireTwoPersonApproval &&
    snap.status === 'ACTIVE' &&
    plan.approvalStatus !== 'APPROVED'
  ) {
    throw AppError.forbidden(
      'Cannot roll back an unapproved plan to an ACTIVE snapshot when two-person approval is enabled',
    );
  }

  // Stage rollback changes on an already-approved ACTIVE plan so live values stay intact until approved.
  if (
    store.settings.requireTwoPersonApproval &&
    plan.status === 'ACTIVE' &&
    plan.approvalStatus === 'APPROVED'
  ) {
    plan.pendingChanges = {
      name: snap.name,
      description: snap.description,
      type: snap.type,
      price: snap.price,
      validityDays: snap.validityDays,
      dataMb: snap.dataMb,
      voiceMinutes: snap.voiceMinutes,
      smsCount: snap.smsCount,
      eligibilityRules: attachRuleSummary(snap.eligibilityRules),
      launchAt: snap.launchAt,
    };
    plan.pendingContributors = addContributor(plan.pendingContributors, actor.id);
    plan.approvalStatus = 'PENDING_APPROVAL';
    plan.approvedBy = null;
    plan.approvedAt = null;
    plan.lastEditedById = actor.id;
    plan.updatedAt = new Date().toISOString();

    appendAuditLog({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'PLAN_ROLLBACK_STAGED',
      entityType: 'Plan',
      entityId: plan.id,
      summary: `Staged rollback of "${plan.name}" to v${targetVersion} awaiting approval`,
      metadata: { targetVersion, pendingChanges: plan.pendingChanges },
      ipAddress: actor.ip,
    });
    return plan;
  }

  plan.versions.push({
    version: plan.version,
    snapshot: cloneSnapshot(plan),
    savedAt: new Date().toISOString(),
    savedBy: actor.name,
    reason: `Before rollback to v${targetVersion}`,
  });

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
  plan.lastEditedById = actor.id;
  if (plan.approvalStatus === 'PENDING_APPROVAL' || plan.pendingChanges) {
    plan.pendingContributors = addContributor(plan.pendingContributors, actor.id);
  }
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

  if (store.settings.requireTwoPersonApproval) {
    if (plan.createdById && plan.createdById === actor.id) {
      throw AppError.forbidden('Two-person approval: creator cannot approve their own plan');
    }
    if (plan.lastEditedById && plan.lastEditedById === actor.id) {
      throw AppError.forbidden('Two-person approval: last editor cannot approve their own changes');
    }
    if (plan.pendingContributors?.includes(actor.id)) {
      throw AppError.forbidden(
        'Two-person approval: contributors to a pending change cannot approve it',
      );
    }
  }

  // Apply staged commercial changes (if any) once approved.
  if (plan.pendingChanges) {
    plan.versions.push({
      version: plan.version,
      snapshot: cloneSnapshot(plan),
      savedAt: new Date().toISOString(),
      savedBy: actor.name,
      reason: 'Before applying approved pending changes',
    });
    const pending = plan.pendingChanges;
    if (pending.code !== undefined) plan.code = pending.code as string;
    if (pending.name !== undefined) plan.name = pending.name as string;
    if (pending.description !== undefined) {
      plan.description = pending.description as string | null;
    }
    if (pending.type !== undefined) plan.type = pending.type as AdminPlan['type'];
    if (pending.price !== undefined) plan.price = pending.price as number;
    if (pending.validityDays !== undefined) plan.validityDays = pending.validityDays as number;
    if (pending.dataMb !== undefined) plan.dataMb = pending.dataMb as number | null;
    if (pending.voiceMinutes !== undefined) {
      plan.voiceMinutes = pending.voiceMinutes as number | null;
    }
    if (pending.smsCount !== undefined) plan.smsCount = pending.smsCount as number | null;
    if (pending.launchAt !== undefined) plan.launchAt = pending.launchAt as string | null;
    if (pending.eligibilityRules !== undefined) {
      plan.eligibilityRules = attachRuleSummary(
        pending.eligibilityRules as EligibilityRules | null,
      );
    }
    plan.pendingChanges = null;
    plan.version += 1;
  }

  plan.pendingContributors = [];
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
    metadata: { code: plan.code, version: plan.version },
    ipAddress: actor.ip,
  });
  return plan;
}

export function rejectPlan(id: string, actor: Actor, reason?: string): AdminPlan {
  const plan = getPlanById(id);
  const hadPendingChanges = Boolean(plan.pendingChanges);
  plan.pendingChanges = null;
  plan.pendingContributors = [];
  if (hadPendingChanges) {
    // Discard staged change and restore live plan status to APPROVED.
    plan.approvalStatus = 'APPROVED';
  }
  plan.updatedAt = new Date().toISOString();

  appendAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: hadPendingChanges ? 'PLAN_CHANGE_REJECTED' : 'PLAN_REJECTED',
    entityType: 'Plan',
    entityId: plan.id,
    summary: hadPendingChanges
      ? `Rejected pending change(s) on live plan "${plan.name}"${reason ? `: ${reason}` : ''}`
      : `Rejected draft plan "${plan.name}"${reason ? `: ${reason}` : ''}`,
    metadata: { code: plan.code, reason: reason ?? null },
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
  const plan = getPlanById(planId);
  const target = new Date(launchAt);
  const now = new Date();

  const maxFutureMs = store.settings.maxScheduledLaunchesAheadDays * 86_400_000;
  if (target.getTime() - now.getTime() > maxFutureMs) {
    throw AppError.validation({
      body: {
        fieldErrors: {
          launchAt: [
            `Launch date cannot be more than ${store.settings.maxScheduledLaunchesAheadDays} days ahead`,
          ],
        },
      },
    });
  }

  const nextStatus: PlanStatus = target > now ? 'SCHEDULED' : 'ACTIVE';
  if (
    store.settings.requireTwoPersonApproval &&
    nextStatus === 'ACTIVE' &&
    plan.approvalStatus !== 'APPROVED'
  ) {
    throw AppError.forbidden(
      'Cannot activate an unapproved plan by scheduling a past/immediate launch date',
    );
  }

  plan.versions.push({
    version: plan.version,
    snapshot: cloneSnapshot(plan),
    savedAt: now.toISOString(),
    savedBy: actor.name,
    reason: `Scheduled launch for ${target.toISOString()}`,
  });
  plan.launchAt = target.toISOString();
  plan.status = nextStatus;
  plan.lastEditedById = actor.id;
  if (plan.approvalStatus === 'PENDING_APPROVAL' || plan.pendingChanges) {
    plan.pendingContributors = addContributor(plan.pendingContributors, actor.id);
  }
  plan.version += 1;
  plan.updatedAt = now.toISOString();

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
  const launchDate = input.launchAt ? new Date(input.launchAt) : null;
  const status: PlanStatus = input.status ?? 'DRAFT';
  if (
    store.settings.requireTwoPersonApproval &&
    (status === 'ACTIVE' || status === 'SCHEDULED' || (launchDate && launchDate > new Date()))
  ) {
    throw AppError.forbidden(
      'Add-ons cannot be created directly as ACTIVE, SCHEDULED, or with a future launch date when two-person approval is enabled',
    );
  }

  const addon: AdminAddOn = {
    id: `addon-${crypto.randomUUID().slice(0, 8)}`,
    code,
    name: input.name,
    description: input.description ?? null,
    category: input.category,
    status,
    price: input.price,
    validityDays: input.validityDays,
    dataMb: input.dataMb ?? null,
    voiceMinutes: input.voiceMinutes ?? null,
    smsCount: input.smsCount ?? null,
    applicablePlanTypes: input.applicablePlanTypes ?? ['PREPAID', 'POSTPAID'],
    eligibilityRules: attachRuleSummary(input.eligibilityRules ?? { customerType: 'ALL' }),
    launchAt: launchDate ? launchDate.toISOString() : null,
    approvalStatus: store.settings.requireTwoPersonApproval ? 'PENDING_APPROVAL' : 'APPROVED',
    approvedBy: store.settings.requireTwoPersonApproval ? null : actor.name,
    approvedAt: store.settings.requireTwoPersonApproval ? null : now,
    createdById: actor.id,
    lastEditedById: actor.id,
    pendingChanges: null,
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

  if (input.code !== undefined) {
    const code = input.code.toUpperCase();
    if (store.addons.some((a) => a.id !== id && a.code.toUpperCase() === code)) {
      throw AppError.conflict(`An add-on with code "${code}" already exists`);
    }
  }

  const incomingLaunchIso =
    input.launchAt !== undefined
      ? input.launchAt
        ? new Date(input.launchAt).toISOString()
        : null
      : undefined;

  if (
    store.settings.requireTwoPersonApproval &&
    addon.approvalStatus !== 'APPROVED' &&
    (input.status === 'ACTIVE' ||
      input.status === 'SCHEDULED' ||
      (incomingLaunchIso && new Date(incomingLaunchIso) > new Date()))
  ) {
    throw AppError.forbidden(
      'Add-on must be approved by a second person before activation or launch scheduling',
    );
  }

  const samePlanTypes = (a: string[] | undefined, b: string[]) =>
    a === undefined || (a.length === b.length && a.every((t) => b.includes(t)));

  const hasStagedChange =
    (input.code !== undefined && input.code.toUpperCase() !== addon.code.toUpperCase()) ||
    (input.name !== undefined && input.name !== addon.name) ||
    (input.description !== undefined && input.description !== addon.description) ||
    (input.category !== undefined && input.category !== addon.category) ||
    (input.price !== undefined && input.price !== addon.price) ||
    (input.validityDays !== undefined && input.validityDays !== addon.validityDays) ||
    (input.dataMb !== undefined && input.dataMb !== addon.dataMb) ||
    (input.voiceMinutes !== undefined && input.voiceMinutes !== addon.voiceMinutes) ||
    (input.smsCount !== undefined && input.smsCount !== addon.smsCount) ||
    !samePlanTypes(input.applicablePlanTypes, addon.applicablePlanTypes) ||
    (incomingLaunchIso !== undefined && incomingLaunchIso !== addon.launchAt) ||
    input.eligibilityRules !== undefined;

  if (
    store.settings.requireTwoPersonApproval &&
    addon.status === 'ACTIVE' &&
    addon.approvalStatus === 'APPROVED' &&
    hasStagedChange
  ) {
    const staged: Record<string, unknown> = { ...(addon.pendingChanges ?? {}) };
    if (input.code !== undefined) staged.code = input.code.toUpperCase();
    if (input.name !== undefined) staged.name = input.name;
    if (input.description !== undefined) staged.description = input.description;
    if (input.category !== undefined) staged.category = input.category;
    if (input.price !== undefined) staged.price = input.price;
    if (input.validityDays !== undefined) staged.validityDays = input.validityDays;
    if (input.dataMb !== undefined) staged.dataMb = input.dataMb;
    if (input.voiceMinutes !== undefined) staged.voiceMinutes = input.voiceMinutes;
    if (input.smsCount !== undefined) staged.smsCount = input.smsCount;
    if (input.applicablePlanTypes !== undefined) {
      staged.applicablePlanTypes = input.applicablePlanTypes;
    }
    if (input.eligibilityRules !== undefined) {
      staged.eligibilityRules = attachRuleSummary(input.eligibilityRules);
    }
    if (incomingLaunchIso !== undefined) staged.launchAt = incomingLaunchIso;

    addon.pendingChanges = staged;
    addon.pendingContributors = addContributor(addon.pendingContributors, actor.id);
    addon.approvalStatus = 'PENDING_APPROVAL';
    addon.approvedBy = null;
    addon.approvedAt = null;
    addon.lastEditedById = actor.id;
    addon.updatedAt = new Date().toISOString();

    appendAuditLog({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'ADDON_CHANGE_STAGED',
      entityType: 'AddOn',
      entityId: addon.id,
      summary: `Staged pending change(s) on live add-on "${addon.name}" awaiting approval`,
      metadata: { pendingChanges: staged },
      ipAddress: actor.ip,
    });
    return addon;
  }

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
  if (incomingLaunchIso !== undefined) addon.launchAt = incomingLaunchIso;
  addon.lastEditedById = actor.id;
  if (addon.approvalStatus === 'PENDING_APPROVAL' || addon.pendingChanges) {
    addon.pendingContributors = addContributor(addon.pendingContributors, actor.id);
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

export function approveAddOn(id: string, actor: Actor): AdminAddOn {
  const addon = store.addons.find((a) => a.id === id);
  if (!addon) throw AppError.notFound('Add-on not found');

  if (store.settings.requireTwoPersonApproval) {
    if (addon.createdById && addon.createdById === actor.id) {
      throw AppError.forbidden('Two-person approval: creator cannot approve their own add-on');
    }
    if (addon.lastEditedById && addon.lastEditedById === actor.id) {
      throw AppError.forbidden('Two-person approval: last editor cannot approve their own changes');
    }
    if (addon.pendingContributors?.includes(actor.id)) {
      throw AppError.forbidden(
        'Two-person approval: contributors to a pending change cannot approve it',
      );
    }
  }

  if (addon.pendingChanges) {
    const p = addon.pendingChanges;
    if (p.code !== undefined) addon.code = p.code as string;
    if (p.name !== undefined) addon.name = p.name as string;
    if (p.description !== undefined) addon.description = p.description as string | null;
    if (p.category !== undefined) addon.category = p.category as AdminAddOn['category'];
    if (p.price !== undefined) addon.price = p.price as number;
    if (p.validityDays !== undefined) addon.validityDays = p.validityDays as number;
    if (p.dataMb !== undefined) addon.dataMb = p.dataMb as number | null;
    if (p.voiceMinutes !== undefined) addon.voiceMinutes = p.voiceMinutes as number | null;
    if (p.smsCount !== undefined) addon.smsCount = p.smsCount as number | null;
    if (p.applicablePlanTypes !== undefined) {
      addon.applicablePlanTypes = p.applicablePlanTypes as AdminAddOn['applicablePlanTypes'];
    }
    if (p.eligibilityRules !== undefined) {
      addon.eligibilityRules = attachRuleSummary(p.eligibilityRules as EligibilityRules | null);
    }
    if (p.launchAt !== undefined) addon.launchAt = p.launchAt as string | null;
    addon.pendingChanges = null;
  }

  addon.pendingContributors = [];
  addon.approvalStatus = 'APPROVED';
  addon.approvedBy = actor.name;
  addon.approvedAt = new Date().toISOString();
  addon.updatedAt = addon.approvedAt;

  appendAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'ADDON_APPROVED',
    entityType: 'AddOn',
    entityId: addon.id,
    summary: `Approved add-on "${addon.name}" (${addon.code})`,
    metadata: { code: addon.code },
    ipAddress: actor.ip,
  });
  return addon;
}

export function rejectAddOn(id: string, actor: Actor, reason?: string): AdminAddOn {
  const addon = store.addons.find((a) => a.id === id);
  if (!addon) throw AppError.notFound('Add-on not found');

  const hadPendingChanges = Boolean(addon.pendingChanges);
  addon.pendingChanges = null;
  addon.pendingContributors = [];
  if (hadPendingChanges) {
    addon.approvalStatus = 'APPROVED';
  }
  addon.updatedAt = new Date().toISOString();

  appendAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: hadPendingChanges ? 'ADDON_CHANGE_REJECTED' : 'ADDON_REJECTED',
    entityType: 'AddOn',
    entityId: addon.id,
    summary: hadPendingChanges
      ? `Rejected pending change(s) on live add-on "${addon.name}"${reason ? `: ${reason}` : ''}`
      : `Rejected draft add-on "${addon.name}"${reason ? `: ${reason}` : ''}`,
    metadata: { code: addon.code, reason: reason ?? null },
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

  if (actor.id === id && (input.role !== undefined || input.status !== undefined)) {
    throw AppError.forbidden('You cannot change your own role or account status');
  }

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

const SECURITY_SETTING_KEYS: Array<keyof Omit<SystemSettings, 'updatedAt' | 'updatedBy'>> = [
  'requireTwoPersonApproval',
  'otpExpirySeconds',
  'maxFailedLoginAttempts',
];

/**
 * Agents need business settings such as the goodwill approval threshold
 * (FR-12, AC-08) but not the security settings, so those are left out for them.
 */
export function getSettings(role?: Role): Partial<SystemSettings> {
  if (role !== 'AGENT') return store.settings;
  const visible: Partial<SystemSettings> = { ...store.settings };
  for (const key of SECURITY_SETTING_KEYS) delete visible[key];
  return visible;
}

export function updateSettings(
  input: Partial<Omit<SystemSettings, 'updatedAt' | 'updatedBy'>>,
  actor: Actor,
): SystemSettings {
  const touchesSecurity = SECURITY_SETTING_KEYS.some((key) => input[key] !== undefined);
  if (touchesSecurity && actor.role !== 'ADMINISTRATOR') {
    throw AppError.forbidden(
      'Only an ADMINISTRATOR may change security settings or two-person approval',
    );
  }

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

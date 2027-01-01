import { prisma } from '../../config/prisma';
import { Router, type Request } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { ok } from '../../utils/response';
import { scaffoldRouter } from '../../utils/scaffoldRouter';
import {
  auditQuerySchema,
  createAddonSchema,
  createPlanSchema,
  createUserSchema,
  eligibilityRulesSchema,
  planStatusSchema,
  planTypeSchema,
  scheduleLaunchSchema,
  simulateSchema,
  updateAddonSchema,
  updatePlanSchema,
  updateSettingsSchema,
  updateUserSchema,
} from './admin.schemas';
import * as adminService from './admin.service';
import { withAdminStore } from './admin.store';

const ADMIN = ['PRODUCT_ADMIN'] as const;
const SYSTEM_ADMIN = ['ADMINISTRATOR'] as const;
const ADMIN_OR_SYS = ['PRODUCT_ADMIN', 'ADMINISTRATOR'] as const;
const ADMIN_OR_SUPERVISOR = ['PRODUCT_ADMIN', 'SUPERVISOR', 'ADMINISTRATOR'] as const;
const SETTINGS_READERS = ['PRODUCT_ADMIN', 'SUPERVISOR', 'AGENT', 'ADMINISTRATOR'] as const;

function actorFrom(req: Request): adminService.Actor {
  return {
    id: req.user?.id ?? 'system',
    name: req.user?.email ?? 'Admin User',
    role: req.user?.role ?? 'PRODUCT_ADMIN',
    ip: req.ip ?? null,
  };
}

const implemented = Router();

// Sample data is opt-in: the frontend's "Sample" button sends X-Sample-Data: 1.
implemented.use((req, _res, next) => withAdminStore(req.get('x-sample-data') === '1', next));

// --- Dashboard ---
implemented.get(
  '/dashboard',
  authenticate,
  requireRole(...ADMIN_OR_SUPERVISOR),
  asyncHandler(async (_req, res) => {
    ok(res, adminService.getDashboardSummary());
  }),
);

// --- Public catalog (respects future launch dates — AC-07) ---
implemented.get(
  '/catalog',
  authenticate,
  validate({ query: z.object({ type: planTypeSchema.optional() }) }),
  asyncHandler(async (req, res) => {
    const query = req.query as { type?: 'PREPAID' | 'POSTPAID' };
    const plans = adminService.getLaunchedCatalog(query.type);
    ok(res, plans, { count: plans.length });
  }),
);

// --- Plans ---
implemented.get(
  '/plans',
  authenticate,
  requireRole(...ADMIN_OR_SUPERVISOR),
  validate({
    query: z.object({
      status: planStatusSchema.optional(),
      type: planTypeSchema.optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const plans = adminService.listPlans(
      req.query as {
        status?: 'DRAFT' | 'SCHEDULED' | 'ACTIVE' | 'RETIRED';
        type?: 'PREPAID' | 'POSTPAID';
      },
    );
    ok(res, plans, { count: plans.length });
  }),
);

implemented.get(
  '/plans/:id',
  authenticate,
  requireRole(...ADMIN_OR_SUPERVISOR),
  asyncHandler(async (req, res) => {
    ok(res, adminService.getPlanById(req.params.id));
  }),
);

implemented.post(
  '/plans',
  authenticate,
  requireRole(...ADMIN),
  validate({ body: createPlanSchema }),
  asyncHandler(async (req, res) => {
    const plan = adminService.createPlan(req.body, actorFrom(req));
    ok(res, plan, undefined, 201);
  }),
);

implemented.put(
  '/plans/:id',
  authenticate,
  requireRole(...ADMIN),
  validate({ body: updatePlanSchema }),
  asyncHandler(async (req, res) => {
    ok(res, adminService.updatePlan(req.params.id, req.body, actorFrom(req)));
  }),
);

implemented.delete(
  '/plans/:id',
  authenticate,
  requireRole(...ADMIN),
  asyncHandler(async (req, res) => {
    ok(res, adminService.retirePlan(req.params.id, actorFrom(req)));
  }),
);

implemented.get(
  '/plans/:id/versions',
  authenticate,
  requireRole(...ADMIN_OR_SUPERVISOR),
  asyncHandler(async (req, res) => {
    const plan = adminService.getPlanById(req.params.id);
    ok(res, plan.versions, { count: plan.versions.length, currentVersion: plan.version });
  }),
);

implemented.post(
  '/plans/:id/rollback/:version',
  authenticate,
  requireRole(...ADMIN),
  validate({
    params: z.object({ id: z.string().min(1), version: z.coerce.number().int().min(1) }),
  }),
  asyncHandler(async (req, res) => {
    const targetVersion = Number(req.params.version);
    ok(res, adminService.rollbackPlan(req.params.id, targetVersion, actorFrom(req)));
  }),
);

implemented.post(
  '/plans/:id/approve',
  authenticate,
  requireRole(...ADMIN_OR_SUPERVISOR),
  asyncHandler(async (req, res) => {
    ok(res, adminService.approvePlan(req.params.id, actorFrom(req)));
  }),
);

implemented.post(
  '/plans/:id/reject',
  authenticate,
  requireRole(...ADMIN_OR_SUPERVISOR),
  validate({ body: z.object({ reason: z.string().trim().max(300).optional() }).optional() }),
  asyncHandler(async (req, res) => {
    const reason = (req.body as { reason?: string } | undefined)?.reason;
    ok(res, adminService.rejectPlan(req.params.id, actorFrom(req), reason));
  }),
);

// --- Add-ons ---
implemented.get(
  '/addons',
  authenticate,
  requireRole(...ADMIN_OR_SUPERVISOR),
  asyncHandler(async (_req, res) => {
    const addons = adminService.listAddOns();
    ok(res, addons, { count: addons.length });
  }),
);

implemented.post(
  '/addons',
  authenticate,
  requireRole(...ADMIN),
  validate({ body: createAddonSchema }),
  asyncHandler(async (req, res) => {
    ok(res, adminService.createAddOn(req.body, actorFrom(req)), undefined, 201);
  }),
);

implemented.put(
  '/addons/:id',
  authenticate,
  requireRole(...ADMIN),
  validate({ body: updateAddonSchema }),
  asyncHandler(async (req, res) => {
    ok(res, adminService.updateAddOn(req.params.id, req.body, actorFrom(req)));
  }),
);

implemented.delete(
  '/addons/:id',
  authenticate,
  requireRole(...ADMIN),
  asyncHandler(async (req, res) => {
    ok(res, adminService.retireAddOn(req.params.id, actorFrom(req)));
  }),
);

implemented.post(
  '/addons/:id/approve',
  authenticate,
  requireRole(...ADMIN_OR_SUPERVISOR),
  asyncHandler(async (req, res) => {
    ok(res, adminService.approveAddOn(req.params.id, actorFrom(req)));
  }),
);

implemented.post(
  '/addons/:id/reject',
  authenticate,
  requireRole(...ADMIN_OR_SUPERVISOR),
  validate({ body: z.object({ reason: z.string().trim().max(300).optional() }).optional() }),
  asyncHandler(async (req, res) => {
    const reason = (req.body as { reason?: string } | undefined)?.reason;
    ok(res, adminService.rejectAddOn(req.params.id, actorFrom(req), reason));
  }),
);

// --- Eligibility rules & Launches ---
implemented.put(
  '/eligibility-rules/:planId',
  authenticate,
  requireRole(...ADMIN),
  validate({ body: eligibilityRulesSchema }),
  asyncHandler(async (req, res) => {
    ok(res, adminService.setEligibilityRules(req.params.planId, req.body, actorFrom(req)));
  }),
);

implemented.post(
  '/launches',
  authenticate,
  requireRole(...ADMIN),
  validate({ body: scheduleLaunchSchema }),
  asyncHandler(async (req, res) => {
    const { planId, launchAt } = req.body as { planId: string; launchAt: string };
    ok(res, adminService.scheduleLaunch(planId, launchAt, actorFrom(req)));
  }),
);

// --- Launch simulator ---
implemented.post(
  '/simulate',
  authenticate,
  requireRole(...ADMIN_OR_SUPERVISOR),
  validate({ body: simulateSchema }),
  asyncHandler(async (req, res) => {
    ok(res, adminService.simulateLaunch(req.body));
  }),
);

// --- Users & roles ---
implemented.get(
  '/users',
  authenticate,
  requireRole(...ADMIN_OR_SUPERVISOR),
  asyncHandler(async (_req, res) => {
    const users = adminService.listUsers();
    ok(res, users, { count: users.length });
  }),
);

implemented.post(
  '/users',
  authenticate,
  requireRole(...SYSTEM_ADMIN),
  validate({ body: createUserSchema }),
  asyncHandler(async (req, res) => {
    ok(res, adminService.createUser(req.body, actorFrom(req)), undefined, 201);
  }),
);

implemented.put(
  '/users/:id',
  authenticate,
  requireRole(...SYSTEM_ADMIN),
  validate({ body: updateUserSchema }),
  asyncHandler(async (req, res) => {
    ok(res, adminService.updateUser(req.params.id, req.body, actorFrom(req)));
  }),
);

// --- System settings (incl. goodwill approval threshold for Module 5) ---
implemented.get(
  '/settings',
  authenticate,
  requireRole(...SETTINGS_READERS),
  asyncHandler(async (req, res) => {
    ok(res, adminService.getSettings(req.user?.role));
  }),
);

implemented.put(
  '/settings',
  authenticate,
  requireRole(...ADMIN_OR_SYS),
  validate({ body: updateSettingsSchema }),
  asyncHandler(async (req, res) => {
    const { otpExpirySeconds, maxFailedLoginAttempts } = req.body;
    if (
      req.user?.role === 'ADMINISTRATOR' &&
      req.get('x-sample-data') !== '1' &&
      (otpExpirySeconds !== undefined || maxFailedLoginAttempts !== undefined)
    ) {
      const data = { otpExpirySeconds, maxFailedLoginAttempts };
      await prisma.systemSetting.upsert({
        where: { id: 'global' },
        create: { id: 'global', ...data },
        update: data,
      });
    }
    ok(res, adminService.updateSettings(req.body, actorFrom(req)));
  }),
);

// --- Audit logs ---
implemented.get(
  '/audit-logs',
  authenticate,
  requireRole(...ADMIN_OR_SUPERVISOR),
  validate({ query: auditQuerySchema }),
  asyncHandler(async (req, res) => {
    const logs = adminService.listAuditLogs(
      req.query as { entityType?: string; action?: string; limit?: number },
    );
    ok(res, logs, { count: logs.length });
  }),
);

export const adminRouter = scaffoldRouter({
  module: 'admin',
  description:
    'Product administration & system management: plans, add-ons, eligibility rules, launches, simulator, users, settings and audit logs',
  implemented,
  endpoints: [],
});

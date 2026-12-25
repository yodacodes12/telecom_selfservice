import { z } from 'zod';
import { ROLES } from '../../config/permissions';

export const planTypeSchema = z.enum(['PREPAID', 'POSTPAID']);
export const planStatusSchema = z.enum(['DRAFT', 'SCHEDULED', 'ACTIVE', 'RETIRED']);
export const addOnCategorySchema = z.enum(['DATA', 'VOICE', 'SMS', 'ROAMING', 'OTT']);
export const userStatusSchema = z.enum(['ACTIVE', 'LOCKED', 'DISABLED']);

export const eligibilityRulesSchema = z
  .object({
    customerType: z.enum(['ALL', 'PREPAID', 'POSTPAID']).optional(),
    minTenureMonths: z.number().int().min(0).max(600).nullable().optional(),
    maxTenureMonths: z.number().int().min(0).max(600).nullable().optional(),
    minBalance: z.number().min(0).max(1_000_000).nullable().optional(),
    maxBalance: z.number().min(0).max(1_000_000).nullable().optional(),
    allowedCurrentPlans: z.array(z.string().trim().min(1)).optional(),
    excludedCurrentPlans: z.array(z.string().trim().min(1)).optional(),
    kycRequired: z.boolean().optional(),
  })
  .strict();

const nullableDateString = z
  .string()
  .refine((val) => !Number.isNaN(Date.parse(val)), { message: 'Must be a valid ISO date string' })
  .nullable()
  .optional();

export const createPlanSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[A-Z0-9_-]+$/i, 'Use letters, numbers, dashes, or underscores'),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).nullable().optional(),
  type: planTypeSchema,
  status: planStatusSchema.optional(),
  price: z.number().positive().max(100_000),
  validityDays: z.number().int().positive().max(3650),
  dataMb: z.number().int().min(0).nullable().optional(),
  voiceMinutes: z.number().int().min(0).nullable().optional(),
  smsCount: z.number().int().min(0).nullable().optional(),
  eligibilityRules: eligibilityRulesSchema.nullable().optional(),
  launchAt: nullableDateString,
  retireAt: nullableDateString,
});

export const updatePlanSchema = createPlanSchema.partial().extend({
  reason: z.string().trim().max(240).optional(),
});

export const createAddonSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[A-Z0-9_-]+$/i, 'Use letters, numbers, dashes, or underscores'),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).nullable().optional(),
  category: addOnCategorySchema,
  status: planStatusSchema.optional(),
  price: z.number().positive().max(100_000),
  validityDays: z.number().int().positive().max(3650),
  dataMb: z.number().int().min(0).nullable().optional(),
  voiceMinutes: z.number().int().min(0).nullable().optional(),
  smsCount: z.number().int().min(0).nullable().optional(),
  applicablePlanTypes: z.array(planTypeSchema).optional(),
  eligibilityRules: eligibilityRulesSchema.nullable().optional(),
  launchAt: nullableDateString,
});

export const updateAddonSchema = createAddonSchema.partial();

export const scheduleLaunchSchema = z.object({
  planId: z.string().trim().min(1),
  launchAt: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), { message: 'Must be a valid ISO date string' }),
});

export const simulateSchema = z.object({
  planId: z.string().trim().min(1).optional(),
  name: z.string().trim().min(1).max(120).optional(),
  type: planTypeSchema.optional(),
  price: z.number().positive().max(100_000).optional(),
  dataMb: z.number().int().min(0).nullable().optional(),
  switchingRatePct: z.number().min(0).max(100).default(15),
  eligibilityRules: eligibilityRulesSchema.nullable().optional(),
});

export const createUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().max(30).nullable().optional(),
  role: z.enum(ROLES),
  status: userStatusSchema.optional(),
});

export const updateUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  role: z.enum(ROLES).optional(),
  status: userStatusSchema.optional(),
});

export const updateSettingsSchema = z.object({
  goodwillApprovalThreshold: z.number().min(0).max(100_000).optional(),
  maxActivePlansPerType: z.number().int().min(1).max(500).optional(),
  defaultPlanValidityDays: z.number().int().min(1).max(3650).optional(),
  maxScheduledLaunchesAheadDays: z.number().int().min(1).max(730).optional(),
  requireTwoPersonApproval: z.boolean().optional(),
  lowDataAlertThresholdPct: z.number().int().min(1).max(99).optional(),
  otpExpirySeconds: z.number().int().min(30).max(1800).optional(),
  maxFailedLoginAttempts: z.number().int().min(1).max(20).optional(),
  currency: z.string().trim().min(3).max(5).optional(),
});

export const auditQuerySchema = z.object({
  entityType: z.string().trim().optional(),
  action: z.string().trim().optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

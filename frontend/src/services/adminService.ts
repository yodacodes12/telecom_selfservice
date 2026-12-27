import type {
  AddOnCategory,
  AdminAddOn,
  AdminAuditLog,
  AdminDashboardSummary,
  AdminPlan,
  EligibilityRules,
  LaunchSimulationResult,
  ManagedUser,
  PlanStatus,
  PlanType,
  PlanVersion,
  SystemSettings,
  UserStatus,
} from '../types/admin';
import type { ApiSuccess } from '../types/api';
import type { Role } from '../types/auth';
import { api } from './api';

export interface PlanPayload {
  code: string;
  name: string;
  description?: string | null;
  type: PlanType;
  status?: PlanStatus;
  price: number;
  validityDays: number;
  dataMb?: number | null;
  voiceMinutes?: number | null;
  smsCount?: number | null;
  eligibilityRules?: EligibilityRules | null;
  launchAt?: string | null;
  retireAt?: string | null;
  reason?: string;
}

export interface AddOnPayload {
  code: string;
  name: string;
  description?: string | null;
  category: AddOnCategory;
  status?: PlanStatus;
  price: number;
  validityDays: number;
  dataMb?: number | null;
  voiceMinutes?: number | null;
  smsCount?: number | null;
  applicablePlanTypes?: PlanType[];
  eligibilityRules?: EligibilityRules | null;
  launchAt?: string | null;
}

export const adminService = {
  async getDashboard(): Promise<AdminDashboardSummary> {
    const res = await api.get<ApiSuccess<AdminDashboardSummary>>('/admin/dashboard');
    return res.data.data;
  },

  async listCatalog(type?: PlanType): Promise<AdminPlan[]> {
    const res = await api.get<ApiSuccess<AdminPlan[]>>('/admin/catalog', {
      params: type ? { type } : undefined,
    });
    return res.data.data;
  },

  // Plans
  async listPlans(params?: { status?: PlanStatus; type?: PlanType }): Promise<AdminPlan[]> {
    const res = await api.get<ApiSuccess<AdminPlan[]>>('/admin/plans', { params });
    return res.data.data;
  },
  async createPlan(payload: PlanPayload): Promise<AdminPlan> {
    const res = await api.post<ApiSuccess<AdminPlan>>('/admin/plans', payload);
    return res.data.data;
  },
  async updatePlan(id: string, payload: Partial<PlanPayload>): Promise<AdminPlan> {
    const res = await api.put<ApiSuccess<AdminPlan>>(`/admin/plans/${id}`, payload);
    return res.data.data;
  },
  async retirePlan(id: string): Promise<AdminPlan> {
    const res = await api.delete<ApiSuccess<AdminPlan>>(`/admin/plans/${id}`);
    return res.data.data;
  },
  async getPlanVersions(id: string): Promise<PlanVersion[]> {
    const res = await api.get<ApiSuccess<PlanVersion[]>>(`/admin/plans/${id}/versions`);
    return res.data.data;
  },
  async rollbackPlan(id: string, version: number): Promise<AdminPlan> {
    const res = await api.post<ApiSuccess<AdminPlan>>(`/admin/plans/${id}/rollback/${version}`);
    return res.data.data;
  },
  async approvePlan(id: string): Promise<AdminPlan> {
    const res = await api.post<ApiSuccess<AdminPlan>>(`/admin/plans/${id}/approve`);
    return res.data.data;
  },
  async rejectPlan(id: string, reason?: string): Promise<AdminPlan> {
    const res = await api.post<ApiSuccess<AdminPlan>>(`/admin/plans/${id}/reject`, {
      ...(reason ? { reason } : {}),
    });
    return res.data.data;
  },

  // Add-ons
  async listAddOns(): Promise<AdminAddOn[]> {
    const res = await api.get<ApiSuccess<AdminAddOn[]>>('/admin/addons');
    return res.data.data;
  },
  async createAddOn(payload: AddOnPayload): Promise<AdminAddOn> {
    const res = await api.post<ApiSuccess<AdminAddOn>>('/admin/addons', payload);
    return res.data.data;
  },
  async updateAddOn(id: string, payload: Partial<AddOnPayload>): Promise<AdminAddOn> {
    const res = await api.put<ApiSuccess<AdminAddOn>>(`/admin/addons/${id}`, payload);
    return res.data.data;
  },
  async retireAddOn(id: string): Promise<AdminAddOn> {
    const res = await api.delete<ApiSuccess<AdminAddOn>>(`/admin/addons/${id}`);
    return res.data.data;
  },
  async approveAddOn(id: string): Promise<AdminAddOn> {
    const res = await api.post<ApiSuccess<AdminAddOn>>(`/admin/addons/${id}/approve`);
    return res.data.data;
  },
  async rejectAddOn(id: string, reason?: string): Promise<AdminAddOn> {
    const res = await api.post<ApiSuccess<AdminAddOn>>(`/admin/addons/${id}/reject`, {
      ...(reason ? { reason } : {}),
    });
    return res.data.data;
  },

  // Eligibility & launches
  async setEligibilityRules(planId: string, rules: EligibilityRules): Promise<AdminPlan> {
    const res = await api.put<ApiSuccess<AdminPlan>>(
      `/admin/eligibility-rules/${planId}`,
      rules,
    );
    return res.data.data;
  },
  async scheduleLaunch(planId: string, launchAt: string): Promise<AdminPlan> {
    const res = await api.post<ApiSuccess<AdminPlan>>('/admin/launches', { planId, launchAt });
    return res.data.data;
  },

  // Simulator
  async simulateLaunch(payload: {
    planId?: string;
    name?: string;
    type?: PlanType;
    price?: number;
    dataMb?: number | null;
    switchingRatePct: number;
    eligibilityRules?: EligibilityRules | null;
  }): Promise<LaunchSimulationResult> {
    const res = await api.post<ApiSuccess<LaunchSimulationResult>>('/admin/simulate', payload);
    return res.data.data;
  },

  // Users & roles
  async listUsers(): Promise<ManagedUser[]> {
    const res = await api.get<ApiSuccess<ManagedUser[]>>('/admin/users');
    return res.data.data;
  },
  async createUser(payload: {
    fullName: string;
    email: string;
    phone?: string | null;
    role: Role;
    status?: UserStatus;
  }): Promise<ManagedUser> {
    const res = await api.post<ApiSuccess<ManagedUser>>('/admin/users', payload);
    return res.data.data;
  },
  async updateUser(
    id: string,
    payload: { fullName?: string; phone?: string | null; role?: Role; status?: UserStatus },
  ): Promise<ManagedUser> {
    const res = await api.put<ApiSuccess<ManagedUser>>(`/admin/users/${id}`, payload);
    return res.data.data;
  },

  // Settings
  async getSettings(): Promise<SystemSettings> {
    const res = await api.get<ApiSuccess<SystemSettings>>('/admin/settings');
    return res.data.data;
  },
  async updateSettings(
    payload: Partial<Omit<SystemSettings, 'updatedAt' | 'updatedBy'>>,
  ): Promise<SystemSettings> {
    const res = await api.put<ApiSuccess<SystemSettings>>('/admin/settings', payload);
    return res.data.data;
  },

  // Audit logs
  async listAuditLogs(params?: {
    entityType?: string;
    action?: string;
    limit?: number;
  }): Promise<AdminAuditLog[]> {
    const res = await api.get<ApiSuccess<AdminAuditLog[]>>('/admin/audit-logs', { params });
    return res.data.data;
  },
};

export function formatDataAllowance(mb: number | null | undefined): string {
  if (mb === null || mb === undefined) return 'Unlimited';
  if (mb >= 1024) return `${(mb / 1024).toFixed(mb % 1024 === 0 ? 0 : 1)} GB`;
  return `${mb} MB`;
}

export function formatCountAllowance(count: number | null | undefined, unit: string): string {
  if (count === null || count === undefined) return 'Unlimited';
  return `${count} ${unit}`;
}

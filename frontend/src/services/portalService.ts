import type {
  ApiSuccess,
  CatalogPlan,
  CustomerProfile,
  HealthStatus,
  UsageSummary,
} from '../types/api';
import { api } from './api';

export const portalService = {
  async health() {
    // Health returns 503 + body when degraded; treat both as data.
    const { data } = await api.get<ApiSuccess<HealthStatus>>('/health', {
      validateStatus: (s) => s === 200 || s === 503,
    });
    return data.data;
  },
  async myProfile() {
    const { data } = await api.get<ApiSuccess<CustomerProfile>>('/customers/me');
    return data.data;
  },
  async usageSummary(connectionId: string) {
    const { data } = await api.get<ApiSuccess<UsageSummary>>(
      `/usage/connections/${encodeURIComponent(connectionId)}/summary`,
    );
    return data.data;
  },
  async planCatalog(type?: 'PREPAID' | 'POSTPAID') {
    const { data } = await api.get<ApiSuccess<CatalogPlan[]>>('/plans/catalog', {
      params: type ? { type } : {},
    });
    return data.data;
  },
};

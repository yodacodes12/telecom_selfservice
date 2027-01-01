export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorBody {
  success: false;
  error: { code: string; message: string; details?: unknown };
}

export interface HealthStatus {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  uptimeSeconds: number;
  timestamp: string;
  database: { status: 'connected' | 'disconnected'; latencyMs?: number; error?: string };
  integrations: { name: string; mode: string; healthy: boolean }[];
}

export interface CatalogPlan {
  id: string;
  code: string;
  name: string;
  description: string | null;
  type: 'PREPAID' | 'POSTPAID';
  price: string;
  validityDays: number;
  dataMb: number | null;
  voiceMinutes: number | null;
  smsCount: number | null;
}

export interface CustomerProfile {
  id: string;
  customerNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  alternatePhone?: string | null;
  addressLine1?: string | null;
  postalCode?: string | null;
  serviceRequests?: { requestNumber: string; status: string; connectionId: string | null }[];
  city: string | null;
  state: string | null;
  kycVerified: boolean;
  status: string;
  accounts: {
    id: string;
    accountNumber: string;
    type: 'PREPAID' | 'POSTPAID';
    connections: {
      id: string;
      msisdn: string;
      type: string;
      status: string;
      nickname: string | null;
    }[];
  }[];
}

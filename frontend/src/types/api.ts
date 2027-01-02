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

export type UsageType = 'DATA' | 'VOICE' | 'SMS';
export type UsageLevel = 'NORMAL' | 'WARNING' | 'EXHAUSTED';

export interface UsageMeterData {
  type: UsageType;
  /** MB for data, minutes for voice, a count for SMS. */
  unit: 'MB' | 'MIN' | 'SMS';
  used: number;
  /** null when unlimited or when the line has no active plan. */
  total: number | null;
  remaining: number | null;
  percent: number | null;
  unlimited: boolean;
  level: UsageLevel;
}

/** GET /usage/connections/:id/summary (FR-02). */
export interface UsageSummary {
  connection: {
    id: string;
    msisdn: string;
    nickname: string | null;
    type: 'PREPAID' | 'POSTPAID';
    status: string;
  };
  account: {
    id: string;
    accountNumber: string;
    type: 'PREPAID' | 'POSTPAID';
    /** Prepaid wallet balance, or postpaid outstanding amount. */
    balance: number;
    creditLimit: number | null;
    nextBillDate: string | null;
  };
  plan: {
    id: string;
    code: string;
    name: string;
    type: 'PREPAID' | 'POSTPAID';
    price: number;
    validityDays: number;
  } | null;
  validity: {
    startsAt: string;
    endsAt: string | null;
    daysLeft: number | null;
    autoRenew: boolean;
  } | null;
  usage: UsageMeterData[];
  alertThresholds: number[];
  asOf: string;
}

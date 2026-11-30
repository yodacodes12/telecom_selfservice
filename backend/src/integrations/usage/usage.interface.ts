import type { Integration } from '../types';

export type UsageKind = 'DATA' | 'VOICE' | 'SMS';

export interface UsageEvent {
  sourceRef: string;
  msisdn: string;
  usageType: UsageKind;
  units: number;
  occurredAt: Date;
}

export interface UsageSnapshot {
  msisdn: string;
  usageType: UsageKind;
  usedUnits: number;
  asOf: Date;
}

/** Usage mediation feed (CDR aggregation). */
export interface UsageMediationService extends Integration {
  fetchEvents(msisdn: string, since: Date): Promise<UsageEvent[]>;
  getRealtimeSnapshot(msisdn: string): Promise<UsageSnapshot[]>;
}

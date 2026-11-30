import { MockIntegration } from '../types';
import type { UsageEvent, UsageMediationService, UsageSnapshot } from './usage.interface';

export class MockUsageAdapter extends MockIntegration implements UsageMediationService {
  readonly name = 'usage';

  async fetchEvents(_msisdn: string, _since: Date): Promise<UsageEvent[]> {
    return this.notImplemented('fetchEvents');
  }
  async getRealtimeSnapshot(_msisdn: string): Promise<UsageSnapshot[]> {
    return this.notImplemented('getRealtimeSnapshot');
  }
}

import { MockIntegration } from '../types';
import type { BillingService, BillLineItem, BillSummary } from './billing.interface';

export class MockBillingAdapter extends MockIntegration implements BillingService {
  readonly name = 'billing';

  async getCurrentBill(_accountNumber: string): Promise<BillSummary | null> {
    return this.notImplemented('getCurrentBill');
  }
  async getBillHistory(_accountNumber: string, _limit?: number): Promise<BillSummary[]> {
    return this.notImplemented('getBillHistory');
  }
  async getBillLineItems(_externalRef: string): Promise<BillLineItem[]> {
    return this.notImplemented('getBillLineItems');
  }
  async applyAdjustment(
    _accountNumber: string,
    _amount: number,
    _reason: string,
  ): Promise<{ adjustmentRef: string }> {
    return this.notImplemented('applyAdjustment');
  }
}

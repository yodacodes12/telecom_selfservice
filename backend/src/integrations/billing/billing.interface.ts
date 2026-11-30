import type { Integration } from '../types';

export interface BillSummary {
  externalRef: string;
  accountNumber: string;
  periodStart: Date;
  periodEnd: Date;
  amountDue: number;
  dueDate: Date;
}

export interface BillLineItem {
  description: string;
  amount: number;
}

/** External billing system (bill generation, statements, adjustments). */
export interface BillingService extends Integration {
  getCurrentBill(accountNumber: string): Promise<BillSummary | null>;
  getBillHistory(accountNumber: string, limit?: number): Promise<BillSummary[]>;
  getBillLineItems(externalRef: string): Promise<BillLineItem[]>;
  applyAdjustment(
    accountNumber: string,
    amount: number,
    reason: string,
  ): Promise<{ adjustmentRef: string }>;
}

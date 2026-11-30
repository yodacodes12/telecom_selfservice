import type { Integration } from '../types';

export type GatewayPaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';

export interface CreatePaymentInput {
  amount: number;
  currency: string;
  method: 'CARD' | 'UPI' | 'NET_BANKING' | 'WALLET';
  /** Prevents double charging if the client retries. */
  idempotencyKey: string;
  description?: string;
}

export interface PaymentResult {
  gatewayRef: string;
  status: GatewayPaymentStatus;
  failureReason?: string;
}

/** Payment gateway. The mock never touches real card / bank data. */
export interface PaymentGateway extends Integration {
  createPayment(input: CreatePaymentInput): Promise<PaymentResult>;
  getPaymentStatus(gatewayRef: string): Promise<PaymentResult>;
  refund(gatewayRef: string, amount?: number): Promise<PaymentResult>;
}

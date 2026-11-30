import { MockIntegration } from '../types';
import type { CreatePaymentInput, PaymentGateway, PaymentResult } from './payment.interface';

export class MockPaymentAdapter extends MockIntegration implements PaymentGateway {
  readonly name = 'payment';

  async createPayment(_input: CreatePaymentInput): Promise<PaymentResult> {
    return this.notImplemented('createPayment');
  }
  async getPaymentStatus(_gatewayRef: string): Promise<PaymentResult> {
    return this.notImplemented('getPaymentStatus');
  }
  async refund(_gatewayRef: string, _amount?: number): Promise<PaymentResult> {
    return this.notImplemented('refund');
  }
}
